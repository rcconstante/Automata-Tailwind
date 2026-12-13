import React, { Suspense, lazy, useEffect } from 'react';
import Lenis from 'lenis';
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
import StoreBadges from './components/StoreBadges';
import Home from './pages/Home';
import Learn from './pages/Learn';
import Articles from './pages/Articles';
import Article from './pages/Article';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import { Loader } from './components/ui/loader';
import { useRouteSeo } from './lib/seo';

// Only split the heavy interactive Studio playground so static pages render instantaneously with zero loading spinner
const Simulator = lazy(() => import('./pages/Simulator'));

function StudioRouteFallback() {
  return (
    <div className="h-[100dvh] w-full flex flex-col items-center justify-center gap-3.5 bg-blueprint-grid">
      <Loader shape="swirl" variant="dither" size="default" color="#0D9488" speed={1.25} />
      <div className="text-center">
        <div className="text-xs font-semibold text-slate-900 dark:text-white tracking-tight">
          Opening Statecraft Studio
        </div>
        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
          Initializing automata engine &amp; canvas
        </div>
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
  // Normalize trailing slashes (e.g. Netlify serves /simulator/ for dist/simulator/index.html)
  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/';
  const isFullViewportStudio = normalizedPath === '/simulator';

  useRouteSeo(normalizedPath);

  // Smooth Lenis scrolling on landing & static pages only (keep native canvas wheel-zoom inside Studio)
  useEffect(() => {
    if (isFullViewportStudio) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [isFullViewportStudio]);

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
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/simulator/*"
            element={
              <Suspense fallback={<StudioRouteFallback />}>
                <Simulator />
              </Suspense>
            }
          />
          <Route path="/fsm-creator" element={<Navigate to="/simulator" replace />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/about" element={<Navigate to="/learn" replace />} />
          <Route path="/articles" element={<Articles />} />
          <Route path="/article/:id" element={<Article />} />
          <Route path="/pricing" element={<Navigate to="/#pricing" replace />} />
          <Route path="/sign-in" element={<AuthRouteRedirect mode="signin" />} />
          <Route path="/sign-up" element={<AuthRouteRedirect mode="signup" />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isFullViewportStudio && <Footer />}
      {!isFullViewportStudio && (
        <div className="hidden sm:block fixed bottom-4 right-4 z-40">
          <StoreBadges variant="floating" />
        </div>
      )}
      <AccountModal />
      {!isFullViewportStudio && <CookieBanner />}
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
