import React from 'react';
import {
  LayoutDashboard,
  FolderGit2,
  Server,
  Users,
  Clock,
  ShieldAlert,
  ChevronRight,
  Settings,
  PieChart
} from 'lucide-react';

const navigation = [
  { id: 'dashboard', name: 'NOC Dashboard', icon: LayoutDashboard },
  { id: 'projects', name: 'DC Projects', icon: FolderGit2 },
  { id: 'assets', name: 'DC Racks & Assets', icon: Server },
  { id: 'staff', name: 'DC Staff & Engineers', icon: Users },
  { id: 'maintenance', name: 'Schedule Maintenance', icon: Clock },
  { id: 'reports', name: 'Reports', icon: PieChart },
  { id: 'settings', name: 'Settings & Config', icon: Settings },
];

export default function Sidebar({ currentTab, setTab, stats, isAdmin }) {
  return (
    <aside className="w-64 border-r border-slate-200 dark:border-gray-800 bg-slate-100/60 dark:bg-[#0A0E17] flex flex-col flex-shrink-0 min-h-[calc(100vh-4rem)]">
      {/* Navigation List */}
      <div className="p-4 space-y-1">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Operations Core
        </div>
        {navigation.filter(item => item.id !== 'settings' || isAdmin).map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-blue-600/10 dark:bg-blue-600/15 text-blue-600 dark:text-cyan-400 border border-blue-500/30 font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-blue-600 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'}`} />
                <span>{item.name}</span>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-mono ${isActive
                ? item.id === 'projects'
                  ? 'bg-blue-800 text-white'
                  : item.id === 'maintenance'
                    ? 'bg-amber-950 text-amber-300 border border-amber-800/80'
                    : 'bg-slate-800 text-slate-300'
                : 'bg-transparent text-transparent'
              }`}
              >
                {item.id === 'projects' && stats?.totalProjects > 0
                  ? stats.totalProjects
                  : item.id === 'maintenance' && stats?.upcomingWindows?.length > 0
                    ? stats.upcomingWindows.length
                    : ''}
              </span>
            </button>
          );
        })}
      </div>

      {/* DC Quick Summary Widget */}
      <div className="mt-auto p-4 border-t border-slate-200 dark:border-gray-800/80">
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              DC Health State
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono font-bold">OPTIMAL</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-slate-500">Active Work</div>
              <div className="font-bold text-slate-900 dark:text-white text-sm font-mono">{stats?.inProgressProjects ?? 0}</div>
            </div>
            <div>
              <div className="text-slate-500">Assets Live</div>
              <div className="font-bold text-slate-900 dark:text-white text-sm font-mono">{stats?.totalAssets ?? 0}</div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
