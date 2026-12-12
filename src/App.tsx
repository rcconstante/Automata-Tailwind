import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AccountProvider } from './contexts/AccountContext';
import Header from './components/Header';
import Footer from './components/Footer';
import AccountModal from './components/AccountModal';
import CookieBanner from './components/CookieBanner';
import Home from './pages/Home';
import Simulator from './pages/Simulator';
import Learn from './pages/Learn';
import Articles from './pages/Articles';
import Article from './pages/Article';
import Pricing from './pages/Pricing';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import { LightLogin } from './components/ui/sign-in';

function AppShell() {
  const location = useLocation();
  const isFullViewportStudio = location.pathname === '/simulator';
  const isAuthPage = location.pathname === '/sign-in' || location.pathname === '/sign-up';

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {!isFullViewportStudio && <Header />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/simulator" element={<Simulator />} />
          <Route path="/fsm-creator" element={<Navigate to="/simulator" replace />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/about" element={<Navigate to="/learn" replace />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/article/:id" element={<Article />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/sign-in" element={<LightLogin />} />
          <Route path="/sign-up" element={<LightLogin />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isFullViewportStudio && !isAuthPage && <Footer />}
      <AccountModal />
      <CookieBanner />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AccountProvider>
        <Router>
          <AppShell />
        </Router>
      </AccountProvider>
    </ThemeProvider>
  );
}
