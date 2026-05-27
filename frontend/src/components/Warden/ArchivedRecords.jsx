import { useState } from 'react';
import clsx from 'clsx';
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

function ArchivedRecords({ passes, loading, onSearch }) {
  const [searchId, setSearchId] = useState('');

  function handleSearch(e) {
    e.preventDefault();
    onSearch?.(searchId.trim());
  }

  function handleClear() {
    setSearchId('');
    onSearch?.('');
  }

  if (loading) {
    return (
      <div>
        <h3 className="text-lg font-bold text-brand mb-4">Archived Records</h3>
        <SkeletonCard type="table" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-lg font-bold text-brand">Archived Records</h3>
        <form onSubmit={handleSearch} className="flex gap-2 items-center w-full sm:w-auto">
          <input
            placeholder="Search by Roll Number"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            className="input flex-1 sm:w-48 sm:flex-initial text-sm"
          />
          <button type="submit" className="btn-primary text-sm py-2 whitespace-nowrap">
            Search
          </button>
          {searchId && (
            <button
              type="button"
              onClick={handleClear}
              className="btn border border-slate-300 bg-white text-slate-600 text-sm py-2"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {!passes || passes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="text-4xl mb-3">🗄️</div>
          <p className="text-sm font-semibold text-slate-600">
            {searchId ? `No records found for "${searchId}"` : 'No archived records'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {searchId ? 'Try a different roll number' : 'Approved/rejected passes will appear here'}
          </p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase tracking-wide">
                {['#', 'Student', 'Room', 'Destination', 'Depart', 'Return', 'Status', 'Approved At', 'Reason'].map(
                  (h) => (
                    <th key={h} className="px-3 py-2.5 border-b-2 border-slate-200 whitespace-nowrap">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {passes.map((pass, idx) => (
                <tr
                  key={pass.passId}
                  className={clsx(
                    'border-b border-slate-100 hover:bg-slate-50/80',
                    pass.status === 'REJECTED' && 'bg-rose-50/50',
                    pass.status === 'APPROVED' && 'bg-emerald-50/50'
                  )}
                  style={{ animation: `fade-in 0.2s ease ${idx * 0.03}s both` }}
                >
                  <td className="px-3 py-2">{pass.passId}</td>
                  <td className="px-3 py-2 font-mono text-xs">{pass.studentId}</td>
                  <td className="px-3 py-2">{pass.roomNumber}</td>
                  <td className="px-3 py-2">{pass.destination}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{fmt(pass.outboundAt)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{fmt(pass.inboundAt)}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={pass.status} size="sm" />
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{fmt(pass.approvedAt)}</td>
                  <td
                    className={clsx(
                      'px-3 py-2 max-w-[150px] truncate',
                      pass.rejectionReason ? 'text-rose-600' : 'text-slate-400'
                    )}
                    title={pass.rejectionReason || ''}
                  >
                    {pass.rejectionReason || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-3 py-2 text-right text-xs text-slate-400 border-t border-slate-100">
            Showing {passes.length} record{passes.length !== 1 ? 's' : ''}
          </div>
        </div>
      )}
    </div>
  );
}

export default ArchivedRecords;
