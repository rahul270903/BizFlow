import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import CommandPalette from './components/CommandPalette';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CRMPage from './pages/CRMPage';
import InventoryPage from './pages/InventoryPage';
import PurchasingPage from './pages/PurchasingPage';
import SalesPage from './pages/SalesPage';
import BillingPage from './pages/BillingPage';
import SettingsPage from './pages/SettingsPage';

function AppContent() {
  const { user, isAuthenticated, loading } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');
  const [commandOpen, setCommandOpen] = useState(false);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSetView = useCallback((view) => {
    setCurrentView(view);
  }, []);

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner} />
        <p style={{ color: '#94A3B8', fontSize: '14px' }}>Loading BizFlow...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div style={styles.shell}>
      {/* Persistent Sidebar */}
      <Sidebar
        currentView={currentView}
        setCurrentView={handleSetView}
        userRole={user?.role}
      />

      {/* Persistent Main Column */}
      <div style={styles.mainColumn}>
        <Navbar
          currentView={currentView}
          setCurrentView={handleSetView}
          onOpenCommand={() => setCommandOpen(true)}
        />
        <main key={currentView} className="view-enter" style={styles.mainContent}>
          {currentView === 'dashboard' && <DashboardPage setCurrentView={handleSetView} />}
          {currentView === 'crm' && <CRMPage />}
          {currentView === 'inventory' && <InventoryPage />}
          {currentView === 'purchasing' && <PurchasingPage />}
          {currentView === 'sales' && <SalesPage />}
          {currentView === 'billing' && <BillingPage />}
          {currentView === 'settings' && <SettingsPage />}
        </main>
      </div>

      <CommandPalette
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
        onSelectView={handleSetView}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

const styles = {
  loadingContainer: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#070B14',
    gap: '12px',
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #1E293B',
    borderTop: '3px solid #3B82F6',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  shell: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#EBF1F8',
    color: '#0F172A',
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
  },
  mainContent: {
    flex: 1,
  },
};
