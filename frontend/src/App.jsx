import React, { useState, useCallback } from 'react';
import ErrorBoundary from './components/common/ErrorBoundary';
import { ToastProvider, useToast } from './components/common/Toast';
import ConfirmDialog from './components/common/ConfirmDialog';
import StudentDashboard from './components/Student/StudentDashboard';
import WardenDashboard from './components/Warden/WardenDashboard';
import GuardDashboard from './components/Guard/GuardDashboard';
import { api } from './services/api';

const PORTALS = {
  student: { label: 'Student', icon: '\uD83C\uDF93' },
  warden: { label: 'Warden', icon: '\uD83D\uDC64' },
  guard: { label: 'Security', icon: '\uD83D\uDEE1\uFE0F' },
};

function AppContent() {
  const [portal, setPortal] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const toast = useToast();

  const handleReset = useCallback(async () => {
    setResetting(true);
    setShowResetConfirm(false);
    try {
      const result = await api.resetDatabase();
      toast(`Reset done: ${result.deletedCount} pass(es) removed`, 'success');
    } catch (err) {
      toast('Reset failed: ' + err.message, 'error');
    } finally {
      setResetting(false);
    }
  }, [toast]);

  if (!portal) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h1 style={styles.title}>GatePass</h1>
          <p style={styles.subtitle}>Digital Hostel Outing Approval System</p>
          <div style={styles.divider} />
          <div style={styles.buttons}>
            {Object.entries(PORTALS).map(([key, { label, icon }]) => (
              <button
                key={key}
                onClick={() => setPortal(key)}
                style={key === 'warden' ? { ...styles.btn, ...styles.btnOutline } : styles.btn}
              >
                <span style={styles.btnIcon}>{icon}</span>
                {label} Portal
              </button>
            ))}
          </div>
          <p style={styles.footer}>v1.0 &middot; College Project</p>
          <button
            onClick={() => setShowResetConfirm(true)}
            style={styles.resetLink}
          >
            &#8634; Reset Database (testing)
          </button>
        </div>

        {showResetConfirm && (
          <ConfirmDialog
            title="Reset Database?"
            message="This will permanently delete ALL outing passes and reset the identity counter. This action cannot be undone. Use only for testing/demo purposes."
            confirmLabel={resetting ? 'Resetting...' : 'Yes, Reset Everything'}
            confirmStyle="danger"
            onConfirm={handleReset}
            onCancel={() => setShowResetConfirm(false)}
          />
        )}
      </div>
    );
  }

  const portalInfo = PORTALS[portal];

  return (
    <div style={styles.appShell}>
      <nav style={styles.navBar}>
        <div style={styles.navLeft}>
          <span style={styles.navIcon}>{portalInfo.icon}</span>
          <span style={styles.navTitle}>
            GatePass <span style={styles.navSeparator}>/</span> {portalInfo.label}
          </span>
        </div>
        <div style={styles.navRight}>
          <button
            onClick={() => setShowResetConfirm(true)}
            style={styles.resetBtn}
            title="Reset all data for testing"
          >
            &#8634; Reset
          </button>
          <span style={styles.navPortalLabel}>{portalInfo.label} Portal</span>
          <button onClick={() => setPortal(null)} style={styles.navBtn}>
            &larr; Switch Portal
          </button>
        </div>
      </nav>

      {portal === 'student' && <StudentDashboard />}
      {portal === 'warden' && <WardenDashboard />}
      {portal === 'guard' && <GuardDashboard />}

      {showResetConfirm && (
        <ConfirmDialog
          title="Reset Database?"
          message="This will permanently delete ALL outing passes and reset the identity counter. This action cannot be undone."
          confirmLabel={resetting ? 'Resetting...' : 'Yes, Reset Everything'}
          confirmStyle="danger"
          onConfirm={handleReset}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </ErrorBoundary>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
  },
  card: {
    background: '#fff',
    padding: '48px 40px 32px',
    borderRadius: '16px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    textAlign: 'center',
    maxWidth: '400px',
    width: '90%',
    position: 'relative',
  },
  title: {
    fontSize: '38px',
    fontWeight: 800,
    color: '#1a1a2e',
    marginBottom: '4px',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: '13px',
    color: '#6c757d',
    marginBottom: 0,
  },
  divider: {
    height: '1px',
    background: '#e9ecef',
    margin: '24px 0',
  },
  buttons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  btn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    padding: '14px',
    fontSize: '16px',
    fontWeight: 600,
    cursor: 'pointer',
    border: 'none',
    background: '#1a1a2e',
    color: '#fff',
    borderRadius: '10px',
    transition: 'transform 0.15s, box-shadow 0.15s',
  },
  btnOutline: {
    background: 'transparent',
    border: '2px solid #1a1a2e',
    color: '#1a1a2e',
  },
  btnIcon: {
    fontSize: '20px',
  },
  footer: {
    marginTop: '24px',
    fontSize: '11px',
    color: '#adb5bd',
  },
  resetLink: {
    marginTop: '16px',
    padding: '6px 12px',
    fontSize: '11px',
    cursor: 'pointer',
    border: '1px solid #dee2e6',
    background: 'transparent',
    borderRadius: '6px',
    color: '#adb5bd',
    transition: 'color 0.15s, border-color 0.15s',
  },
  appShell: {
    minHeight: '100vh',
    background: '#f0f2f5',
  },
  navBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 20px',
    height: '50px',
    background: '#1a1a2e',
    color: '#fff',
  },
  navLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  navIcon: {
    fontSize: '20px',
  },
  navTitle: {
    fontSize: '16px',
    fontWeight: 700,
  },
  navSeparator: {
    color: 'rgba(255,255,255,0.4)',
    margin: '0 4px',
  },
  navRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  navPortalLabel: {
    fontSize: '12px',
    color: 'rgba(255,255,255,0.5)',
  },
  navBtn: {
    padding: '6px 14px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid rgba(255,255,255,0.25)',
    background: 'rgba(255,255,255,0.1)',
    color: '#fff',
    borderRadius: '6px',
    transition: 'background 0.15s',
  },
  resetBtn: {
    padding: '4px 12px',
    fontSize: '11px',
    fontWeight: 500,
    cursor: 'pointer',
    border: '1px solid rgba(255,255,255,0.2)',
    background: 'rgba(220,53,69,0.25)',
    color: '#f8d7da',
    borderRadius: '6px',
    transition: 'background 0.15s',
  },
};

export default App;
