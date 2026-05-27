import { createContext, useContext, useState, useCallback } from 'react';
import clsx from 'clsx';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: 'bg-emerald-50 border-emerald-300 text-emerald-800',
  error: 'bg-rose-50 border-rose-300 text-rose-800',
  info: 'bg-sky-50 border-sky-300 text-sky-800',
  warning: 'bg-amber-50 border-amber-300 text-amber-800',
};

const TOAST_ICONS = {
  success: '✓',
  error: '✕',
  info: 'i',
  warning: '!',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={addToast}>
      {children}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => removeToast(t.id)}
            className={clsx(
              'flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg animate-slide-in text-left',
              TOAST_STYLES[t.type] || TOAST_STYLES.info
            )}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/60 font-bold">
              {TOAST_ICONS[t.type] || TOAST_ICONS.info}
            </span>
            <span className="flex-1">{t.message}</span>
          </button>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
