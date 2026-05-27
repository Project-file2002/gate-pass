import { useState } from 'react';
import clsx from 'clsx';
import { useToast } from '../common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import {
  usePendingPasses,
  useArchivedPasses,
  useApprovePass,
  useRejectPass,
} from '../../queries/passes';
import { useStudents } from '../../queries/students';
import PendingQueue from './PendingQueue';
import ArchivedRecords from './ArchivedRecords';
import StudentManager from './StudentManager';
import WardenLogin from './WardenLogin';

function WardenDashboard() {
  const { warden, logoutWarden } = useAuth();
  const [tab, setTab] = useState('pending');
  const [searchStudentId, setSearchStudentId] = useState('');
  const toast = useToast();

  const pendingQuery = usePendingPasses({ enabled: Boolean(warden) });
  const archivedQuery = useArchivedPasses(searchStudentId, {
    enabled: Boolean(warden) && tab === 'archived',
  });
  const studentsQuery = useStudents(undefined, { enabled: Boolean(warden) });

  const approveMutation = useApprovePass();
  const rejectMutation = useRejectPass();

  const actionLoading = approveMutation.isPending || rejectMutation.isPending;

  if (!warden) return <WardenLogin />;

  async function handleApprove(passId) {
    try {
      await approveMutation.mutateAsync(passId);
      toast('Pass approved successfully', 'success');
    } catch (err) {
      toast('Failed to approve: ' + err.message, 'error');
    }
  }

  async function handleReject(passId, reason) {
    try {
      await rejectMutation.mutateAsync({ passId, reason });
      toast('Pass rejected', 'info');
    } catch (err) {
      toast('Failed to reject: ' + err.message, 'error');
    }
  }

  function handleSearch(studentId) {
    setSearchStudentId(studentId || '');
  }

  function handleManualRefresh() {
    pendingQuery.refetch();
    studentsQuery.refetch();
    toast('Refreshed', 'info');
  }

  const pendingCount = pendingQuery.data?.length ?? 0;
  const archivedCount = archivedQuery.data?.length ?? 0;
  const studentCount = studentsQuery.data?.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-5">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-brand">Warden Control Console</h2>
          <p className="text-xs text-slate-500">
            <span className="font-mono">{warden.wardenId}</span> · {warden.name}
            {warden.hostelBlock ? ` · ${warden.hostelBlock}` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handleManualRefresh} className="btn-outline text-sm">
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              logoutWarden();
              toast('Signed out', 'info');
            }}
            className="btn border border-slate-300 bg-white text-slate-700 text-sm py-2 hover:bg-slate-50"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="flex w-full sm:inline-flex sm:w-auto rounded-xl border border-slate-200 bg-white p-1 mb-5 overflow-x-auto scrollbar-none">
        <TabButton
          active={tab === 'pending'}
          onClick={() => setTab('pending')}
          label="Pending Queue"
          count={pendingCount}
          countClass="bg-amber-400 text-brand"
        />
        <TabButton
          active={tab === 'archived'}
          onClick={() => setTab('archived')}
          label="Archived Records"
          count={archivedCount}
          countClass="bg-slate-500 text-white"
        />
        <TabButton
          active={tab === 'students'}
          onClick={() => setTab('students')}
          label="Manage Students"
          count={studentCount}
          countClass="bg-emerald-500 text-white"
        />
      </div>

      {tab === 'pending' && (
        <PendingQueue
          passes={pendingQuery.data}
          loading={pendingQuery.isLoading}
          onApprove={handleApprove}
          onReject={handleReject}
          actionLoading={actionLoading}
        />
      )}
      {tab === 'archived' && (
        <ArchivedRecords
          passes={archivedQuery.data}
          loading={archivedQuery.isLoading}
          onSearch={handleSearch}
        />
      )}
      {tab === 'students' && <StudentManager wardenId={warden.wardenId} />}
    </div>
  );
}

function TabButton({ active, onClick, label, count, countClass }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg px-3 sm:px-5 py-2 text-xs sm:text-sm font-semibold transition whitespace-nowrap',
        active ? 'bg-brand text-white' : 'text-slate-500 hover:text-slate-800'
      )}
    >
      {label}
      {count > 0 && (
        <span
          className={clsx(
            'inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
            active ? 'bg-white/20 text-white' : countClass
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export default WardenDashboard;
