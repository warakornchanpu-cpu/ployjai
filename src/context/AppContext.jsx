import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatService } from '../hooks/useChatService';
import { soundEngine } from '../services/soundEngine';

const AppContext = createContext(null);

const AUTH_STORAGE_KEY = 'ploijai_php_auth';
const API_BASE = (
  import.meta.env.VITE_API_BASE ||
  (typeof window !== 'undefined' && window.location.pathname.startsWith('/ploijai') ? '/ploijai' : '')
).replace(/\/$/, '');

const AUTH_ERROR_TH = {
  INVALID_EMAIL: 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
  WEAK_PASSWORD: 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร',
  EMAIL_EXISTS: 'อีเมลนี้ถูกสมัครใช้งานไปแล้ว กรุณาเข้าสู่ระบบแทน',
  INVALID_CREDENTIALS: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  DB_CONNECTION_ERROR: 'เชื่อมต่อฐานข้อมูล MySQL ไม่ได้ (กรุณาเปิด MySQL ใน XAMPP Control Panel)',
};

export function AppProvider({ children }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(() => Boolean(user?.token));
  const [authError, setAuthError] = useState(null);

  const [rainOn, setRainOn] = useState(false);
  const [lofiOn, setLofiOn] = useState(false);

  // Verify saved PHP/MySQL session token on load
  useEffect(() => {
    if (!user?.token) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${user.token}` },
    })
      .then((res) => {
        if (!active) return;
        if (res.status === 401) {
          try {
            localStorage.removeItem(AUTH_STORAGE_KEY);
          } catch {}
          setUser(null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleMatched = useCallback(
    (role) => {
      navigate(role === 'listener' ? '/vchat' : '/chat', { replace: true, viewTransition: true });
    },
    [navigate]
  );

  const chat = useChatService({
    onMatched: handleMatched,
    idToken: user?.token || null,
  });

  const authenticateWithEmail = useCallback(async ({ mode = 'login', email, password }) => {
    setAuthError(null);
    const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => ({ ok: false, error: 'NETWORK_ERROR' }));
      if (!res.ok || !json.ok || !json.user) {
        const msg =
          AUTH_ERROR_TH[json.error] || json.hint || 'ไม่สามารถเข้าสู่ระบบได้ กรุณาลองใหม่อีกครั้ง';
        setAuthError(msg);
        throw new Error(msg);
      }
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(json.user));
      } catch {}
      setUser(json.user);
      soundEngine.playCelestialChime();
      return json.user;
    } catch (err) {
      if (!err?.message || err.message === 'Failed to fetch') {
        const msg = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ PHP ได้ กรุณาตรวจสอบว่าเปิดเซิร์ฟเวอร์แล้ว';
        setAuthError(msg);
      }
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    chat.closeRoom();
    if (user?.token) {
      fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.token}` },
      }).catch(() => {});
    }
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {}
    setUser(null);
    navigate('/', { viewTransition: true });
  }, [chat, navigate, user?.token]);

  const toggleRain = useCallback(() => {
    setRainOn((prev) => soundEngine.setRain(!prev));
  }, []);

  const toggleLofi = useCallback(() => {
    setLofiOn((prev) => soundEngine.setLofiPad(!prev));
  }, []);

  const contextValue = useMemo(
    () => ({
      user,
      authLoading,
      authError,
      setAuthError,
      isAuthenticated: Boolean(user),
      authenticateWithEmail,
      logout,
      rainOn,
      lofiOn,
      toggleRain,
      toggleLofi,
      chat,
    }),
    [
      user,
      authLoading,
      authError,
      authenticateWithEmail,
      logout,
      rainOn,
      lofiOn,
      toggleRain,
      toggleLofi,
      chat,
    ]
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
