import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Armchair, Lock, Mail, ArrowRight, ShieldAlert, User as UserIcon } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await axiosClient.post<{ token: string; user: User }>(
        '/auth/login',
        { email, password }
      );
      login(response.data.token, response.data.user);
      navigate(response.data.user.role === 'ADMIN' ? '/admin' : '/events');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Unable to sign in. Check your credentials.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail('admin@eventhub.com');
    setPassword('Admin@123');
    setError(null);
  };

  const fillDemoUser = () => {
    setEmail('user@eventhub.com');
    setPassword('User@123');
    setError(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-10 px-4">
      <div className="w-full max-w-md luxury-card-glow rounded-2xl p-8 sm:p-10 relative overflow-hidden">
        {/* Top Crimson Accent Line */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#DC2626] to-transparent" />

        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#DC2626] flex items-center justify-center shadow-[0_0_28px_rgba(220,38,38,0.55)] mb-4">
            <Armchair className="w-6 h-6 text-white" />
          </div>
          <span className="font-mono text-[11px] tracking-[0.28em] text-[#DC2626] uppercase mb-1.5">
            Member Access
          </span>
          <h1 className="font-display font-extrabold text-3xl tracking-tight text-white">
            FRONT<span className="text-[#DC2626]">ROW</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Sign in to reserve exclusive seats &amp; manage live passes.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/40 text-xs text-rose-200 font-medium">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626] transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#DC2626] hover:bg-red-500 disabled:opacity-50 text-white font-display font-bold text-sm tracking-wide shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all cursor-pointer"
          >
            <span>{loading ? 'Authenticating...' : 'Enter FrontRow'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Quick-Fill Seeded Demo Credentials */}
        <div className="mt-7 pt-6 border-t border-white/10">
          <p className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase text-center mb-3">
            Instant Demo Credentials
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={fillDemoUser}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-zinc-300 transition-all cursor-pointer"
            >
              <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
              <span>Demo User</span>
            </button>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#DC2626]/10 hover:bg-[#DC2626]/20 border border-[#DC2626]/30 text-xs font-medium text-rose-200 transition-all cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#DC2626]" />
              <span>Demo Admin</span>
            </button>
          </div>
        </div>

        {/* Footer Switch */}
        <p className="mt-6 text-center text-xs text-zinc-400">
          Don&apos;t have a pass yet?{' '}
          <Link
            to="/register"
            className="text-white font-semibold hover:text-[#DC2626] transition-colors"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};