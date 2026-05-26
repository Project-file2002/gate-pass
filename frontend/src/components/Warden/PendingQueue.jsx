import React, { useState } from 'react';
import StatusBadge from '../common/StatusBadge';
import SkeletonCard from '../common/SkeletonCard';
import ConfirmDialog from '../common/ConfirmDialog';
import RejectModal from './RejectModal';

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PendingQueue({ passes, loading, onApprove, onReject, actionLoading }) {
  const [rejectTarget, setRejectTarget] = useState(null);
  const [confirmApprove, setConfirmApprove] = useState(null);

  if (loading) {
    return (
      <div>
        <h3 style={styles.heading}>Pending Requests</h3>
        <div style={styles.grid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} lines={5} />
          ))}
        </div>
      </div>
    );
  }

  if (!passes || passes.length === 0) {
    return (
      <div>
        <h3 style={styles.heading}>Pending Requests</h3>
        <div style={styles.emptyState}>
          <span style={styles.emptyIcon}>&#10003;</span>
          <p style={styles.emptyText}>All caught up!</p>
          <p style={styles.emptySubtext}>No pending outing requests at the moment.</p>
        </div>
      </div>
    );
  }

  function handleConfirmReject(passId, reason) {
    onReject(passId, reason);
    setRejectTarget(null);
  }

  function handleConfirmApprove() {
    if (confirmApprove) {
      onApprove(confirmApprove);
      setConfirmApprove(null);
    }
  }

  return (
    <div>
      <h3 style={styles.heading}>
        Pending Requests
        <span style={styles.count}>({passes.length})</span>
      </h3>

      <div style={styles.grid}>
        {passes.map((pass, idx) => (
          <div
            key={pass.passId}
            style={{
              ...styles.card,
              animation: `fadeIn 0.3s ease ${idx * 0.05}s both`,
            }}
          >
            <div style={styles.cardHeader}>
              <span style={styles.passId}>#{pass.passId}</span>
              <StatusBadge status={pass.status} size="sm" />
            </div>

            <div style={styles.cardBody}>
              <div style={styles.row}>
                <span style={styles.label}>Student:</span>
                <span style={styles.value}>{pass.studentId}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.label}>Room:</span>
                <span style={styles.value}>{pass.roomNumber}</span>
              </div>
              <div style={styles.row}>
                <span style={styles.label}>Destination:</span>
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
            </div>

            <div style={styles.actions}>
              <button
                onClick={() => setConfirmApprove(pass.passId)}
                disabled={actionLoading}
                style={{ ...styles.approveBtn, opacity: actionLoading ? 0.6 : 1 }}
              >
                {actionLoading && confirmApprove === pass.passId ? '...' : 'Approve'}
              </button>
              <button
                onClick={() => setRejectTarget(pass)}
                disabled={actionLoading}
                style={{ ...styles.rejectBtn, opacity: actionLoading ? 0.6 : 1 }}
              >
                {actionLoading && rejectTarget?.passId === pass.passId ? '...' : 'Reject'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {confirmApprove && (
        <ConfirmDialog
          title="Approve Outing Pass"
          message="Are you sure you want to approve this outing request? This action cannot be undone."
          confirmLabel="Approve"
          confirmStyle="primary"
          onConfirm={handleConfirmApprove}
          onCancel={() => setConfirmApprove(null)}
        />
      )}

      {rejectTarget && (
        <RejectModal
          pass={rejectTarget}
          onConfirm={handleConfirmReject}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}

const styles = {
  heading: {
    fontSize: '18px', fontWeight: 600, color: '#1a1a2e', marginBottom: '16px',
  },
  count: {
    fontSize: '13px', fontWeight: 400, color: '#6c757d', marginLeft: '8px',
  },
  grid: {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '14px',
  },
  card: {
    background: '#fff', borderRadius: '10px',
    boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
    border: '1px solid #e9ecef', overflow: 'hidden',
    transition: 'box-shadow 0.2s, transform 0.2s',
  },
  cardHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '10px 14px', background: '#f8f9fa', borderBottom: '1px solid #e9ecef',
  },
  passId: {
    fontSize: '12px', color: '#6c757d', fontFamily: 'monospace', fontWeight: 600,
  },
  cardBody: {
    padding: '12px 14px',
  },
  row: {
    display: 'flex', marginBottom: '3px', fontSize: '13px',
  },
  label: {
    color: '#6c757d', minWidth: '75px', fontWeight: 500,
  },
  value: {
    color: '#212529',
  },
  actions: {
    display: 'flex', borderTop: '1px solid #e9ecef',
  },
  approveBtn: {
    flex: 1, padding: '10px', fontSize: '14px', fontWeight: 600,
    cursor: 'pointer', border: 'none', background: '#28a745', color: '#fff',
    transition: 'opacity 0.15s',
  },
  rejectBtn: {
    flex: 1, padding: '10px', fontSize: '14px', fontWeight: 600,
    cursor: 'pointer', border: 'none', background: '#dc3545', color: '#fff',
    borderLeft: '1px solid rgba(255,255,255,0.2)',
    transition: 'opacity 0.15s',
  },
  emptyState: {
    padding: '50px 20px', textAlign: 'center',
    background: '#fff', borderRadius: '12px',
    border: '1px dashed #ced4da',
  },
  emptyIcon: {
    fontSize: '40px', display: 'block', marginBottom: '12px',
  },
  emptyText: {
    fontSize: '16px', fontWeight: 600, color: '#495057', marginBottom: '4px',
  },
  emptySubtext: {
    fontSize: '13px', color: '#adb5bd',
  },
};

export default PendingQueue;
