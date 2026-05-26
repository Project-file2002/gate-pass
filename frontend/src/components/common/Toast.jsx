import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

const TOAST_TYPES = {
  success: { bg: '#d4edda', color: '#155724', border: '#c3e6cb', icon: '\u2713' },
  error: { bg: '#f8d7da', color: '#721c24', border: '#f5c6cb', icon: '\u2717' },
  info: { bg: '#d1ecf1', color: '#0c5460', border: '#bee5eb', icon: '\u2139' },
  warning: { bg: '#fff3cd', color: '#856404', border: '#ffeeba', icon: '\u26A0' },
};

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      <div style={toastStyles.container}>
        {toasts.map(toast => {
          const t = TOAST_TYPES[toast.type] || TOAST_TYPES.info;
          return (
            <div
              key={toast.id}
              style={{
                ...toastStyles.toast,
                background: t.bg,
                color: t.color,
                borderColor: t.border,
                animation: 'slideIn 0.3s ease',
              }}
              onClick={() => removeToast(toast.id)}
            >
              <span style={toastStyles.icon}>{t.icon}</span>
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const toastStyles = {
  container: {
    position: 'fixed',
    top: '20px',
    right: '20px',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    maxWidth: '380px',
  },
  toast: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 16px',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '14px',
    fontWeight: 500,
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  icon: {
    fontSize: '16px',
    fontWeight: 700,
  },
};

export { ToastProvider, useToast };
