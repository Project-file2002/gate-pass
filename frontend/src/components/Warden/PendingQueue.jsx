import { useState } from 'react';
import StatusBadge from '../common/StatusBadge';
import SkeletonCard from '../common/SkeletonCard';
import ConfirmDialog from '../common/ConfirmDialog';
import RejectModal from './RejectModal';

function fmt(dateStr) {
  if (!dateStr) return '—';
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
  const [searchId, setSearchId] = useState('');

  if (loading) {
    return (
      <div>
        <h3 className="text-lg font-bold text-brand mb-4">Pending Requests</h3>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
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
        <h3 className="text-lg font-bold text-brand mb-4">Pending Requests</h3>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="text-4xl mb-3">✓</div>
          <p className="text-base font-semibold text-slate-600">All caught up!</p>
          <p className="text-sm text-slate-400 mt-1">No pending outing requests at the moment.</p>
        </div>
      </div>
    );
  }

  const query = searchId.trim().toLowerCase();
  const filtered = query
    ? passes.filter((p) => p.studentId.toLowerCase().includes(query))
    : passes;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-lg font-bold text-brand">
          Pending Requests
          <span className="ml-2 text-sm font-normal text-slate-500">({filtered.length})</span>
        </h3>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex gap-2 items-center w-full sm:w-auto"
        >
          <input
            placeholder="Search by Roll Number"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            className="input flex-1 sm:w-48 sm:flex-initial text-sm"
          />
          {searchId && (
            <button
              type="button"
              onClick={() => setSearchId('')}
              className="btn border border-slate-300 bg-white text-slate-600 text-sm py-2"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="text-4xl mb-3">🔎</div>
          <p className="text-base font-semibold text-slate-600">
            No pending records found for &quot;{searchId.trim()}&quot;
          </p>
          <p className="text-sm text-slate-400 mt-1">Try a different roll number.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((pass, idx) => (
          <div
            key={pass.passId}
            className="card-hover overflow-hidden flex flex-col"
            style={{ animation: `fade-in 0.3s ease ${idx * 0.05}s both` }}
          >
            <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <span className="text-xs font-mono font-semibold text-slate-500">#{pass.passId}</span>
              <StatusBadge status={pass.status} size="sm" />
            </div>

            <div className="px-4 py-3 flex-1 space-y-1 text-sm">
              <InfoRow label="Student" value={pass.studentId} />
              <InfoRow label="Room" value={pass.roomNumber} />
              <InfoRow label="Destination" value={pass.destination} />
              <InfoRow label="Purpose" value={pass.purposeCategory} />
              <InfoRow label="Depart" value={fmt(pass.outboundAt)} />
              <InfoRow label="Return" value={fmt(pass.inboundAt)} />
            </div>

            <div className="flex border-t border-slate-200">
              <button
                type="button"
                onClick={() => setConfirmApprove(pass.passId)}
                disabled={actionLoading}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => setRejectTarget(pass)}
                disabled={actionLoading}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 border-l border-white/20 disabled:opacity-60"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
        </div>
      )}

      {confirmApprove && (
        <ConfirmDialog
          title="Approve Outing Pass"
          message="Are you sure you want to approve this outing request? This action cannot be undone."
          confirmLabel="Approve"
          confirmStyle="primary"
          onConfirm={() => {
            onApprove(confirmApprove);
            setConfirmApprove(null);
          }}
          onCancel={() => setConfirmApprove(null)}
          busy={actionLoading}
        />
      )}

      {rejectTarget && (
        <RejectModal
          pass={rejectTarget}
          onConfirm={(passId, reason) => {
            onReject(passId, reason);
            setRejectTarget(null);
          }}
          onCancel={() => setRejectTarget(null)}
        />
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex">
      <span className="text-slate-500 font-medium min-w-[80px]">{label}:</span>
      <span className="text-slate-800">{value}</span>
    </div>
  );
}

export default PendingQueue;
