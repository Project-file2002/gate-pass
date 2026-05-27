import { useState } from 'react';
import clsx from 'clsx';
import { useToast } from '../common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import { useActivePass, useStudentPasses } from '../../queries/passes';
import { api } from '../../services/api';
import StatusBadge from '../common/StatusBadge';
import OutingRequestForm from './OutingRequestForm';
import PassHistory from './PassHistory';

function StudentDashboard() {
  const { studentId, loginStudent, logoutStudent } = useAuth();
  const [draftId, setDraftId] = useState('');
  const [checking, setChecking] = useState(false);
  const toast = useToast();

  const activeQuery = useActivePass(studentId);
  const passesQuery = useStudentPasses(studentId);

  async function handleLogin(e) {
    e.preventDefault();
    const id = draftId.trim();
    if (!id) return;
    setChecking(true);
    try {
      const res = await api.studentExists(id);
      if (!res.exists) {
        toast(
          'Student ID not found. Ask your warden to enroll you via the roster upload.',
          'error'
        );
        return;
      }
      if (!res.active) {
        toast('Your student account has been blocked by the warden.', 'error');
        return;
      }
      loginStudent(id);
      toast(`Welcome, ${res.student?.name || id}!`, 'success');
    } catch (err) {
      toast(err.message || 'Login failed', 'error');
    } finally {
      setChecking(false);
    }
  }

  if (!studentId) {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center bg-brand-gradient px-4">
        <form
          onSubmit={handleLogin}
          className="card-padded w-full max-w-sm text-center animate-fade-in"
        >
          <div className="text-5xl mb-3">📋</div>
          <h1 className="text-3xl font-bold text-brand">GatePass</h1>
          <p className="text-sm text-slate-500 mt-1 mb-6">Digital Hostel Outing System</p>
          <input
            value={draftId}
            onChange={(e) => setDraftId(e.target.value)}
            placeholder="Enter your Student ID"
            autoFocus
            required
            className="input text-center font-mono tracking-widest"
          />
          <button type="submit" disabled={checking} className="btn-primary w-full mt-3 py-3">
            {checking ? 'Checking…' : 'Continue'}
          </button>
          <p className="mt-4 text-[11px] text-slate-400">
            Only students enrolled by the warden can sign in.
          </p>
        </form>
      </div>
    );
  }

  const activePass = activeQuery.data?.active ? activeQuery.data.pass : null;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-brand">Student Dashboard</h2>
          <p className="text-xs text-slate-500 font-mono truncate">
            {studentId} · {activeQuery.data?.pass?.roomNumber || '—'}
          </p>
        </div>
        <div
          className={clsx(
            'card flex items-center gap-3 px-3 sm:px-4 py-2 w-full sm:w-auto sm:min-w-[180px] border-l-4',
            !activePass && '!border-l-emerald-500',
            activePass && !activePass.checkedOutAt && '!border-l-amber-500',
            activePass && activePass.checkedOutAt && '!border-l-rose-500'
          )}
        >
          <span
            className={clsx(
              'h-2.5 w-2.5 rounded-full',
              !activePass && 'bg-emerald-500',
              activePass && !activePass.checkedOutAt && 'bg-amber-500',
              activePass && activePass.checkedOutAt && 'bg-rose-500 animate-soft-pulse'
            )}
          />
          {!activePass && (
            <div className="text-sm font-semibold text-emerald-600">Inside Campus</div>
          )}
          {activePass && !activePass.checkedOutAt && (
            <div>
              <div className="text-sm font-semibold text-amber-600">Awaiting Check-Out</div>
              <div className="text-[11px] text-slate-500">Pass #{activePass.passId}</div>
            </div>
          )}
          {activePass && activePass.checkedOutAt && (
            <div>
              <div className="text-sm font-semibold text-rose-600">On Active Outing</div>
              <div className="text-[11px] text-slate-500">Pass #{activePass.passId}</div>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 sm:gap-6">
        <div>
          {activePass ? (
            <div className="rounded-2xl overflow-hidden border-2 border-emerald-200 bg-emerald-50 animate-fade-in">
              <div className="flex items-center justify-between bg-emerald-200/60 px-4 py-3">
                <StatusBadge status={activePass.status} />
                <span className="text-xs font-mono font-semibold text-emerald-900">
                  Pass #{activePass.passId}
                </span>
              </div>
              <div className="px-4 py-3 text-sm text-emerald-900 space-y-1.5">
                <div><strong>Destination:</strong> {activePass.destination}</div>
                <div><strong>Purpose:</strong> {activePass.purposeCategory}</div>
                <div><strong>Depart:</strong> {new Date(activePass.outboundAt).toLocaleString('en-IN')}</div>
                <div><strong>Return by:</strong> {new Date(activePass.inboundAt).toLocaleString('en-IN')}</div>
                {activePass.checkedOutAt && (
                  <div className="pt-1.5 mt-1.5 border-t border-emerald-200">
                    <strong>Checked out at:</strong>{' '}
                    {new Date(activePass.checkedOutAt).toLocaleString('en-IN')}
                  </div>
                )}
              </div>
              <div className="px-4 py-2 bg-amber-100 text-xs text-amber-900 border-t border-emerald-200">
                {activePass.checkedOutAt
                  ? 'You are currently checked out. Submit a new request only after you check back in at the gate.'
                  : 'You cannot submit a new request while you have an active pass.'}
              </div>
            </div>
          ) : (
            <OutingRequestForm studentId={studentId} />
          )}
        </div>

        <div>
          <PassHistory passes={passesQuery.data} loading={passesQuery.isLoading} />
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          logoutStudent();
          toast('Logged out', 'info');
        }}
        className="mt-6 btn border border-slate-400 text-slate-600 bg-transparent hover:bg-slate-200"
      >
        ← Logout
      </button>
    </div>
  );
}

export default StudentDashboard;
