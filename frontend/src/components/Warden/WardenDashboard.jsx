import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../common/Toast';
import PendingQueue from './PendingQueue';
import ArchivedRecords from './ArchivedRecords';

const AUTO_REFRESH_INTERVAL = 10000;

function WardenDashboard() {
  const [tab, setTab] = useState('pending');
  const [actionLoading, setActionLoading] = useState(false);
  const toast = useToast();
  const intervalRef = useRef(null);

  const pendingApi = useApi(api.getPendingPasses);
  const archivedApi = useApi(api.getArchivedPasses);

  const loadPending = useCallback(() => pendingApi.execute(), []);
  const loadArchived = useCallback((studentId) => archivedApi.execute(studentId), []);

  useEffect(() => {
    loadPending();
    intervalRef.current = setInterval(loadPending, AUTO_REFRESH_INTERVAL);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [loadPending]);

  async function handleApprove(passId) {
    setActionLoading(true);
    try {
      await api.approvePass(passId);
      toast('Pass approved successfully', 'success');
      await loadPending();
    } catch (err) {
      toast('Failed to approve: ' + err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(passId, reason) {
    setActionLoading(true);
    try {
      await api.rejectPass(passId, reason);
      toast('Pass rejected', 'info');
      await loadPending();
    } catch (err) {
      toast('Failed to reject: ' + err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  }

  function handleSearch(studentId) {
    loadArchived(studentId || undefined);
  }

  function handleManualRefresh() {
    loadPending();
    toast('Refreshed', 'info');
  }

  return (
    <div style={styles.dashboard}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Warden Control Console</h2>
          <p style={styles.subtitle}>Hostel Outing Management &middot; Auto-refreshing every 10s</p>
        </div>
        <button onClick={handleManualRefresh} style={styles.refreshBtn}>
          Refresh Now
        </button>
      </div>

      <div style={styles.tabs}>
        <button
          onClick={() => setTab('pending')}
          style={{
            ...styles.tab,
            ...(tab === 'pending' ? styles.activeTab : {}),
          }}
        >
          Pending Queue
          {pendingApi.data && pendingApi.data.length > 0 && (
            <span style={styles.badge}>{pendingApi.data.length}</span>
          )}
        </button>
        <button
          onClick={() => { setTab('archived'); if (!archivedApi.data) loadArchived(); }}
          style={{
            ...styles.tab,
            ...(tab === 'archived' ? styles.activeTab : {}),
          }}
        >
          Archived Records
          {archivedApi.data && archivedApi.data.length > 0 && (
            <span style={{ ...styles.badge, background: '#6c757d', color: '#fff' }}>
              {archivedApi.data.length}
            </span>
          )}
        </button>
      </div>

      <div style={styles.content}>
        {tab === 'pending' && (
          <PendingQueue
            passes={pendingApi.data}
            loading={pendingApi.loading}
            onApprove={handleApprove}
            onReject={handleReject}
            actionLoading={actionLoading}
          />
        )}
        {tab === 'archived' && (
          <ArchivedRecords
            passes={archivedApi.data}
            loading={archivedApi.loading}
            onSearch={handleSearch}
          />
        )}
      </div>
    </div>
  );
}

const styles = {
  dashboard: {
    minHeight: 'calc(100vh - 50px)',
    background: '#f0f2f5',
    padding: '20px 24px',
    maxWidth: '1400px',
    margin: '0 auto',
  },
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '20px', flexWrap: 'wrap', gap: '12px',
  },
  title: {
    fontSize: '24px', fontWeight: 700, color: '#1a1a2e',
  },
  subtitle: {
    fontSize: '12px', color: '#6c757d', marginTop: '2px',
  },
  refreshBtn: {
    padding: '8px 18px', fontSize: '13px', fontWeight: 600,
    cursor: 'pointer', border: '1.5px solid #1a1a2e',
    background: '#fff', borderRadius: '8px', color: '#1a1a2e',
    transition: 'background 0.15s, color 0.15s',
  },
  tabs: {
    display: 'flex', gap: '4px', marginBottom: '20px',
    background: '#fff', borderRadius: '10px', padding: '4px',
    border: '1px solid #e9ecef', display: 'inline-flex',
  },
  tab: {
    padding: '8px 20px', fontSize: '14px', fontWeight: 600,
    cursor: 'pointer', border: 'none', background: 'transparent',
    borderRadius: '8px', color: '#6c757d',
    display: 'flex', alignItems: 'center', gap: '8px',
    transition: 'background 0.15s, color 0.15s',
  },
  activeTab: {
    background: '#1a1a2e', color: '#fff',
  },
  badge: {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    width: '22px', height: '22px', fontSize: '11px',
    borderRadius: '50%', background: '#ffc107',
    color: '#1a1a2e', fontWeight: 700,
  },
  content: {},
};

export default WardenDashboard;
