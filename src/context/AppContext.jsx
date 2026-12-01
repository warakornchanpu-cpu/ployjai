import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChatService } from '../hooks/useChatService';
import { soundEngine } from '../services/soundEngine';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const navigate = useNavigate();

  const [rainOn, setRainOn] = useState(false);
  const [lofiOn, setLofiOn] = useState(false);

  const handleMatched = useCallback(
    (role) => {
      navigate(role === 'listener' ? '/vchat' : '/chat', { replace: true, viewTransition: true });
    },
    [navigate]
  );

  const chat = useChatService({ onMatched: handleMatched });

  const toggleRain = useCallback(() => {
    setRainOn((prev) => soundEngine.setRain(!prev));
  }, []);

  const toggleLofi = useCallback(() => {
    setLofiOn((prev) => soundEngine.setLofiPad(!prev));
  }, []);

  const contextValue = useMemo(
    () => ({
      rainOn,
      lofiOn,
      toggleRain,
      toggleLofi,
      chat,
    }),
    [rainOn, lofiOn, toggleRain, toggleLofi, chat]
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
