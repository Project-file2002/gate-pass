import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/Toast';
import { useWardenLogin } from '../../queries/wardens';

function WardenLogin() {
  const { loginWarden } = useAuth();
  const toast = useToast();
  const [wardenId, setWardenId] = useState('');
  const loginMutation = useWardenLogin();

  async function handleSubmit(e) {
    e.preventDefault();
    const id = wardenId.trim();
    if (!id) return;
    try {
      const res = await loginMutation.mutateAsync(id);
      loginWarden(res.warden);
      toast(`Welcome, ${res.warden.name}`, 'success');
    } catch (err) {
      toast(err.message || 'Login failed', 'error');
    }
  }

  return (
    <div className="min-h-[calc(100vh-56px)] flex items-center justify-center bg-brand-gradient px-4">
      <form
        onSubmit={handleSubmit}
        className="card-padded w-full max-w-sm text-center animate-fade-in"
      >
        <div className="text-5xl mb-3">👤</div>
        <h1 className="text-2xl font-bold text-brand">Warden Sign-In</h1>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Use the Warden ID issued by the admin
        </p>

        <input
          value={wardenId}
          onChange={(e) => setWardenId(e.target.value.toUpperCase())}
          placeholder="e.g. WRD001"
          autoFocus
          required
          className="input text-center font-mono tracking-widest"
        />

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="btn-primary w-full mt-4 py-3"
        >
          {loginMutation.isPending ? 'Signing in…' : 'Continue'}
        </button>

        <p className="mt-4 text-[11px] text-slate-400">
          Don&apos;t have an ID? Ask the admin to register you.
        </p>
      </form>
    </div>
  );
}

export default WardenLogin;
