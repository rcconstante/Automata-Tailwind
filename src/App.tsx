import React, { Suspense, lazy, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { AccountProvider, useAccount } from './contexts/AccountContext';
import Header from './components/Header';
import Footer from './components/Footer';
import AccountModal from './components/AccountModal';
import CookieBanner from './components/CookieBanner';
import Home from './pages/Home';

// Route-level code splitting so the landing page loads minimal JS
const Simulator = lazy(() => import('./pages/Simulator'));
const Learn = lazy(() => import('./pages/Learn'));
const Articles = lazy(() => import('./pages/Articles'));
const Article = lazy(() => import('./pages/Article'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Terms = lazy(() => import('./pages/Terms'));
const Privacy = lazy(() => import('./pages/Privacy'));

function RouteFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-white">
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
        <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-pulse" />
        Loading…
      </div>
    </div>
  );
}

/** Redirects legacy /sign-in or /sign-up URLs to `/` and opens the auth popup */
function AuthRouteRedirect({ mode }: { mode: 'signin' | 'signup' }) {
  const { openAuthModal } = useAccount();
  const navigate = useNavigate();

  useEffect(() => {
    openAuthModal(mode);
    navigate('/', { replace: true });
  }, [mode, navigate, openAuthModal]);

  return null;
}

function AppShell() {
  const location = useLocation();
  const { theme } = useTheme();
  const { openAuthModal } = useAccount();
  const isFullViewportStudio = location.pathname === '/simulator';

  // Keep marketing/landing pages consistently crisp light-mode;
  // allow optional canvas dark mode exclusively inside Studio (/simulator).
  useEffect(() => {
    const shouldUseDark = isFullViewportStudio && theme === 'dark';
    document.documentElement.classList.toggle('dark', shouldUseDark);
  }, [isFullViewportStudio, theme]);

  // Support deep links like /?auth=signin or /?auth=signup
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const authParam = params.get('auth');
    if (authParam === 'signin' || authParam === 'signup' || authParam === 'upgrade') {
      openAuthModal(authParam);
    }
  }, [location.search, openAuthModal]);

  return (
    <div
      className={
        isFullViewportStudio
          ? 'min-h-screen flex flex-col bg-white dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100'
          : 'min-h-screen flex flex-col bg-white text-slate-950'
      }
    >
      {!isFullViewportStudio && <Header />}
      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/fsm-creator" element={<Navigate to="/simulator" replace />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/about" element={<Navigate to="/learn" replace />} />
            <Route path="/articles" element={<Articles />} />
            <Route path="/article/:id" element={<Article />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/sign-in" element={<AuthRouteRedirect mode="signin" />} />
            <Route path="/sign-up" element={<AuthRouteRedirect mode="signup" />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      {!isFullViewportStudio && <Footer />}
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
