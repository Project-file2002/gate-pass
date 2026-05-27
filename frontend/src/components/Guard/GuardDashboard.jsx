import { useState } from 'react';
import clsx from 'clsx';
import { useToast } from '../common/Toast';
import {
  useGuardActivePasses,
  useVerifyPass,
  useCheckOutPass,
  useCheckInPass,
} from '../../queries/passes';
import StatusBadge from '../common/StatusBadge';
import ConfirmDialog from '../common/ConfirmDialog';

const NOW = () => new Date();

/**
 * Compute pass lifecycle state using both the timestamps (checked-out / checked-in)
 * and the planned departure / return times.
 */
function getPassState(pass) {
  if (pass.checkedInAt) {
    return {
      key: 'returned',
      label: 'Returned',
      color: 'text-slate-600',
      bg: 'bg-slate-100',
      border: 'border-slate-400',
      icon: '↩️',
    };
  }
  if (pass.checkedOutAt) {
    return {
      key: 'out',
      label: 'Currently Out',
      color: 'text-emerald-700',
      bg: 'bg-emerald-100',
      border: 'border-emerald-500',
      icon: '🚶',
    };
  }
  const now = NOW();
  const out = new Date(pass.outboundAt);
  if (out <= now) {
    return {
      key: 'overdue-out',
      label: 'Awaiting Check-Out',
      color: 'text-amber-700',
      bg: 'bg-amber-100',
      border: 'border-amber-500',
      icon: '⏱️',
    };
  }
  return {
    key: 'scheduled',
    label: 'Scheduled',
    color: 'text-sky-700',
    bg: 'bg-sky-100',
    border: 'border-sky-500',
    icon: '⏰',
  };
}

