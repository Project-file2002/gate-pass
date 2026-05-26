import React from 'react';

function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', confirmStyle = 'primary', onConfirm, onCancel }) {
  return (
    <div style={overlayStyles} onClick={onCancel}>
      <div style={dialogStyles} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 8px', fontSize: '17px', color: '#1a1a2e' }}>{title}</h3>
        <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#6c757d', lineHeight: 1.5 }}>{message}</p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            style={{
              padding: '8px 18px', fontSize: '14px', cursor: 'pointer',
              border: '1px solid #ced4da', background: '#fff', borderRadius: '6px', color: '#495057',
            }}
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: '8px 18px', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              border: 'none', borderRadius: '6px',
              background: confirmStyle === 'danger' ? '#dc3545' : '#28a745',
              color: '#fff',
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

const overlayStyles = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  animation: 'fadeIn 0.15s ease',
};

const dialogStyles = {
  background: '#fff', borderRadius: '12px', padding: '28px',
  width: '90%', maxWidth: '400px',
  boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
};

export default ConfirmDialog;
