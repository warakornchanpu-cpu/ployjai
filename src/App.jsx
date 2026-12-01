import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import HomePage from './pages/HomePage';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const PreChatPage = lazy(() => import('./pages/PreChatPage'));
const ChatRoomPage = lazy(() => import('./pages/ChatRoomPage'));
const FaqPage = lazy(() => import('./pages/FaqPage'));
const SupportUsPage = lazy(() => import('./pages/SupportUsPage'));
const AboutUsPage = lazy(() => import('./pages/AboutUsPage'));
const ContactUsPage = lazy(() => import('./pages/ContactUsPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

function RouteFallback() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center text-sm text-[#DCD2F5]">
      กำลังโหลดหน้า...
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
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
      </AppProvider>
    </BrowserRouter>
  );
}
