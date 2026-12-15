import './mobile.css';
import { useState, useEffect } from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TourProvider } from './context/TourContext';
import { UserProvider } from './context/UserContext';
import { SalesProvider } from './context/SalesContext';
import { DocumentProvider } from './context/DocumentContext';
import { TelecomProvider } from './context/TelecomContext';
import { CruiseProvider } from './context/CruiseContext';
import { HotelProvider } from './context/HotelContext';
import { OvertimeProvider } from './context/OvertimeContext';
import { ProductivityProvider } from './context/ProductivityContext';
import { CorporateProvider } from './context/CorporateContext';
import { KnowledgeProvider } from './context/KnowledgeContext';
import { SettingsProvider } from './context/SettingsContext';
import { ThemeProvider } from './context/ThemeContext';
import AutoLogout from './components/AutoLogout';
import ReminderEngine from './components/ReminderEngine';
import ForcePasswordChange from './components/ForcePasswordChange';
import GlobalErrorBoundary from './components/GlobalErrorBoundary';

import AnimatedRoutes from './components/AnimatedRoutes';
import CommandPalette from './components/CommandPalette';
import AiCopilot from './components/AiCopilot';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
import NetworkStatusBanner from './components/NetworkStatusBanner';
import { ToastProvider } from './context/ToastContext';
import ToastNotification from './components/ToastNotification';
import { applyDensityToDom, readStoredDensity, useTableDensity } from './hooks/useTableDensity';
import { hydrateOfflineCache, persistOfflineCache, clearOfflineCache } from './lib/idbCache';

applyDensityToDom(readStoredDensity());

// Utility helper to compose multiple React context providers cleanly into a thoroughly stacked pipeline
const composeProviders = (...providers) => {
  return ({ children }) =>
    providers.reduceRight(
      (childTree, Provider) => <Provider>{childTree}</Provider>,
      children
    );
};

// Base application providers needed globally (theme, auth, toast notifications)
const BaseProviders = composeProviders(
  ThemeProvider,
  AuthProvider,
  ToastProvider
);

// Operational & Workspace Data Providers (mounted only after login)
const DataProviderStack = composeProviders(
  SettingsProvider,
  UserProvider,
  TourProvider,
  KnowledgeProvider,
  SalesProvider,
  DocumentProvider,
  TelecomProvider,
  CruiseProvider,
  HotelProvider,
  OvertimeProvider,
  ProductivityProvider,
  CorporateProvider
);

// Session-aware wrapper: skips mounting all 11 domain data providers on guest routes (/login, /track)
// and clears React Query cache cleanly on sign-out so no cross-session data lingers.
const AuthenticatedWorkspace = ({ showShortcuts, setShowShortcuts }) => {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      try {
        localStorage.removeItem('travelops_last_activity');
      } catch {
        // Ignore storage errors in restricted contexts
      }
      queryClient.clear();
      void clearOfflineCache();
      return undefined;
    }
    if (!user?.id) return undefined;

    let persistTimer = null;
    void hydrateOfflineCache(user.id, queryClient);

    const unsubscribe = queryClient.getQueryCache().subscribe(() => {
      if (persistTimer) clearTimeout(persistTimer);
      persistTimer = setTimeout(() => {
        void persistOfflineCache(user.id, queryClient);
      }, 1500);
    });

    return () => {
      if (persistTimer) clearTimeout(persistTimer);
      unsubscribe();
    };
  }, [loading, user]);

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          background: 'var(--bg-dark, #0b1120)',
          color: 'var(--primary, #00d4ff)',
          fontSize: '1rem',
          fontFamily: 'inherit'
        }}
        aria-busy="true"
        aria-label="Memuat aplikasi TravelOps..."
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              border: '3px solid rgba(0, 212, 255, 0.2)',
              borderTopColor: '#00d4ff',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite'
            }}
          />
          <span style={{ fontSize: '13px', color: '#94a3b8', letterSpacing: '0.04em' }}>
            Memuat TravelOps...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <NetworkStatusBanner />
        <ToastNotification />
        <AnimatedRoutes />
      </>
    );
  }

  return (
    <DataProviderStack key={user.id}>
      <AutoLogout>
        <ForcePasswordChange />
        <ReminderEngine />
        <CommandPalette />
        <KeyboardShortcutsModal isOpen={showShortcuts} onClose={() => setShowShortcuts(false)} />
        <AiCopilot />
        <NetworkStatusBanner />
        <ToastNotification />
        <AnimatedRoutes />
      </AutoLogout>
    </DataProviderStack>
  );
};

function App() {
  const [showShortcuts, setShowShortcuts] = useState(false);
  const { toggleDensity } = useTableDensity();

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Quick-submit active <form> anywhere in the app with Ctrl+Enter / Cmd+Enter
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeEl = document.activeElement;
        const form = activeEl?.closest?.('form');
        if (form && !form.hasAttribute('data-no-ctrl-enter') && !activeEl?.hasAttribute?.('data-no-ctrl-enter')) {
          e.preventDefault();
          const submitBtn = form.querySelector('button[type="submit"]:not(:disabled)');
          if (submitBtn) {
            form.requestSubmit(submitBtn);
          } else {
            form.requestSubmit();
          }
          return;
        }
      }

      // Don't trigger navigation hotkeys if user is actively typing in an input or textarea
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) {
        return;
      }
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
      }
      if (e.altKey && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('open-quick-create'));
      }
      if (e.altKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        toggleDensity();
      }
    };

    const handleCustomOpen = () => setShowShortcuts(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-keyboard-shortcuts', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-keyboard-shortcuts', handleCustomOpen);
    };
  }, [toggleDensity]);

  return (
    <GlobalErrorBoundary>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
          <BaseProviders>
            <Router>
              <AuthenticatedWorkspace
                showShortcuts={showShortcuts}
                setShowShortcuts={setShowShortcuts}
              />
            </Router>
          </BaseProviders>
        </QueryClientProvider>
      </MotionConfig>
    </GlobalErrorBoundary>
  );
}

export default App;
