import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import ConfirmDialog from '../common/ConfirmDialog';
import InstallPWAButton from '../common/InstallPWAButton';
import { useToast } from '../common/Toast';
import { useResetDatabase } from '../../queries/passes';

const PORTALS = [
  { key: 'student', label: 'Student', icon: '🎓', filled: true },
  { key: 'warden', label: 'Warden', icon: '👤', filled: false },
  { key: 'guard', label: 'Security', icon: '🛡️', filled: true },
  { key: 'parent', label: 'Parent', icon: '👨‍👩‍👧', filled: false },
  { key: 'admin', label: 'Admin', icon: '🛠️', filled: false },
];

function PortalSelect() {
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const resetMutation = useResetDatabase();

  async function handleReset() {
    try {
      const result = await resetMutation.mutateAsync();
      toast(`Reset done: ${result.deletedCount} pass(es) removed`, 'success');
    } catch (err) {
      toast('Reset failed: ' + err.message, 'error');
    } finally {
      setConfirmOpen(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-gradient px-4 py-8 safe-px">
      <div className="card p-6 sm:p-10 w-full max-w-sm text-center shadow-card-lg animate-fade-in">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-brand tracking-tight">GatePass</h1>
        <p className="text-xs text-slate-500 mt-1">Digital Hostel Outing Approval System</p>
        <div className="my-5 sm:my-6 h-px bg-slate-200" />

        <div className="flex flex-col gap-2.5">
          {PORTALS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => navigate(`/${p.key}`)}
              className={clsx(
                p.filled ? 'btn-primary' : 'btn-outline',
                'w-full justify-center py-3.5 text-base no-tap-highlight'
              )}
            >
              <span className="text-xl">{p.icon}</span>
              {p.label} Portal
            </button>
          ))}
        </div>

        <div className="mt-5">
          <InstallPWAButton variant="card" />
        </div>

        <p className="mt-5 text-[11px] text-slate-400">v2.0 · College Project</p>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="mt-3 rounded-md border border-slate-200 bg-transparent px-3 py-1.5 text-[11px] text-slate-400 hover:text-rose-600 hover:border-rose-300"
        >
          ↻ Reset Database (testing)
        </button>
      </div>

      {confirmOpen && (
        <ConfirmDialog
          title="Reset Database?"
          message="This will permanently delete ALL outing passes and reset the identity counter. This action cannot be undone. Use only for testing/demo purposes."
          confirmLabel="Yes, Reset Everything"
          confirmStyle="danger"
          onConfirm={handleReset}
          onCancel={() => setConfirmOpen(false)}
          busy={resetMutation.isPending}
        />
      )}
    </div>
  );
}

export default PortalSelect;
