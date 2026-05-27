import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import NotificationBell from '../common/NotificationBell';
import ConfirmDialog from '../common/ConfirmDialog';
import InstallPWAButton from '../common/InstallPWAButton';
import { useToast } from '../common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { useResetDatabase, useSeedMockData } from '../../queries/passes';

const PORTAL_META = {
  student: { label: 'Student', icon: '🎓' },
  warden: { label: 'Warden', icon: '👤' },
  guard: { label: 'Security', icon: '🛡️' },
  parent: { label: 'Parent', icon: '👨‍👩‍👧' },
  admin: { label: 'Admin', icon: '🛠️' },
};

function PortalLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { studentId } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const resetMutation = useResetDatabase();
  const seedMutation = useSeedMockData();

  const portalKey = location.pathname.split('/')[1] || 'student';
  const meta = PORTAL_META[portalKey] || PORTAL_META.student;

  const notifStudentId = portalKey === 'student' ? studentId : undefined;
  const isWarden = portalKey === 'warden';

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

  async function handleSeed() {
    try {
      const result = await seedMutation.mutateAsync(10);
      if (result.created > 0) {
        toast(`Seeded ${result.created} mock pass(es) for demo`, 'success');
      } else {
        toast('No new passes added — those student IDs already have active passes. Try resetting first.', 'warning');
      }
    } catch (err) {
      toast('Seed failed: ' + err.message, 'error');
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <nav
        className="sticky top-0 z-40 flex items-center justify-between bg-brand text-white px-3 sm:px-6 h-14 shadow-md safe-px"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 sm:gap-3 min-w-0 hover:opacity-90 transition"
          title="Back to portal selection"
        >
          <span className="text-lg sm:text-xl shrink-0">{meta.icon}</span>
          <span className="font-bold text-sm sm:text-base truncate">
            GatePass <span className="text-white/40 mx-1">/</span> {meta.label}
          </span>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <InstallPWAButton variant="nav" />

          {isWarden && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seedMutation.isPending}
              className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Add 10 mock pending requests for demo"
            >
              <span aria-hidden>✨</span>
              <span className="hidden sm:inline">
                {seedMutation.isPending ? 'Seeding…' : 'Seed Demo'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="hidden md:inline-flex rounded-md border border-white/20 bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-medium text-rose-100 hover:bg-rose-500/30"
            title="Reset all data for testing"
          >
            ↻ Reset
          </button>

          <NotificationBell portal={portalKey} studentId={notifStudentId} />

          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-md border border-white/25 bg-white/10 px-2.5 sm:px-3 py-1.5 text-xs font-medium hover:bg-white/20 flex items-center gap-1"
            title="Switch portal"
          >
            <span aria-hidden>←</span>
            <span className="hidden sm:inline">Switch Portal</span>
          </button>
        </div>
      </nav>

      <main className="animate-fade-in">
        <Outlet />
      </main>

      {confirmOpen && (
        <ConfirmDialog
          title="Reset Database?"
          message="This will permanently delete ALL outing passes and reset the identity counter. This action cannot be undone."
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

export default PortalLayout;
