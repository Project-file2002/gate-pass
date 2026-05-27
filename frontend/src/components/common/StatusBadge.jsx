import clsx from 'clsx';

const COLORS = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-500',
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-500',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-500',
};

function StatusBadge({ status, size = 'md' }) {
  const color = COLORS[status] || COLORS.PENDING;

  return (
    <span
      className={clsx(
        'inline-block rounded-full border-[1.5px] font-semibold uppercase tracking-wider',
        color,
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'
      )}
    >
      {status}
    </span>
  );
}

export default StatusBadge;
