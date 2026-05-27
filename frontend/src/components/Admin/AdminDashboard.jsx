import { useState } from 'react';
import AdminLogin from './AdminLogin';
import WardenManager from './WardenManager';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/Toast';

function AdminDashboard() {
  const { admin, logoutAdmin } = useAuth();
  const toast = useToast();
  const [tab] = useState('wardens');

  if (!admin) return <AdminLogin />;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h2 className="text-xl sm:text-2xl font-bold text-brand">Admin Console</h2>
          <p className="text-xs text-slate-500">
            Signed in as <span className="font-mono">{admin.username}</span> · Manage wardens and system access
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutAdmin();
            toast('Signed out of admin console', 'info');
          }}
          className="btn border border-slate-300 bg-white text-slate-700 text-sm py-2 hover:bg-slate-50"
        >
          Logout
        </button>
      </div>

      <div className="flex w-full sm:inline-flex sm:w-auto rounded-xl border border-slate-200 bg-white p-1 mb-5">
        <button
          type="button"
          className="flex-1 sm:flex-initial rounded-lg px-5 py-2 text-sm font-semibold bg-brand text-white"
        >
          Wardens
        </button>
      </div>

      {tab === 'wardens' && <WardenManager />}
    </div>
  );
}

export default AdminDashboard;
