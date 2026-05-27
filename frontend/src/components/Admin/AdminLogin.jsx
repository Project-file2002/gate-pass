import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../common/Toast';
import { useAdminLogin } from '../../queries/wardens';

function AdminLogin() {
  const { loginAdmin } = useAuth();
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const loginMutation = useAdminLogin();

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const res = await loginMutation.mutateAsync({ username: username.trim(), password });
      loginAdmin(res);
      toast('Welcome, admin', 'success');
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
        <div className="text-5xl mb-3">🛠️</div>
        <h1 className="text-2xl font-bold text-brand">Admin Console</h1>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Sign in to manage wardens
        </p>

        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          autoFocus
          required
          autoComplete="username"
          className="input text-center"
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          type="password"
          required
          autoComplete="current-password"
          className="input text-center mt-2"
        />

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="btn-primary w-full mt-4 py-3"
        >
          {loginMutation.isPending ? 'Signing in…' : 'Sign In'}
        </button>

        <p className="mt-4 text-[11px] text-slate-400">
          Default: <span className="font-mono">admin</span> / <span className="font-mono">admin123</span>
        </p>
      </form>
    </div>
  );
}

export default AdminLogin;
