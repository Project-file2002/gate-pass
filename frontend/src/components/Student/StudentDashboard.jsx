import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../common/Toast';
import OutingRequestForm from './OutingRequestForm';
import PassHistory from './PassHistory';
import StatusBadge from '../common/StatusBadge';

function StudentDashboard() {
  const [studentId, setStudentId] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const toast = useToast();

  const passesApi = useApi(api.getStudentPasses);
  const activeApi = useApi(api.getActivePass);

  useEffect(() => {
    if (loggedIn && studentId) {
      passesApi.execute(studentId);
      activeApi.execute(studentId);
    }
  }, [loggedIn, studentId]);

  function handleLogin(e) {
    e.preventDefault();
    if (studentId.trim()) {
      setLoggedIn(true);
      toast(`Welcome, ${studentId}!`, 'info');
    }
  }

  async function handleNewPass() {
    await Promise.all([
      passesApi.execute(studentId),
      activeApi.execute(studentId),
    ]);
  }

  if (!loggedIn) {
    return (
      <div style={styles.loginContainer}>
        <div style={styles.loginCard}>
          <div style={styles.loginIcon}>&#128203;</div>
          <h1 style={styles.title}>GatePass</h1>
          <p style={styles.subtitle}>Digital Hostel Outing System</p>
          <form onSubmit={handleLogin} style={styles.loginForm}>
            <input
              placeholder="Enter your Student ID"
              value={studentId}
              onChange={e => setStudentId(e.target.value)}
              style={styles.loginInput}
              required
              autoFocus
            />
            <button type="submit" style={styles.loginBtn}>
              Continue
            </button>
          </form>
        </div>
      </div>
    );
  }

  const activePass = activeApi.data?.active ? activeApi.data.pass : null;

  return (
    <div style={styles.dashboard}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.headerTitle}>Student Dashboard</h2>
          <p style={styles.headerId}>{studentId} &middot; {activeApi.data?.pass?.roomNumber || '--'}</p>
        </div>
        <div style={{
          ...styles.statusBox,
          borderLeft: `4px solid ${activePass ? '#dc3545' : '#28a745'}`,
        }}>
          <div style={styles.statusDot(activePass ? '#dc3545' : '#28a745')} />
          {activePass ? (
            <div>
              <span style={{ ...styles.statusLabel, color: '#dc3545' }}>On Active Outing</span>
              <span style={{ fontSize: '11px', color: '#6c757d', display: 'block' }}>
                Pass #{activePass.passId}
              </span>
            </div>
          ) : (
            <span style={{ ...styles.statusLabel, color: '#28a745' }}>
              Inside Campus
            </span>
          )}
        </div>
      </div>

      <div style={styles.content}>
        <div style={styles.leftPane}>
          {activePass ? (
            <div style={styles.activePassBanner}>
              <div style={styles.activePassHeader}>
                <StatusBadge status={activePass.status} />
                <span style={styles.activePassId}>Pass #{activePass.passId}</span>
              </div>
              <div style={styles.activePassBody}>
                <div><strong>Destination:</strong> {activePass.destination}</div>
                <div><strong>Purpose:</strong> {activePass.purposeCategory}</div>
                <div><strong>Depart:</strong> {new Date(activePass.outboundAt).toLocaleString('en-IN')}</div>
                <div><strong>Return by:</strong> {new Date(activePass.inboundAt).toLocaleString('en-IN')}</div>
              </div>
              <div style={styles.activePassNote}>
                You cannot submit a new request while you have an active pass.
              </div>
            </div>
          ) : (
            <OutingRequestForm
              studentId={studentId}
              onSuccess={handleNewPass}
            />
          )}
        </div>
        <div style={styles.rightPane}>
          <PassHistory
            passes={passesApi.data}
            loading={passesApi.loading}
          />
        </div>
      </div>

      <button
        onClick={() => { setLoggedIn(false); setStudentId(''); }}
        style={styles.logoutBtn}
      >
        &larr; Logout
      </button>
    </div>
  );
}

const styles = {
  loginContainer: {
    minHeight: 'calc(100vh - 50px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
  },
  loginCard: {
    background: '#fff',
    padding: '40px 36px',
    borderRadius: '14px',
    boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
    textAlign: 'center',
    width: '100%',
    maxWidth: '380px',
    animation: 'fadeIn 0.4s ease',
  },
  loginIcon: {
    fontSize: '48px',
    marginBottom: '12px',
  },
  title: {
    fontSize: '32px',
    fontWeight: 700,
    color: '#1a1a2e',
    marginBottom: '4px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#6c757d',
    marginBottom: '28px',
  },
  loginForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  loginInput: {
    padding: '12px 14px',
    fontSize: '15px',
    border: '1.5px solid #ced4da',
    borderRadius: '8px',
    textAlign: 'center',
    outline: 'none',
    fontFamily: 'monospace',
    letterSpacing: '1px',
    transition: 'border-color 0.15s',
  },
  loginBtn: {
    padding: '12px',
    fontSize: '16px',
    fontWeight: 600,
    color: '#fff',
    background: '#1a1a2e',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'opacity 0.15s',
  },
  dashboard: {
    minHeight: 'calc(100vh - 50px)',
    background: '#f0f2f5',
    padding: '20px 24px',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    flexWrap: 'wrap',
    gap: '12px',
  },
  headerTitle: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#1a1a2e',
  },
  headerId: {
    fontSize: '13px',
    color: '#6c757d',
    fontFamily: 'monospace',
  },
  statusBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 16px',
    background: '#fff',
    borderRadius: '8px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
    minWidth: '160px',
  },
  statusDot: (color) => ({
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: color,
    flexShrink: 0,
  }),
  statusLabel: {
    fontSize: '13px',
    fontWeight: 600,
  },
  content: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '24px',
  },
  leftPane: {},
  rightPane: {},
  activePassBanner: {
    background: '#d4edda',
    border: '2px solid #c3e6cb',
    borderRadius: '12px',
    overflow: 'hidden',
    animation: 'fadeIn 0.3s ease',
  },
  activePassHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    background: '#c3e6cb',
  },
  activePassId: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#155724',
    fontFamily: 'monospace',
  },
  activePassBody: {
    padding: '14px 16px',
    fontSize: '14px',
    lineHeight: 1.8,
    color: '#155724',
  },
  activePassNote: {
    padding: '8px 16px',
    fontSize: '12px',
    background: '#fef3cd',
    color: '#856404',
    borderTop: '1px solid #c3e6cb',
  },
  logoutBtn: {
    marginTop: '24px',
    padding: '8px 20px',
    fontSize: '13px',
    cursor: 'pointer',
    border: '1px solid #6c757d',
    background: 'transparent',
    borderRadius: '6px',
    color: '#6c757d',
    transition: 'background 0.15s, color 0.15s',
  },
};

export default StudentDashboard;