function timeUntil(dt) {
  const diff = new Date(dt) - NOW();
  if (diff <= 0) return null;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function GuardDashboard() {
  const [search, setSearch] = useState('');
  const [verifyId, setVerifyId] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [confirm, setConfirm] = useState(null); // { type: 'out'|'in', pass }
  const toast = useToast();

  const passesQuery = useGuardActivePasses();
  const verifyMutation = useVerifyPass();
  const checkOutMutation = useCheckOutPass();
  const checkInMutation = useCheckInPass();

  const allPasses = passesQuery.data || [];
  const filtered = allPasses.filter((p) =>
    p.studentId.toLowerCase().includes(search.toLowerCase())
  );

  const currentlyOut = allPasses.filter((p) => p.checkedOutAt && !p.checkedInAt).length;

  async function handleVerify(e) {
    e.preventDefault();
    const id = verifyId.trim();
    if (!id) return;
    setVerifyResult(null);
    try {
      const data = await verifyMutation.mutateAsync(id);
      setVerifyResult(data);
      toast(
        data.verified ? `Valid pass for ${id}` : data.message || `No pass for ${id}`,
        data.verified ? 'success' : 'warning'
      );
    } catch (err) {
      toast(err.message, 'error');
      setVerifyResult({ verified: false, message: err.message });
    }
  }

  async function handleConfirm() {
    if (!confirm) return;
    const { type, pass } = confirm;
    try {
      if (type === 'out') {
        await checkOutMutation.mutateAsync(pass.passId);
        toast(`Checked out: ${pass.studentId}`, 'success');
      } else {
        await checkInMutation.mutateAsync(pass.passId);
        toast(`Checked in: ${pass.studentId}`, 'success');
      }
      setConfirm(null);
    } catch (err) {
      toast(err.message || 'Action failed', 'error');
    }
  }

  const actionBusy = checkOutMutation.isPending || checkInMutation.isPending;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-5">
      {/* Verify bar */}
      <div className="card flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 mb-4">
        <span className="text-lg hidden sm:inline">🔍</span>
        <form onSubmit={handleVerify} className="flex flex-1 gap-2 min-w-0">
          <input
            placeholder="Enter roll number to verify..."
            value={verifyId}
            onChange={(e) => setVerifyId(e.target.value)}
            className="input flex-1 min-w-0 text-sm"
          />
          <button
            type="submit"
            disabled={verifyMutation.isPending}
            className="btn-primary text-sm py-2 whitespace-nowrap shrink-0"
          >
            {verifyMutation.isPending ? '…' : 'Verify'}
          </button>
        </form>
        {verifyResult && (
          <span
            className={clsx(
              'w-full sm:w-auto text-xs font-bold whitespace-nowrap',
              verifyResult.verified ? 'text-emerald-600' : 'text-rose-600'
            )}
          >
            {verifyResult.verified ? '✓ PASS VALID' : '✗ NOT FOUND'}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-brand">🛡️ Security Dashboard</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {allPasses.length} active · {currentlyOut} currently out
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <input
            placeholder="Search by student ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input flex-1 sm:flex-initial sm:w-52 font-mono text-sm"
          />
          <button
            type="button"
            onClick={() => passesQuery.refetch()}
            className="btn border border-slate-300 bg-white text-slate-600 px-3 shrink-0"
            title="Refresh"
            aria-label="Refresh"
          >
            ↻
          </button>
        </div>
      </div>

      {passesQuery.isLoading ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 skeleton rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <div className="text-3xl mb-2">{search ? '🔍' : '📭'}</div>
          <p>{search ? 'No matching passes found.' : 'All clear — no active passages.'}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((pass, idx) => {
            const st = getPassState(pass);
            const eta = timeUntil(pass.inboundAt);
            const depEta = timeUntil(pass.outboundAt);
            const canCheckOut = !pass.checkedOutAt && !pass.checkedInAt;
            const canCheckIn = pass.checkedOutAt && !pass.checkedInAt;

            return (
              <div
                key={pass.passId}
                className={clsx('card border-l-4 flex flex-col overflow-hidden', st.border)}
                style={{ animation: `fade-in 0.3s ease ${idx * 0.04}s both` }}
              >
                <div className="p-4 sm:p-5 flex-1">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono font-bold text-brand text-base tracking-wide">
                      {pass.studentId}
                    </span>
                    <span
                      className={clsx(
                        'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border',
                        st.bg,
                        st.color,
                        st.border
                      )}
                    >
                      {st.icon} {st.label}
                    </span>
                  </div>

                  <div className="space-y-1 text-sm mb-3">
                    <Row label="Room" value={pass.roomNumber} />
                    <Row label="Destination" value={pass.destination} />
                    <Row label="Purpose" value={pass.purposeCategory} />
                  </div>

                  <div className="flex justify-between bg-slate-50 rounded-lg px-3 py-2 text-xs mb-3">
                    <div>
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">Departure</div>
                      <div className="font-mono font-semibold">
                        {fmt(pass.outboundAt)}
                      </div>
                      {pass.checkedOutAt ? (
                        <div className="text-emerald-600 font-semibold">
                          ✓ {fmtShort(pass.checkedOutAt)}
                        </div>
                      ) : (
                        depEta && <div className="text-sky-600 font-semibold">in {depEta}</div>
                      )}
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase">Return by</div>
                      <div className="font-mono font-semibold">{fmt(pass.inboundAt)}</div>
                      {pass.checkedInAt ? (
                        <div className="text-emerald-600 font-semibold">
                          ✓ {fmtShort(pass.checkedInAt)}
                        </div>
                      ) : (
                        eta && <div className="text-rose-600 font-semibold">{eta} left</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <StatusBadge status={pass.status} size="sm" />
                    {pass.approvedAt && (
                      <span className="text-[10px] text-slate-400">
                        Approved {fmtShort(pass.approvedAt)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action footer */}
                <div className="flex border-t border-slate-200 bg-slate-50">
                  {canCheckOut && (
                    <button
                      type="button"
                      onClick={() => setConfirm({ type: 'out', pass })}
                      disabled={actionBusy}
                      className="flex-1 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      ✓ Mark Check-Out
                    </button>
                  )}
                  {canCheckIn && (
                    <button
                      type="button"
                      onClick={() => setConfirm({ type: 'in', pass })}
                      disabled={actionBusy}
                      className="flex-1 py-3 text-sm font-semibold text-white bg-brand hover:bg-brand-dark disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      ↩ Mark Check-In
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.type === 'out' ? 'Confirm Check-Out' : 'Confirm Check-In'}
          message={
            confirm.type === 'out'
              ? `Mark ${confirm.pass.studentId} as checked out for ${confirm.pass.destination}? The student, parent, and warden will be notified.`
              : `Mark ${confirm.pass.studentId} as returned? The card will be removed from this dashboard and everyone will be notified.`
          }
          confirmLabel={confirm.type === 'out' ? 'Yes, Check Out' : 'Yes, Check In'}
          confirmStyle={confirm.type === 'out' ? 'primary' : 'primary'}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
          busy={actionBusy}
        />
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex text-sm">
      <span className="text-slate-500 font-medium min-w-[90px]">{label}</span>
      <span className="text-slate-800 font-medium break-words">{value}</span>
    </div>
  );
}

function fmt(d) {
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtShort(d) {
  return new Date(d).toLocaleString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default GuardDashboard;
