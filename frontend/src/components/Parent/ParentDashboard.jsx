import { useState } from 'react';
import clsx from 'clsx';
import { useToast } from '../common/Toast';
import { useActivePass, useStudentPasses } from '../../queries/passes';
import { useNotifications } from '../../queries/notifications';
import StatusBadge from '../common/StatusBadge';

function getPassStatus(pass) {
  if (pass.checkedInAt) {
    return {
      label: 'Returned',
      color: 'text-slate-600',
      border: 'border-slate-400',
      bg: 'bg-slate-100',
      icon: '↩️',
      description: 'Your child has checked back into the hostel safely.',
    };
  }
  if (pass.checkedOutAt) {
    return {
      label: 'Currently Out',
      color: 'text-emerald-700',
      border: 'border-emerald-500',
      bg: 'bg-emerald-50',
      icon: '🚶',
      description: 'Your child has been checked out by the guard and is now outside the campus.',
    };
  }
  const now = new Date();
  const out = new Date(pass.outboundAt);
  if (out <= now) {
    return {
      label: 'Awaiting Check-Out',
      color: 'text-amber-700',
      border: 'border-amber-500',
      bg: 'bg-amber-50',
      icon: '⏱️',
      description: 'Departure time has arrived. Waiting for the guard to mark check-out.',
    };
  }
  return {
    label: 'Scheduled',
    color: 'text-sky-700',
    border: 'border-sky-500',
    bg: 'bg-sky-50',
    icon: '⏳',
    description: 'Outing approved but departure time is in the future.',
  };
}

function ParentDashboard() {
  const [studentId, setStudentId] = useState('');
  const [searchedId, setSearchedId] = useState('');
  const toast = useToast();

  const activeQuery = useActivePass(searchedId, { enabled: Boolean(searchedId) });
  const passesQuery = useStudentPasses(searchedId, { enabled: Boolean(searchedId) });
  const notifsQuery = useNotifications('parent', searchedId, { enabled: Boolean(searchedId) });

  function handleSearch(e) {
    e?.preventDefault();
    const query = studentId.trim();
    if (!query) return;
    setSearchedId(query);
    toast(`Tracking Student: ${query}`, 'success');
  }

  const loading =
    searchedId &&
    (activeQuery.isFetching || passesQuery.isFetching || notifsQuery.isFetching) &&
    !activeQuery.data &&
    !passesQuery.data;

  const activePass = activeQuery.data?.active ? activeQuery.data.pass : null;
  const history = (passesQuery.data || []).filter((p) => p.status !== 'PENDING');
  const notifications = notifsQuery.data || [];

  let statusInfo = {
    label: 'Inside Hostel',
    color: 'text-sky-700',
    border: 'border-sky-500',
    bg: 'bg-sky-50',
    icon: '🏠',
    description: 'Your child is currently present inside the hostel campus.',
  };

  if (activePass && activePass.status === 'APPROVED') {
    statusInfo = getPassStatus(activePass);
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      <div className="card p-5 sm:p-8 text-center mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-brand">👨‍👩‍👧‍👦 Parent Portal</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-4 sm:mb-5">
          Track your child&apos;s outing status, current location, and gate history.
        </p>
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 sm:gap-3 max-w-xl mx-auto">
          <input
            placeholder="Enter Student Roll / ID (e.g. 20CS101)..."
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="input flex-1"
          />
          <button type="submit" disabled={loading} className="btn-primary px-6 py-2.5">
            {loading ? 'Searching…' : 'Track Ward'}
          </button>
        </form>
      </div>

      {searchedId && !loading && (
        <div className="grid lg:grid-cols-12 gap-5 sm:gap-6">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            {/* Status card */}
            <div className={clsx('card-padded border-l-[6px]', statusInfo.border)}>
              <div className="flex items-center gap-4">
                <span
                  className={clsx(
                    'flex h-14 w-14 items-center justify-center rounded-xl text-2xl',
                    statusInfo.bg
                  )}
                >
                  {statusInfo.icon}
                </span>
                <div>
                  <div className="text-[11px] font-bold text-slate-400 tracking-wider">CURRENT STATUS</div>
                  <div className={clsx('text-xl font-extrabold', statusInfo.color)}>{statusInfo.label}</div>
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-4">{statusInfo.description}</p>
              {statusInfo.label === 'Currently Out' && (
                <div className="flex items-center gap-2 mt-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-soft-pulse" />
                  <span className="text-xs font-semibold text-emerald-600">Live Tracking Active</span>
                </div>
              )}
            </div>

            {/* Active pass */}
            {activePass ? (
              <div className="card-padded">
                <h3 className="text-base font-bold text-brand mb-4">🎫 Active Gate Pass Details</h3>
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <Info label="Destination" value={activePass.destination} />
                  <Info label="Room Number" value={activePass.roomNumber} />
                  <Info label="Purpose" value={activePass.purposeCategory} />
                  <div>
                    <div className="label">Approval Status</div>
                    <StatusBadge status={activePass.status} size="sm" />
                  </div>
                </div>
                <div className="flex justify-between bg-slate-50 rounded-xl px-4 py-3 border border-slate-100">
                  <TimeBlock label="Departure Schedule" value={activePass.outboundAt} />
                  <TimeBlock label="Expected Return By" value={activePass.inboundAt} align="right" />
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-slate-500 text-sm">
                <div className="text-3xl mb-2">📝</div>
                No active pending or approved gate pass exists for this student at this time.
              </div>
            )}

            {/* History */}
            <div className="card-padded">
              <h3 className="text-base font-bold text-brand mb-4">📜 Past Outings Log</h3>
              {history.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">No historical records found.</p>
              ) : (
                <div className="space-y-2">
                  {history.map((pass) => (
                    <div
                      key={pass.passId}
                      className="rounded-xl bg-slate-50 border border-slate-100 px-4 py-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-brand">{pass.destination}</span>
                        <StatusBadge status={pass.status} size="sm" />
                      </div>
                      <div className="flex gap-3 mt-1 text-xs text-slate-500">
                        <span>
                          📅{' '}
                          {new Date(pass.outboundAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <span>• Purpose: {pass.purposeCategory}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Notifications sidebar */}
          <div className="lg:col-span-5">
            <div className="card-padded lg:sticky lg:top-20">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-brand">🔔 Live Alerts for Parents</h3>
                {notifications.length > 0 && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                    {notifications.length}
                  </span>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <div className="text-3xl mb-2">🔕</div>
                  <p className="text-sm">
                    No alert logs yet. When your child departs, you will get instant alerts here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto">
                  {notifications.map((notif) => (
                    <div
                      key={notif.notificationId}
                      className="rounded-xl border-l-4 border-l-brand-accent bg-slate-50 px-3.5 py-3"
                    >
                      <div className="flex justify-between items-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
                        <span className="text-[10px] font-semibold text-slate-400">
                          {new Date(notif.createdAt).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-brand mt-1">{notif.title}</h4>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{notif.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="text-sm font-semibold text-brand">{value}</div>
    </div>
  );
}

function TimeBlock({ label, value, align = 'left' }) {
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <div className="text-[10px] font-semibold text-slate-500 uppercase">{label}</div>
      <div className="text-sm font-bold font-mono text-slate-700">
        {new Date(value).toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })}
      </div>
    </div>
  );
}

export default ParentDashboard;
