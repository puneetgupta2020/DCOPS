import React, { useState } from 'react';
import { Activity, Eye, EyeOff, LockKeyhole, Server, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const [role, setRole] = useState('ADMIN');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password, role);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page min-h-screen bg-[#070B14] text-white flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <main className="login-panel w-full max-w-[1040px] min-h-[620px] rounded-[28px] border border-slate-800/80 bg-[#0B1120]/95 shadow-2xl shadow-black/50 grid lg:grid-cols-[1.08fr_.92fr] relative z-10 overflow-hidden">
        <section className="hidden lg:flex flex-col justify-between p-10 border-r border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">DC-Ops</h1>
              <p className="text-[11px] uppercase tracking-[0.22em] text-cyan-400 font-mono mt-0.5">NOC Live</p>
            </div>
          </div>

          <div className="max-w-md">
            <div className="w-12 h-12 rounded-xl border border-cyan-500/30 bg-cyan-500/10 flex items-center justify-center mb-6">
              <Server className="w-6 h-6 text-cyan-300" />
            </div>
            <p className="text-cyan-400 text-xs font-mono uppercase tracking-[0.2em] mb-3">Operations Command</p>
            <h2 className="text-4xl leading-tight font-bold tracking-tight">
              Secure control for every data center operation.
            </h2>
            <p className="text-slate-400 mt-5 leading-7">
              Manage work orders, infrastructure assets, maintenance windows, and engineering checklists from one NOC workspace.
            </p>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.8)]" /> Systems operational</span>
            <span className="font-mono text-slate-500">DC-NOC / 01</span>
          </div>
        </section>

        <section className="p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-lg bg-blue-600 text-white flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold">DC-Ops</h1>
              <p className="text-[10px] uppercase tracking-[0.18em] text-cyan-400 font-mono">NOC Live</p>
            </div>
          </div>

          <div className="mb-8">
            <p className="text-slate-500 text-xs font-mono uppercase tracking-[0.18em] mb-2">Authenticated access</p>
            <h2 className="text-3xl font-bold tracking-tight">Sign in to DC-Ops</h2>
            <p className="text-sm text-slate-400 mt-2">Select your account type and enter the credentials provided for your account.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-7">
            <button
              type="button"
              onClick={() => setRole('ADMIN')}
              className={`text-left rounded-xl border p-4 transition-all ${role === 'ADMIN' ? 'border-cyan-500/70 bg-cyan-500/10 shadow-[0_0_24px_rgba(6,182,212,.08)]' : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'}`}
            >
              <ShieldCheck className={`w-5 h-5 mb-3 ${role === 'ADMIN' ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span className="block text-sm font-semibold">Datacenter Admin</span>
              <span className="block text-[11px] text-slate-500 mt-1">Full operations access</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('STAFF')}
              className={`text-left rounded-xl border p-4 transition-all ${role === 'STAFF' ? 'border-cyan-500/70 bg-cyan-500/10 shadow-[0_0_24px_rgba(6,182,212,.08)]' : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'}`}
            >
              <UserRound className={`w-5 h-5 mb-3 ${role === 'STAFF' ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span className="block text-sm font-semibold">Datacenter Engineer</span>
              <span className="block text-[11px] text-slate-500 mt-1">Field execution access</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="username" className="block text-xs font-semibold text-slate-300 mb-2">Username</label>
              <div className="relative">
                <UserRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  placeholder="Enter your username"
                  className="w-full h-12 rounded-lg border border-slate-700 bg-slate-950/70 pl-10 pr-4 text-sm text-white outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold text-slate-300 mb-2">Password</label>
              <div className="relative">
                <LockKeyhole className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full h-12 rounded-lg border border-slate-700 bg-slate-950/70 pl-10 pr-11 text-sm text-white outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10"
                  required
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-900/70 bg-red-950/40 px-3.5 py-3 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || loading}
              className="w-full h-12 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-bold shadow-lg shadow-cyan-500/15 transition-all active:scale-[0.99]"
            >
              {submitting ? 'Verifying access...' : 'Sign in securely'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
