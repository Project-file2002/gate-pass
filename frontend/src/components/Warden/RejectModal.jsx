import React, { useState, useEffect, useRef } from 'react';

function RejectModal({ pass, onConfirm, onCancel }) {
  const [reason, setReason] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (reason.trim()) onConfirm(pass.passId, reason.trim());
  }

  return (
    <div style={overlayStyles} onClick={onCancel}>
      <div style={modalStyles} onClick={e => e.stopPropagation()}>
        <div style={headerStyles}>
          <span style={{ fontSize: '24px' }}>&#128683;</span>
          <h3 style={{ margin: 0, fontSize: '17px', color: '#1a1a2e' }}>Reject Pass #{pass.passId}</h3>
        </div>

        <p style={infoStyles}>
          Student: <strong>{pass.studentId}</strong> (Room {pass.roomNumber})
          <br />
          Destination: {pass.destination}
        </p>

        <form onSubmit={handleSubmit}>
          <label style={labelStyles}>Mandatory Rejection Reason</label>
          <textarea
            ref={inputRef}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="e.g. Parent permission missing, Incomplete details..."
            rows={3}
            style={textareaStyles}
            required
          />

          <div style={actionsStyles}>
            <button type="button" onClick={onCancel} style={cancelBtnStyles}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim()}
              style={{
                ...confirmBtnStyles,
                opacity: reason.trim() ? 1 : 0.5,
              }}
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const overlayStyles = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
  animation: 'fadeIn 0.15s ease',
};

const modalStyles = {
  background: '#fff', borderRadius: '14px', padding: '28px',
  width: '90%', maxWidth: '440px',
  boxShadow: '0 15px 50px rgba(0,0,0,0.25)',
  animation: 'fadeIn 0.2s ease',
};

const headerStyles = {
  display: 'flex', alignItems: 'center', gap: '10px',
  marginBottom: '12px',
};

const infoStyles = {
  fontSize: '13px', color: '#6c757d',
  marginBottom: '20px', lineHeight: 1.6,
  padding: '10px 12px', background: '#f8f9fa',
  borderRadius: '6px',
};

const labelStyles = {
  display: 'block', fontSize: '13px', fontWeight: 600,
  color: '#495057', marginBottom: '6px',
};

const textareaStyles = {
  width: '100%', padding: '10px 12px', fontSize: '14px',
  border: '1.5px solid #ced4da', borderRadius: '8px',
  resize: 'vertical', outline: 'none', fontFamily: 'inherit',
  transition: 'border-color 0.15s',
};

const actionsStyles = {
  display: 'flex', gap: '10px', justifyContent: 'flex-end',
  marginTop: '20px',
};

const cancelBtnStyles = {
  padding: '9px 20px', fontSize: '14px', cursor: 'pointer',
  border: '1px solid #ced4da', background: '#fff',
  borderRadius: '8px', color: '#495057',
  transition: 'background 0.15s',
};

const confirmBtnStyles = {
  padding: '9px 20px', fontSize: '14px', fontWeight: 600,
  cursor: 'pointer', border: 'none',
  background: '#dc3545', color: '#fff', borderRadius: '8px',
  transition: 'opacity 0.15s',
};

export default RejectModal;
