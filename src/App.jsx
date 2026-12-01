import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import PreChatPage from './pages/PreChatPage';
import ChatRoomPage from './pages/ChatRoomPage';
import FaqPage from './pages/FaqPage';
import SupportUsPage from './pages/SupportUsPage';
import AboutUsPage from './pages/AboutUsPage';
import ContactUsPage from './pages/ContactUsPage';
import LegalPage from './pages/LegalPage';
import NotFoundPage from './pages/NotFoundPage';
import AdminPage from './pages/AdminPage';

export function preloadRoute() {}

const HAS_VIEW_TRANSITIONS =
  typeof document !== 'undefined' && typeof document.startViewTransition === 'function';

function AnimatedRoutes() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <div key={location.pathname} className={HAS_VIEW_TRANSITIONS ? 'flex flex-1 flex-col' : 'page-enter'}>
      <Routes location={location}>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/prechat" element={<PreChatPage />} />
        <Route path="/chat" element={<ChatRoomPage routeRole="venter" />} />
        <Route path="/vchat" element={<ChatRoomPage routeRole="listener" />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/supportus" element={<SupportUsPage />} />
        <Route path="/aboutus" element={<AboutUsPage />} />
        <Route path="/contactus" element={<ContactUsPage />} />
        <Route path="/tos" element={<LegalPage docType="tos" />} />
        <Route path="/privacy" element={<LegalPage docType="privacy" />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}

const BASENAME =
  typeof window !== 'undefined' && window.location.pathname.startsWith('/ploijai')
    ? '/ploijai'
    : '';

export default function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <AppProvider>
        <AnimatedRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
