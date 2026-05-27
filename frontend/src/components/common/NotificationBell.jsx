import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  useNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '../../queries/notifications';

const TYPE_STYLES = {
  success: { border: 'border-l-emerald-500', bg: 'bg-emerald-50', icon: '✅' },
  error: { border: 'border-l-rose-500', bg: 'bg-rose-50', icon: '❌' },
  warning: { border: 'border-l-amber-500', bg: 'bg-amber-50', icon: '⚠️' },
  info: { border: 'border-l-sky-500', bg: 'bg-sky-50', icon: 'ℹ️' },
};

function NotificationBell({ portal, studentId }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  const { data: notifications = [] } = useNotifications(portal, studentId);
  const markRead = useMarkNotificationRead(portal, studentId);
  const markAll = useMarkAllNotificationsRead(portal, studentId);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    function handler(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="relative inline-flex" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-lg leading-none hover:bg-white/20 transition"
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-full sm:mt-2 left-2 sm:left-auto w-auto sm:w-[360px] max-w-[calc(100vw-1rem)] max-h-[70vh] sm:max-h-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl z-[1000] animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="text-sm font-bold text-slate-800">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                className="text-xs font-semibold text-brand-accent hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[calc(70vh-3rem)] sm:max-h-[400px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-5 py-10 text-center text-slate-400">
                <div className="text-3xl mb-2">🔕</div>
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              notifications.map((n) => {
                const t = TYPE_STYLES[n.type] || TYPE_STYLES.info;
                return (
                  <button
                    key={n.notificationId}
                    type="button"
                    onClick={() => !n.isRead && markRead.mutate(n.notificationId)}
                    className={clsx(
                      'relative w-full text-left border-b border-slate-100 border-l-4 px-3.5 py-3 transition hover:bg-slate-50',
                      t.border,
                      n.isRead ? 'bg-white opacity-70' : t.bg
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{t.icon}</span>
                      <span className="flex-1 text-sm font-semibold text-slate-800">{n.title}</span>
                      <span className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                        {new Date(n.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="ml-6 mt-1 text-xs text-slate-600 leading-snug">{n.message}</p>
                    {!n.isRead && (
                      <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-brand-accent" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
