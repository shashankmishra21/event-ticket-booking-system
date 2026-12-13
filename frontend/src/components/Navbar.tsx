import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Flame, Calendar, Ticket, ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!isAuthenticated) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItemClass = (path: string) =>
    `flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
      location.pathname === path
        ? 'bg-[#DC2626] text-white shadow-[0_0_20px_rgba(220,38,38,0.45)]'
        : 'text-zinc-400 hover:text-white hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#09090B]/85 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/events" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-[#DC2626] flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.5)]">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <div className="leading-none">
              <span className="font-display font-extrabold text-lg tracking-tight text-white">
                EVENT<span className="text-[#DC2626]">HUB</span>
              </span>
              <span className="block font-mono text-[9px] tracking-[0.22em] text-zinc-500 uppercase">
                Obsidian Pass
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1.5">
            <Link to="/events" className={navItemClass('/events')}>
              <Calendar className="w-4 h-4" />
              <span>Events</span>
            </Link>
            <Link to="/bookings" className={navItemClass('/bookings')}>
              <Ticket className="w-4 h-4" />
              <span>My Bookings</span>
            </Link>
            {isAdmin && (
              <Link to="/admin" className={navItemClass('/admin')}>
                <ShieldAlert className="w-4 h-4" />
                <span>Admin Studio</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/10">
            <span className="text-xs font-medium text-zinc-200">
              {user?.name}
            </span>
            <span
              className={`font-mono text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider ${
                isAdmin
                  ? 'bg-[#DC2626]/20 text-[#DC2626] border border-[#DC2626]/40'
                  : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {user?.role}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#DC2626]" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <div className="flex md:hidden items-center justify-around border-t border-white/5 py-2 px-2 bg-[#09090B]">
        <Link to="/events" className={navItemClass('/events')}>
          <Calendar className="w-4 h-4" />
          <span>Events</span>
        </Link>
        <Link to="/bookings" className={navItemClass('/bookings')}>
          <Ticket className="w-4 h-4" />
          <span>Bookings</span>
        </Link>
        {isAdmin && (
          <Link to="/admin" className={navItemClass('/admin')}>
            <ShieldAlert className="w-4 h-4" />
            <span>Studio</span>
          </Link>
        )}
      </div>
    </header>
  );
};