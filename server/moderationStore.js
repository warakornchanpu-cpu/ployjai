import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, 'data/moderation.sqlite');

export function makePairKey(idA, idB) {
  return [String(idA), String(idB)].sort().join('::');
}

export class ModerationStore {
  constructor({ dbPath = DEFAULT_DB_PATH } = {}) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;

      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        target_id TEXT NOT NULL,
        reporter_id TEXT NOT NULL,
        reason_id TEXT NOT NULL,
        reason_label TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        dismissed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_reports_target ON reports(target_id, dismissed);

      CREATE TABLE IF NOT EXISTS bans (
        target_id TEXT PRIMARY KEY,
        reason TEXT NOT NULL,
        banned_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS blocked_pairs (
        pair_key TEXT PRIMARY KEY,
        created_at TEXT NOT NULL
      );
    `);

    this.stmts = {
      checkBan: this.db.prepare('SELECT 1 FROM bans WHERE target_id = ? LIMIT 1'),
      upsertBan: this.db.prepare(`
        INSERT INTO bans (target_id, reason, banned_by, created_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(target_id) DO UPDATE SET
          reason = excluded.reason,
          banned_by = excluded.banned_by,
          created_at = excluded.created_at
      `),
      deleteBan: this.db.prepare('DELETE FROM bans WHERE target_id = ?'),
      dismissReportsForTarget: this.db.prepare(
        'UPDATE reports SET dismissed = 1 WHERE target_id = ? AND dismissed = 0'
      ),
      dismissSingleReport: this.db.prepare('UPDATE reports SET dismissed = 1 WHERE id = ?'),
      checkPair: this.db.prepare('SELECT 1 FROM blocked_pairs WHERE pair_key = ? LIMIT 1'),
      insertPair: this.db.prepare(
        'INSERT OR IGNORE INTO blocked_pairs (pair_key, created_at) VALUES (?, ?)'
      ),
      insertReport: this.db.prepare(`
        INSERT INTO reports (id, target_id, reporter_id, reason_id, reason_label, note, dismissed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?)
      `),
      countActiveReporters: this.db.prepare(
        'SELECT COUNT(DISTINCT reporter_id) AS cnt FROM reports WHERE target_id = ? AND dismissed = 0'
      ),
      listBans: this.db.prepare(
        'SELECT target_id, reason, banned_by, created_at FROM bans ORDER BY created_at DESC LIMIT 100'
      ),
      listReports: this.db.prepare(`
        SELECT
          r.id,
          r.target_id,
          r.reporter_id,
          r.reason_id,
          r.reason_label,
          r.note,
          r.dismissed,
          r.created_at,
          CASE WHEN b.target_id IS NOT NULL THEN 1 ELSE 0 END AS is_banned,
          (SELECT COUNT(DISTINCT r2.reporter_id) FROM reports r2 WHERE r2.target_id = r.target_id AND r2.dismissed = 0) AS active_strikes
        FROM reports r
        LEFT JOIN bans b ON b.target_id = r.target_id
        ORDER BY r.created_at DESC
        LIMIT 100
      `),
      countTotals: this.db.prepare(`
        SELECT
          (SELECT COUNT(*) FROM reports WHERE dismissed = 0) AS active_reports,
          (SELECT COUNT(*) FROM bans) AS active_bans,
          (SELECT COUNT(*) FROM blocked_pairs) AS blocked_pairs
      `),
    };
  }

  isBanned(id) {
    if (!id) return false;
    return Boolean(this.stmts.checkBan.get(String(id)));
  }

  isPairBlocked(idA, idB) {
    if (!idA || !idB) return false;
    return Boolean(this.stmts.checkPair.get(makePairKey(idA, idB)));
  }

  recordReport({ id, targetId, reporterId, reasonId, reasonLabel, note = '', banThreshold = 2 }) {
    const nowIso = new Date().toISOString();
    this.stmts.insertPair.run(makePairKey(reporterId, targetId), nowIso);
    this.stmts.insertReport.run(
      id,
      String(targetId),
      String(reporterId),
      String(reasonId),
      String(reasonLabel),
      String(note || '').trim().slice(0, 240),
      nowIso
    );

    const row = this.stmts.countActiveReporters.get(String(targetId));
    const strikeCount = Number(row?.cnt || 0);
    let targetBanned = this.isBanned(targetId);

    if (!targetBanned && strikeCount >= banThreshold) {
      this.stmts.upsertBan.run(
        String(targetId),
        `ถูกรายงานสะสมครบ ${strikeCount} ครั้ง (${reasonLabel})`,
        'auto',
        nowIso
      );
      targetBanned = true;
    }

    return { strikeCount, targetBanned };
  }

  banUser({ targetId, reason = 'ระงับโดยผู้ดูแลระบบ', bannedBy = 'admin' }) {
    const cleanTarget = String(targetId || '').trim().slice(0, 128);
    if (!cleanTarget) return { ok: false, error: 'TARGET_REQUIRED' };
    const cleanReason = String(reason || 'ระงับโดยผู้ดูแลระบบ').trim().slice(0, 240);
    this.stmts.upsertBan.run(cleanTarget, cleanReason, bannedBy, new Date().toISOString());
    return { ok: true, targetId: cleanTarget };
  }

  unbanUser(targetId) {
    const cleanTarget = String(targetId || '').trim();
    if (!cleanTarget) return { ok: false, error: 'TARGET_REQUIRED' };
    this.stmts.deleteBan.run(cleanTarget);
    // Reset active strikes so a previously forgiven user isn't re-banned on a single new strike
    this.stmts.dismissReportsForTarget.run(cleanTarget);
    return { ok: true, targetId: cleanTarget };
  }

  dismissReport(reportId) {
    const cleanId = String(reportId || '').trim();
    if (!cleanId) return { ok: false, error: 'REPORT_ID_REQUIRED' };
    this.stmts.dismissSingleReport.run(cleanId);
    return { ok: true };
  }

  getDashboardSummary() {
    const totals = this.stmts.countTotals.get();
    const bans = this.stmts.listBans.all().map((row) => ({
      targetId: row.target_id,
      reason: row.reason,
      bannedBy: row.banned_by,
      createdAt: row.created_at,
    }));
    const recentReports = this.stmts.listReports.all().map((row) => ({
      id: row.id,
      targetId: row.target_id,
      reporterId: row.reporter_id,
      reasonId: row.reason_id,
      reasonLabel: row.reason_label,
      note: row.note,
      dismissed: Boolean(row.dismissed),
      isBanned: Boolean(row.is_banned),
      activeStrikes: Number(row.active_strikes || 0),
      createdAt: row.created_at,
    }));

    return {
      stats: {
        activeReports: Number(totals?.active_reports || 0),
        activeBans: Number(totals?.active_bans || 0),
        blockedPairs: Number(totals?.blocked_pairs || 0),
      },
      bans,
      recentReports,
    };
  }

  close() {
    try {
      this.db.close();
    } catch {}
  }
}
