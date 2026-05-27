import { useState } from 'react';
import clsx from 'clsx';
import ConfirmDialog from '../common/ConfirmDialog';
import { useToast } from '../common/Toast';
import {
  useWardens,
  useCreateWarden,
  useDeleteWarden,
  useToggleWarden,
} from '../../queries/wardens';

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

function WardenManager() {
  const toast = useToast();
  const wardensQuery = useWardens();
  const createMutation = useCreateWarden();
  const deleteMutation = useDeleteWarden();
  const toggleMutation = useToggleWarden();

  const [form, setForm] = useState({ name: '', email: '', phone: '', hostelBlock: '' });
  const [created, setCreated] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast('Name is required', 'warning');
      return;
    }
    try {
      const newWarden = await createMutation.mutateAsync({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        hostelBlock: form.hostelBlock.trim(),
      });
      setCreated(newWarden);
      setForm({ name: '', email: '', phone: '', hostelBlock: '' });
      toast(`Warden ${newWarden.wardenId} created`, 'success');
    } catch (err) {
      toast(err.message || 'Failed to create warden', 'error');
    }
  }

  async function handleDelete(wardenId) {
    try {
      await deleteMutation.mutateAsync(wardenId);
      toast(`${wardenId} removed`, 'info');
    } catch (err) {
      toast(err.message || 'Delete failed', 'error');
    } finally {
      setDeleteTarget(null);
    }
  }

  async function handleToggle(wardenId) {
    try {
      const updated = await toggleMutation.mutateAsync(wardenId);
      toast(
        updated.isActive
          ? `${updated.wardenId} reactivated`
          : `${updated.wardenId} deactivated`,
        'info'
      );
    } catch (err) {
      toast(err.message || 'Toggle failed', 'error');
    }
  }

  function copyId(id) {
    navigator.clipboard?.writeText(id);
    toast(`Copied ${id} to clipboard`, 'success');
  }

  const wardens = wardensQuery.data || [];

  return (
    <div className="grid lg:grid-cols-5 gap-5">
      <div className="lg:col-span-2">
        <div className="card-padded">
          <h3 className="text-base font-bold text-brand mb-1">Assign New Warden</h3>
          <p className="text-xs text-slate-500 mb-4">
            Fill in the warden&apos;s details. The system will auto-generate a Warden ID
            they can use to sign in.
          </p>

          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="label">Full Name *</label>
              <input
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="e.g. Mr. Sharma"
                required
                className="input"
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="warden@college.edu"
                className="input"
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="+91 98765 43210"
                className="input"
              />
            </div>
            <div>
              <label className="label">Hostel / Block</label>
              <input
                value={form.hostelBlock}
                onChange={(e) => update('hostelBlock', e.target.value)}
                placeholder="Block A"
                className="input"
              />
            </div>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="btn-primary w-full py-3"
            >
              {createMutation.isPending ? 'Creating…' : 'Generate Warden ID'}
            </button>
          </form>

          {created && (
            <div className="mt-4 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4 animate-fade-in">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Warden Created
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-600">Login ID</div>
                  <div className="text-xl font-mono font-bold text-emerald-900 break-all">
                    {created.wardenId}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyId(created.wardenId)}
                  className="btn border border-emerald-400 bg-white text-emerald-700 text-xs py-1.5"
                >
                  Copy ID
                </button>
              </div>
              <p className="mt-2 text-xs text-emerald-800">
                Share this ID with <strong>{created.name}</strong>. They can sign in
                from the Warden portal using this ID.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-3">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-brand">
            Registered Wardens{' '}
            <span className="text-sm font-normal text-slate-500">({wardens.length})</span>
          </h3>
          <button
            type="button"
            onClick={() => wardensQuery.refetch()}
            className="btn-outline text-xs py-1.5"
          >
            Refresh
          </button>
        </div>

        {wardensQuery.isLoading ? (
          <div className="card-padded text-center text-sm text-slate-500">Loading…</div>
        ) : wardens.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <div className="text-4xl mb-3">👤</div>
            <p className="text-base font-semibold text-slate-600">No wardens yet</p>
            <p className="text-sm text-slate-400 mt-1">
              Use the form on the left to add your first warden.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {wardens.map((w) => (
              <div
                key={w.wardenId}
                className={clsx(
                  'card p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 border-l-4',
                  w.isActive ? '!border-l-emerald-500' : '!border-l-slate-300 opacity-70'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-slate-900 truncate">{w.name}</span>
                    <span
                      className={clsx(
                        'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                        w.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      )}
                    >
                      {w.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyId(w.wardenId)}
                    title="Copy ID"
                    className="mt-0.5 text-xs font-mono text-brand hover:underline"
                  >
                    {w.wardenId} ⧉
                  </button>
                  <div className="mt-1 grid grid-cols-1 sm:grid-cols-2 gap-x-3 text-xs text-slate-500">
                    {w.email && <span>📧 {w.email}</span>}
                    {w.phone && <span>📞 {w.phone}</span>}
                    {w.hostelBlock && <span>🏠 {w.hostelBlock}</span>}
                    <span>📅 Added {fmt(w.createdAt)}</span>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(w.wardenId)}
                    className="btn border border-slate-300 bg-white text-slate-700 text-xs py-1.5 hover:bg-slate-50"
                  >
                    {w.isActive ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(w)}
                    className="btn bg-rose-50 border border-rose-200 text-rose-700 text-xs py-1.5 hover:bg-rose-100"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {deleteTarget && (
        <ConfirmDialog
          title={`Remove ${deleteTarget.wardenId}?`}
          message={`This will permanently delete the warden ${deleteTarget.name} (${deleteTarget.wardenId}). They will no longer be able to sign in.`}
          confirmLabel="Yes, Remove"
          confirmStyle="danger"
          onConfirm={() => handleDelete(deleteTarget.wardenId)}
          onCancel={() => setDeleteTarget(null)}
          busy={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

export default WardenManager;
