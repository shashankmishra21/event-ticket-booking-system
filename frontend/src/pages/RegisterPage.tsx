import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Armchair, User as UserIcon, Mail, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import type { User } from '../types';

export const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      // 1. Register user account
      await axiosClient.post('/auth/register', { name, email, password });

      // 2. Automatically sign in and redirect to Events dashboard
      const loginRes = await axiosClient.post<{ token: string; user: User }>(
        '/auth/login',
        { email, password }
      );
      login(loginRes.data.token, loginRes.data.user);
      navigate('/events');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Registration failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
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
            New Membership
          </span>
          <h1 className="font-display font-extrabold text-3xl tracking-tight text-white">
            JOIN FRONT<span className="text-[#DC2626]">ROW</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Create your account for instant access to premier events.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-[#DC2626]/15 border border-[#DC2626]/40 text-xs text-rose-200 font-medium">
            {error}
          </div>
        )}

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626] transition-all"
              />
            </div>
          </div>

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
                placeholder="alex@domain.com"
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
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#09090B]/90 border border-white/10 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-[#DC2626] focus:ring-1 focus:ring-[#DC2626] transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-zinc-400 pt-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
            <span>Instant digital ticket confirmation &amp; flexible cancellation.</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#DC2626] hover:bg-red-500 disabled:opacity-50 text-white font-display font-bold text-sm tracking-wide shadow-[0_0_24px_rgba(220,38,38,0.45)] transition-all cursor-pointer mt-2"
          >
            <span>{loading ? 'Creating Pass...' : 'Create FrontRow Account'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        {/* Footer Switch */}
        <p className="mt-6 text-center text-xs text-zinc-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-white font-semibold hover:text-[#DC2626] transition-colors"
          >
            Sign in
          </Link>

        </p>
      </div>
    </div>
  );

};