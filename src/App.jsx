import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { AppProvider } from './context/AppContext';
import HomePage from './pages/HomePage';

const routeLoaders = {
  '/auth': () => import('./pages/AuthPage'),
  '/prechat': () => import('./pages/PreChatPage'),
  '/chat': () => import('./pages/ChatRoomPage'),
  '/vchat': () => import('./pages/ChatRoomPage'),
  '/faq': () => import('./pages/FaqPage'),
  '/supportus': () => import('./pages/SupportUsPage'),
  '/aboutus': () => import('./pages/AboutUsPage'),
  '/contactus': () => import('./pages/ContactUsPage'),
  '/tos': () => import('./pages/LegalPage'),
  '/privacy': () => import('./pages/LegalPage'),
  '/admin': () => import('./pages/AdminPage'),
};

export function preloadRoute(path) {
  routeLoaders[path]?.().catch(() => {});
}

const AuthPage = lazy(routeLoaders['/auth']);
const PreChatPage = lazy(routeLoaders['/prechat']);
const ChatRoomPage = lazy(routeLoaders['/chat']);
const FaqPage = lazy(routeLoaders['/faq']);
const SupportUsPage = lazy(routeLoaders['/supportus']);
const AboutUsPage = lazy(routeLoaders['/aboutus']);
const ContactUsPage = lazy(routeLoaders['/contactus']);
const LegalPage = lazy(routeLoaders['/tos']);
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const AdminPage = lazy(routeLoaders['/admin']);

function RouteFallback() {
  return (
    <div className="modal-backdrop-enter flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-[#D6C2FF]/25" />
        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-[#D6C2FF]/40 bg-[#2E2256]/80 text-[#D6C2FF] shadow-[0_0_24px_rgba(214,194,255,0.35)]">
          <Icon icon="solar:stars-minimalistic-bold-duotone" className="h-6 w-6 animate-pulse" />
        </div>
      </div>
      <div className="loading-shimmer h-2 w-36 rounded-full bg-[#47367A]/70" />
    </div>
  );
}

const HAS_VIEW_TRANSITIONS =
  typeof document !== 'undefined' && typeof document.startViewTransition === 'function';

function AnimatedRoutes() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <div key={location.pathname} className={HAS_VIEW_TRANSITIONS ? 'flex flex-1 flex-col' : 'page-enter'}>
      <Suspense fallback={<RouteFallback />}>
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
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AnimatedRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
