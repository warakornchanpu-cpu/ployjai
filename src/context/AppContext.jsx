import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatService } from '../hooks/useChatService';
import { soundEngine } from '../services/soundEngine';
import {
  isFirebaseConfigured,
  signInWithFirebaseGoogle,
  signOutFirebase,
  subscribeFirebaseAuth,
} from '../services/firebaseAuth';

const AppContext = createContext(null);

const AUTH_STORAGE_KEY = 'ploijai_auth_user';

export function AppProvider({ children }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    if (isFirebaseConfigured) return null;
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [authError, setAuthError] = useState(null);

  const [rainOn, setRainOn] = useState(false);
  const [lofiOn, setLofiOn] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    const unsub = subscribeFirebaseAuth((fbUser) => {
      setUser(fbUser);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const handleMatched = useCallback(
    (role) => {
      navigate(role === 'listener' ? '/vchat' : '/chat', { replace: true });
    },
    [navigate]
  );

  const chat = useChatService({
    onMatched: handleMatched,
    idToken: user?.idToken || null,
  });

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (isFirebaseConfigured) {
      try {
        const fbUser = await signInWithFirebaseGoogle();
        setUser(fbUser);
        soundEngine.playCelestialChime();
        return fbUser;
      } catch (err) {
        const msg =
          err?.code === 'auth/popup-closed-by-user'
            ? 'คุณปิดหน้าต่างล็อกอิน Google ก่อนดำเนินการเสร็จสิ้น'
            : err?.code === 'auth/unauthorized-domain'
              ? 'โดเมนนี้ยังไม่ได้เพิ่มใน Authorized Domains ของ Firebase Console'
              : 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง';
        setAuthError(msg);
        throw err;
      }
    }

    const demoUser = {
      uid: `demo_${Date.now().toString(36)}`,
      provider: 'google.com',
      mode: 'demo',
      signedInAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(demoUser));
    } catch {}
    setUser(demoUser);
    soundEngine.playCelestialChime();
    return demoUser;
  }, []);

  const logout = useCallback(async () => {
    chat.closeRoom();
    if (isFirebaseConfigured) {
      await signOutFirebase().catch(() => {});
    } else {
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      } catch {}
    }
    setUser(null);
    navigate('/');
  }, [chat, navigate]);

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
      isFirebaseConfigured,
      isAuthenticated: Boolean(user),
      loginWithGoogle,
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
      loginWithGoogle,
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
