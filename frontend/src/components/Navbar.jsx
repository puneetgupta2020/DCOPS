import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Shield, Plus, Database, Activity, CheckCircle2, Moon, Sun, LogOut, Bell } from 'lucide-react';

export default function Navbar({ onOpenNewProject, dbMode = 'Ready', reviewCount = 0, onOpenReviews }) {
  const { currentUser, isAdmin, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="h-16 border-b border-gray-800 bg-[#0E1526]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left: Branding & Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Activity className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-lg text-white tracking-tight">DC-Ops</h1>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/80 font-semibold uppercase">
                NOC Live
              </span>
            </div>
            <p className="text-xs text-slate-400">Data Center Operations & Project Engine</p>
          </div>
        </div>

        {/* Database indicator */}
        <div className="hidden lg:flex items-center gap-2 ml-4 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-800 text-xs">
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400">Database:</span>
          <span className="font-mono text-cyan-300 font-medium">MSSQL 172.19.2.232 / DC-Storage</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
        </div>
      </div>

      {/* Right: Actions & User Switcher */}
      <div className="flex items-center gap-3">
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenReviews}
            aria-label={`Projects awaiting approval: ${reviewCount}`}
            title="Projects awaiting approval"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500"
          >
            <Bell className="h-4 w-4" />
            <span aria-live="polite">{reviewCount}</span>
          </button>
        )}
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 px-3 rounded-xl border border-slate-800 bg-slate-900/80 text-cyan-400 transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
          <span className="text-xs font-semibold text-cyan-400 hidden sm:inline">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
        </button>

        {/* New Project Button (Prominent for DC Admin) */}
        {isAdmin && (
          <button
            onClick={onOpenNewProject}
            className="flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/25 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New Project</span>
          </button>
        )}

        <div className="flex items-center gap-3 pl-3 border-l border-gray-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold text-white flex items-center justify-end gap-1.5">
              {currentUser?.fullName || 'User'}
              {isAdmin && (
                <span className="bg-amber-950 text-amber-300 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border border-amber-800">
                  ADMIN
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
              {currentUser?.title || 'Data Center Engineer'}
            </p>
          </div>

          {/* Avatar */}
          <div className="w-9 h-9 rounded-full bg-slate-800 border border-cyan-500/40 flex items-center justify-center font-bold text-xs text-cyan-300">
            {currentUser?.avatar || 'DC'}
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-9 h-9 rounded-lg border border-slate-800 bg-slate-900/80 text-slate-400 hover:text-red-300 hover:border-red-900/70 flex items-center justify-center transition"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
