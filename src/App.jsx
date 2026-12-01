import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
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
      </AppProvider>
    </BrowserRouter>
  );
}
