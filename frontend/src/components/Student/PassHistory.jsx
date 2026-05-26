import React from 'react';
import StatusBadge from '../common/StatusBadge';
import SkeletonCard from '../common/SkeletonCard';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PassHistory({ passes, loading }) {
  if (loading) {
    return (
      <div style={styles.container}>
        <h3 style={styles.heading}>Pass History</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} lines={4} />
          ))}
        </div>
      </div>
    );
  }

  if (!passes || passes.length === 0) {
    return (
      <div style={styles.container}>
        <h3 style={styles.heading}>Pass History</h3>
        <div style={styles.emptyState}>
          <span style={styles.emptyIcon}>&#128203;</span>
          <p style={styles.emptyText}>No pass history yet</p>
          <p style={styles.emptySubtext}>Submit your first outing request above</p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h3 style={styles.heading}>
        Pass History
        <span style={styles.count}>({passes.length})</span>
      </h3>

      <div style={styles.list}>
        {passes.map((pass, idx) => (
          <div
            key={pass.passId}
            style={{
              ...styles.card,
              animation: `fadeIn 0.3s ease ${idx * 0.05}s both`,
            }}
          >
            <div style={styles.cardHeader}>
              <StatusBadge status={pass.status} />
              <span style={styles.passId}>#{pass.passId}</span>
            </div>

            <div style={styles.cardBody}>
              <div style={styles.row}>
                <span style={styles.label}>To:</span>
                <span style={styles.value}>{pass.destination}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.label}>Purpose:</span>
                <span style={styles.value}>{pass.purposeCategory}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.label}>Depart:</span>
                <span style={styles.value}>{formatDate(pass.outboundAt)}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.label}>Return:</span>
                <span style={styles.value}>{formatDate(pass.inboundAt)}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.label}>Submitted:</span>
                <span style={styles.value}>{formatDate(pass.createdAt)}</span>
              </div>

              {pass.rejectionReason && (
                <div style={styles.rejectionBox}>
                  Rejected: {pass.rejectionReason}
                </div>
              )}
              {pass.approvedAt && (
                <div style={styles.approvalBox}>
                  Approved: {formatDate(pass.approvedAt)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: {
    marginTop: '20px',
  },
  heading: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#1a1a2e',
    marginBottom: '14px',
  },
  count: {
    fontSize: '13px',
    fontWeight: 400,
    color: '#6c757d',
    marginLeft: '8px',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  card: {
    background: '#fff',
    border: '1px solid #e9ecef',
    borderRadius: '8px',
    overflow: 'hidden',
    transition: 'box-shadow 0.2s, transform 0.2s',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 14px',
    background: '#f8f9fa',
    borderBottom: '1px solid #e9ecef',
  },
  passId: {
    fontSize: '12px',
    color: '#6c757d',
    fontFamily: 'monospace',
  },
  cardBody: {
    padding: '12px 14px',
  },
  row: {
    display: 'flex',
    marginBottom: '4px',
    fontSize: '13px',
  },
  label: {
    color: '#6c757d',
    minWidth: '70px',
    fontWeight: 500,
  },
  value: {
    color: '#212529',
  },
  rejectionBox: {
    marginTop: '8px',
    padding: '8px 10px',
    background: '#f8d7da',
    color: '#721c24',
    borderRadius: '4px',
    fontSize: '12px',
  },
  approvalBox: {
    marginTop: '8px',
    padding: '8px 10px',
    background: '#d4edda',
    color: '#155724',
    borderRadius: '4px',
    fontSize: '12px',
  },
  emptyState: {
    padding: '40px 20px',
    textAlign: 'center',
    background: '#fff',
    borderRadius: '10px',
    border: '1px dashed #ced4da',
  },
  emptyIcon: {
    fontSize: '36px',
    display: 'block',
    marginBottom: '12px',
  },
  emptyText: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#495057',
    marginBottom: '4px',
  },
  emptySubtext: {
    fontSize: '13px',
    color: '#adb5bd',
  },
};

export default PassHistory;
