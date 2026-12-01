import crypto from 'node:crypto';
import https from 'node:https';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts = null;
let certsExpiresAt = 0;

function fetchGoogleCerts() {
  const now = Date.now();
  if (cachedCerts && now < certsExpiresAt) {
    return Promise.resolve(cachedCerts);
  }
  return new Promise((resolve, reject) => {
    https
      .get(GOOGLE_CERTS_URL, (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            const cc = String(res.headers['cache-control'] || '');
            const maxAgeMatch = cc.match(/max-age=(\d+)/);
            const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
            cachedCerts = parsed;
            certsExpiresAt = Date.now() + ttlMs;
            resolve(parsed);
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject);
  });
}

function decodeBase64UrlJson(segment) {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json);
}

// Verifies Firebase Google ID Token cryptographically when FIREBASE_PROJECT_ID is set; falls back to clientId in local dev.
export async function resolveVerifiedIdentity({ idToken, fallbackClientId, projectId }) {
  const cleanFallback = String(fallbackClientId || '').slice(0, 64);
  if (!projectId) {
    return { ok: true, uid: cleanFallback, verified: false };
  }
  if (!idToken || typeof idToken !== 'string') {
    return { ok: false, error: 'AUTH_TOKEN_REQUIRED' };
  }

  try {
    const parts = idToken.split('.');
    if (parts.length !== 3) return { ok: false, error: 'INVALID_JWT_FORMAT' };

    const header = decodeBase64UrlJson(parts[0]);
    const payload = decodeBase64UrlJson(parts[1]);
    const nowSec = Math.floor(Date.now() / 1000);

    if (
      header.alg !== 'RS256' ||
      payload.aud !== projectId ||
      payload.iss !== `https://securetoken.google.com/${projectId}` ||
      !payload.sub ||
      payload.exp <= nowSec
    ) {
      return { ok: false, error: 'INVALID_JWT_CLAIMS' };
    }

    const certs = await fetchGoogleCerts();
    const cert = certs[header.kid];
    if (!cert) return { ok: false, error: 'UNKNOWN_SIGNING_KEY' };

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();

    const valid = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
    if (!valid) return { ok: false, error: 'BAD_JWT_SIGNATURE' };

    return { ok: true, uid: payload.sub, verified: true };
  } catch {
    return { ok: false, error: 'TOKEN_VERIFICATION_FAILED' };
  }
}
