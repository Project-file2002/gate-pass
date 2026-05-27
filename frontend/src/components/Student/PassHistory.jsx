import StatusBadge from '../common/StatusBadge';
import SkeletonCard from '../common/SkeletonCard';

function fmt(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function PassHistory({ passes, loading }) {
  if (loading) {
    return (
      <div>
        <h3 className="text-lg font-bold text-brand mb-4">Pass History</h3>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} lines={4} />
          ))}
        </div>
      </div>
    );
  }

  if (!passes || passes.length === 0) {
    return (
      <div>
        <h3 className="text-lg font-bold text-brand mb-4">Pass History</h3>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-sm font-semibold text-slate-600">No pass history yet</p>
          <p className="text-xs text-slate-400 mt-1">Submit your first outing request above</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-lg font-bold text-brand mb-4">
        Pass History
        <span className="ml-2 text-sm font-normal text-slate-500">({passes.length})</span>
      </h3>

      <div className="space-y-3">
        {passes.map((pass, idx) => (
          <div
            key={pass.passId}
            className="card-hover overflow-hidden"
            style={{ animation: `fade-in 0.3s ease ${idx * 0.05}s both` }}
          >
            <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <StatusBadge status={pass.status} />
              <span className="text-xs font-mono text-slate-500">#{pass.passId}</span>
            </div>

            <div className="px-4 py-3 space-y-1 text-sm">
              <Row label="To" value={pass.destination} />
              <Row label="Purpose" value={pass.purposeCategory} />
              <Row label="Depart" value={fmt(pass.outboundAt)} />
              <Row label="Return" value={fmt(pass.inboundAt)} />
              <Row label="Submitted" value={fmt(pass.createdAt)} />

              {pass.rejectionReason && (
                <div className="mt-2 rounded-md bg-rose-100 px-2.5 py-1.5 text-xs text-rose-800">
                  Rejected: {pass.rejectionReason}
                </div>
              )}
              {pass.approvedAt && (
                <div className="mt-2 rounded-md bg-emerald-100 px-2.5 py-1.5 text-xs text-emerald-800">
                  Approved: {fmt(pass.approvedAt)}
                </div>
              )}
              {pass.checkedOutAt && (
                <div className="mt-2 rounded-md bg-sky-100 px-2.5 py-1.5 text-xs text-sky-800">
                  Checked out: {fmt(pass.checkedOutAt)}
                </div>
              )}
              {pass.checkedInAt && (
                <div className="mt-2 rounded-md bg-slate-200 px-2.5 py-1.5 text-xs text-slate-700">
                  Checked in: {fmt(pass.checkedInAt)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex">
      <span className="text-slate-500 font-medium min-w-[80px]">{label}:</span>
      <span className="text-slate-800">{value}</span>
    </div>
  );
}

export default PassHistory;
