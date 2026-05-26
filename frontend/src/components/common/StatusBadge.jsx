import React from 'react';

const COLORS = {
  PENDING: { bg: '#fef3cd', text: '#856404', border: '#ffc107' },
  APPROVED: { bg: '#d4edda', text: '#155724', border: '#28a745' },
  REJECTED: { bg: '#f8d7da', text: '#721c24', border: '#dc3545' },
};

function StatusBadge({ status, size = 'md' }) {
  const colors = COLORS[status] || COLORS.PENDING;
  const padding = size === 'sm' ? '2px 8px' : '4px 14px';
  const fontSize = size === 'sm' ? '11px' : '13px';

  return (
    <span
      style={{
        display: 'inline-block',
        padding,
        fontSize,
        fontWeight: 600,
        borderRadius: '12px',
        backgroundColor: colors.bg,
        color: colors.text,
        border: `1.5px solid ${colors.border}`,
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
      }}
    >
      {status}
    </span>
  );
}

export default StatusBadge;
