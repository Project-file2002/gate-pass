import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../../services/api';
import { useToast } from '../common/Toast';
import StatusBadge from '../common/StatusBadge';

const NOW = () => new Date();

function getPassStatus(outboundAt, inboundAt) {
  const now = NOW();
  const out = new Date(outboundAt);
  const inn = new Date(inboundAt);

  if (inn <= now) return { label: 'Returned', color: '#6c757d', bg: '#e9ecef', icon: '\u21B6' };
  if (out <= now) return { label: 'Currently Out', color: '#28a745', bg: '#d4edda', icon: '\u{1F6B6}' };
  return { label: 'Scheduled', color: '#0056b3', bg: '#cce5ff', icon: '\u23F0' };
}

function timeUntil(dt) {
  const diff = new Date(dt) - NOW();
  if (diff <= 0) return null;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function GuardDashboard() {
  const [allPasses, setAllPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [verifyId, setVerifyId] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const toast = useToast();
  const mountedRef = useRef(true);

  const fetchPasses = useCallback(async () => {
    try {
      const data = await api.getGuardActivePasses();
      if (mountedRef.current) setAllPasses(data);
    } catch (err) {
      if (mountedRef.current) toast('Failed to load passes', 'error');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchPasses();
    const interval = setInterval(fetchPasses, 15000);
    return () => { mountedRef.current = false; clearInterval(interval); };
  }, [fetchPasses]);

  const filtered = allPasses.filter(p =>
    p.studentId.toLowerCase().includes(search.toLowerCase())
  );

  async function handleVerify(e) {
    e.preventDefault();
    if (!verifyId.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const data = await api.verifyPass(verifyId.trim());
      setVerifyResult(data);
      toast(data.verified
        ? `Valid pass for ${verifyId}`
        : (data.message || `No pass for ${verifyId}`),
        data.verified ? 'success' : 'warning');
    } catch (err) {
      toast(err.message, 'error');
      setVerifyResult({ verified: false, message: err.message });
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div style={styles.wrapper}>
      {/* ── Verify Bar ── */}
      <div style={styles.verifyBar}>
        <span style={styles.verifyIcon}>&#128270;</span>
        <form onSubmit={handleVerify} style={styles.verifyForm}>
          <input
            placeholder="Enter student roll number to verify..."
            value={verifyId}
            onChange={e => setVerifyId(e.target.value)}
            style={styles.verifyInput}
          />
          <button type="submit" disabled={verifying} style={styles.verifyBtn}>
            {verifying ? '...' : 'Verify'}
          </button>
        </form>
        {verifyResult && (
          <span style={{
            fontSize: '12px',
            fontWeight: 600,
            color: verifyResult.verified ? '#28a745' : '#dc3545',
            whiteSpace: 'nowrap',
          }}>
            {verifyResult.verified ? '\u2713 ' : '\u2717 '}
            {verifyResult.verified ? 'PASS VALID' : 'NOT FOUND'}
          </span>
        )}
      </div>

      {/* ── Header ── */}
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>&#128737; Security Dashboard</h2>
          <p style={styles.subtitle}>
            {allPasses.length} approved passage{allPasses.length !== 1 ? 's' : ''}
            {' '}&middot;{' '}
            {allPasses.filter(p => getPassStatus(p.outboundAt, p.inboundAt).label === 'Currently Out').length} currently out
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            placeholder="Search by student ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={styles.searchInput}
          />
          <button onClick={fetchPasses} style={styles.refreshBtn} title="Refresh cards">
            &#8635;
          </button>
        </div>
      </div>

      {/* ── Card Grid ── */}
      {loading ? (
        <div style={styles.grid}>
          {[1, 2, 3, 4].map(i => <div key={i} style={styles.skeleton} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div style={styles.empty}>
          <span style={{ fontSize: '32px' }}>{search ? '\u{1F50D}' : '\u{1F4ED}'}</span>
          <p>{search ? 'No matching passes found.' : 'No approved passes yet.'}</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {filtered.map((pass, idx) => {
            const st = getPassStatus(pass.outboundAt, pass.inboundAt);
            const eta = timeUntil(pass.inboundAt);
            const depEta = timeUntil(pass.outboundAt);
            return (
              <div
                key={pass.passId}
                style={{
                  ...styles.passCard,
                  borderLeft: `4px solid ${st.color}`,
                  animation: `fadeIn 0.3s ease ${idx * 0.04}s both`,
                }}
              >
                {/* Top row: badge + status */}
                <div style={styles.cardHeader}>
                  <span style={styles.studentId}>{pass.studentId}</span>
                  <span style={{
                    ...styles.statusPill,
                    background: st.bg,
                    color: st.color,
                    border: `1px solid ${st.color}`,
                  }}>
                    {st.icon} {st.label}
                  </span>
                </div>

                {/* Details */}
                <div style={styles.cardBody}>
                  <div style={styles.cardRow}>
                    <span style={styles.cardLabel}>Room</span>
                    <span style={styles.cardValue}>{pass.roomNumber}</span>
                  </div>
                  <div style={styles.cardRow}>
                    <span style={styles.cardLabel}>Destination</span>
                    <span style={styles.cardValue}>{pass.destination}</span>
                  </div>
                  <div style={styles.cardRow}>
                    <span style={styles.cardLabel}>Purpose</span>
                    <span style={styles.cardValue}>{pass.purposeCategory}</span>
                  </div>
                </div>

                {/* Timings */}
                <div style={styles.timingSection}>
                  <div style={styles.timingCol}>
                    <span style={styles.timingLabel}>Departure</span>
                    <span style={styles.timingValue}>
                      {new Date(pass.outboundAt).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                    {depEta && <span style={{ ...styles.timingHint, color: '#0056b3' }}>in {depEta}</span>}
                  </div>
                  <div style={{ ...styles.timingCol, textAlign: 'right' }}>
                    <span style={styles.timingLabel}>Return by</span>
                    <span style={styles.timingValue}>
                      {new Date(pass.inboundAt).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                    {eta && <span style={{ ...styles.timingHint, color: '#dc3545' }}>{eta} left</span>}
                  </div>
                </div>

                {/* Footer */}
                <div style={styles.cardFooter}>
                  <StatusBadge status={pass.status} size="sm" />
                  {pass.approvedAt && (
                    <span style={styles.approvedAt}>
                      Approved {new Date(pass.approvedAt).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: 'calc(100vh - 50px)',
    background: '#f0f2f5',
    padding: '16px 24px',
  },
  verifyBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#fff',
    border: '1px solid #e9ecef',
    borderRadius: '10px',
    padding: '8px 16px',
    marginBottom: '16px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
  },
  verifyIcon: { fontSize: '18px' },
  verifyForm: { display: 'flex', gap: '6px', flex: 1, maxWidth: '440px' },
  verifyInput: {
    flex: 1,
    padding: '7px 12px',
    fontSize: '13px',
    border: '1px solid #ced4da',
    borderRadius: '6px',
    outline: 'none',
  },
  verifyBtn: {
    padding: '7px 16px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    border: 'none',
    background: '#1a1a2e',
    color: '#fff',
    borderRadius: '6px',
    whiteSpace: 'nowrap',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '16px',
  },
  title: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#1a1a2e',
    margin: 0,
  },
  subtitle: {
    fontSize: '13px',
    color: '#6c757d',
    marginTop: '2px',
  },
  searchInput: {
    padding: '8px 14px',
    fontSize: '14px',
    border: '1.5px solid #ced4da',
    borderRadius: '8px',
    outline: 'none',
    width: '220px',
    fontFamily: 'monospace',
  },
  refreshBtn: {
    padding: '8px 12px',
    fontSize: '16px',
    cursor: 'pointer',
    border: '1.5px solid #ced4da',
    background: '#fff',
    borderRadius: '8px',
    color: '#495057',
    lineHeight: 1,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
    gap: '14px',
  },
  passCard: {
    background: '#fff',
    borderRadius: '10px',
    padding: '14px 16px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    border: '1px solid #e9ecef',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    transition: 'transform 0.15s, box-shadow 0.15s',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  studentId: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#1a1a2e',
    fontFamily: 'monospace',
    letterSpacing: '0.5px',
  },
  statusPill: {
    fontSize: '10px',
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: '20px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    whiteSpace: 'nowrap',
  },
  cardBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
  },
  cardRow: {
    display: 'flex',
    fontSize: '13px',
  },
  cardLabel: {
    color: '#6c757d',
    minWidth: '75px',
    fontWeight: 500,
  },
  cardValue: {
    color: '#212529',
    fontWeight: 500,
  },
  timingSection: {
    display: 'flex',
    justifyContent: 'space-between',
    background: '#f8f9fa',
    borderRadius: '6px',
    padding: '8px 10px',
  },
  timingCol: {
    display: 'flex',
    flexDirection: 'column',
  },
  timingLabel: {
    fontSize: '10px',
    color: '#6c757d',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    fontWeight: 600,
  },
  timingValue: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#212529',
    fontFamily: 'monospace',
  },
  timingHint: {
    fontSize: '10px',
    fontWeight: 600,
    marginTop: '1px',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid #f0f0f0',
    paddingTop: '8px',
  },
  approvedAt: {
    fontSize: '10px',
    color: '#6c757d',
  },
  skeleton: {
    height: '180px',
    background: 'linear-gradient(90deg, #e9ecef 25%, #f8f9fa 50%, #e9ecef 75%)',
    backgroundSize: '200% 100%',
    borderRadius: '10px',
    animation: 'pulse 1.5s infinite',
    border: '1px solid #e9ecef',
  },
  empty: {
    textAlign: 'center',
    padding: '60px 20px',
    color: '#6c757d',
    fontSize: '15px',
  },
};

export default GuardDashboard;
