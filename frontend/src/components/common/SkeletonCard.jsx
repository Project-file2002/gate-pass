import clsx from 'clsx';

function Bar({ width = '70%', height = 'h-3', className = '' }) {
  return (
    <div
      style={{ width }}
      className={clsx('skeleton', height, className)}
    />
  );
}

function SkeletonCard({ lines = 4, type = 'card' }) {
  if (type === 'table') {
    return (
      <div className="card p-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-4 mb-3">
            {Array.from({ length: 6 }).map((__, j) => (
              <Bar key={j} width={j === 1 ? '120px' : '80px'} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
        <Bar width="60%" height="h-3.5" />
      </div>
      <div className="px-4 py-3 space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Bar key={i} width={`${70 + ((i * 7) % 30)}%`} />
        ))}
      </div>
      <div className="flex border-t border-slate-200">
        <Bar width="100%" height="h-10" className="!rounded-none flex-1" />
        <Bar
          width="100%"
          height="h-10"
          className="!rounded-none flex-1 border-l border-slate-200"
        />
      </div>
    </div>
  );
}

export default SkeletonCard;
