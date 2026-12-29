import React, { useEffect, useState } from 'react';
import {
  FolderGit2,
  Server,
  Cpu,
  Network,
  Rocket,
  KeyRound,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Activity,
  Layers,
  Wifi,
  Cable,
  Wrench
} from 'lucide-react';
import { getCategories } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ProjectTypeBadge, {
  projectCategories,
  projectServices,
  projectTypeDetails,
  getCategoryForType
} from '../components/ProjectTypeBadge';

const categoryColorStyles = {
  purple: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
  blue: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
  emerald: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
  cyan: 'text-cyan-400 bg-cyan-950/40 border-cyan-800/50',
  amber: 'text-amber-400 bg-amber-950/40 border-amber-800/50',
  rose: 'text-rose-400 bg-rose-950/40 border-rose-800/50',
  slate: 'text-slate-400 bg-slate-800/60 border-slate-700',
  indigo: 'text-indigo-400 bg-indigo-950/40 border-indigo-800/50',
  fuchsia: 'text-fuchsia-400 bg-fuchsia-950/40 border-fuchsia-800/50'
};

const categoryIcons = { Rocket, Cpu, Wrench, Server, Network, Wifi, Cable, Layers };

export default function Dashboard({ stats, projects = [], onSelectProject, onFilterType, onOpenNewProject, isAdmin, projectRefreshError }) {
  const [categories, setCategories] = useState(null);
  const [categoryLoadError, setCategoryLoadError] = useState('');

  useEffect(() => {
    let active = true;
    getCategories()
      .then((response) => {
        if (!active) return;
        if (!response.data?.success) {
          setCategoryLoadError('Unable to load saved categories. Showing standard project streams.');
          return;
        }
        setCategories(response.data.data || []);
        setCategoryLoadError('');
      })
      .catch((error) => {
        console.error('Failed to load dashboard categories:', error);
        if (active) setCategoryLoadError('Unable to load saved categories. Showing standard project streams.');
      });

    return () => {
      active = false;
    };
  }, []);

  const typeCounts = stats?.projectsByType || {};
  const serviceCounts = stats?.projectsByService || {
    SERVER: (typeCounts.SERVER_UPGRADE || 0) + (typeCounts.IMPLEMENTATION_SERVER || 0) + (typeCounts.MAINTENANCE_SERVER || 0),
    APPLICATION: (typeCounts.APPLICATION_IMPLEMENTATION || 0) + (typeCounts.LICENSE_UPDATE || 0) + (typeCounts.UPGRADE_APPLICATION || 0),
    NETWORK: (typeCounts.NETWORK_UPGRADE || 0) + (typeCounts.IMPLEMENTATION_NETWORK || 0) + (typeCounts.MAINTENANCE_NETWORK || 0),
    SWITCH: (typeCounts.FIRMWARE_UPGRADE || 0) + (typeCounts.SWITCH_UPGRADE || 0) + (typeCounts.IMPLEMENTATION_SWITCH || 0),
    WIRELESS: (typeCounts.IMPLEMENTATION_WIRELESS || 0) + (typeCounts.UPGRADE_WIRELESS || 0) + (typeCounts.MAINTENANCE_WIRELESS || 0),
    CABLE_WORK: (typeCounts.IMPLEMENTATION_CABLE_WORK || 0) + (typeCounts.UPGRADE_CABLE_WORK || 0) + (typeCounts.MAINTENANCE_CABLE_WORK || 0)
  };
  const streamCategories = categories === null
    ? Object.entries(projectCategories).map(([key, category]) => ({
      categoryKey: key,
      name: category.label,
      description: category.desc,
      badge: category.badge,
      color: key === 'IMPLEMENTATION' ? 'purple' : key === 'UPGRADATION' ? 'blue' : 'emerald',
      icon: key === 'IMPLEMENTATION' ? 'Rocket' : key === 'UPGRADATION' ? 'Cpu' : 'Wrench'
    }))
    : categories;
  const readyProjects = isAdmin ? projects.filter(project => project.readyForApproval) : [];

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 border border-blue-900/40 p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-xs font-mono font-semibold text-cyan-400 uppercase tracking-wider">
                NOC Command Center Active
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              Data Center Operations & Project Pipeline
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Track multi-engineer work orders across Implementation projects, Upgradations, and Scheduled Maintenance Services
              spanning Servers, Applications, Networks, Switches, Wireless, and Structured Cabling.
            </p>
          </div>
          {isAdmin && <button
            onClick={onOpenNewProject}
            className="flex-shrink-0 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg shadow-cyan-500/20 transition active:scale-95"
          >
            + Create New DC Project
          </button>}
        </div>
      </div>

      {isAdmin && (
        <section aria-label="Projects awaiting approval" className="rounded-xl border border-blue-800 bg-slate-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">Projects awaiting approval</h3>
              <p className="mt-1 text-xs text-slate-400">Assigned users have completed their checklists and uploaded proof. Review before approving.</p>
            </div>
            <span role="status" className="text-xs font-semibold text-cyan-400">
              {readyProjects.length} ready for review
            </span>
          </div>
          {projectRefreshError && <p role="alert" className="text-xs text-amber-400">{projectRefreshError}</p>}
          {readyProjects.length ? (
            <div className="space-y-2">
              {readyProjects.map(project => (
                <div key={project.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-700 bg-slate-800 p-3">
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-cyan-400">{project.projectCode}</div>
                    <div className="break-words text-sm font-semibold text-white">{project.title}</div>
                  </div>
                  <button type="button" onClick={() => onSelectProject(project.id)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500">
                    Review project
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No projects are currently ready for approval.</p>
          )}
        </section>
      )}

      {categoryLoadError && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs">
          {categoryLoadError}
        </div>
      )}

      {/* Primary KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#111827] border border-gray-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Projects</div>
            <div className="text-2xl font-extrabold text-white font-mono mt-1">{stats?.totalProjects ?? 0}</div>
            <div className="text-xs text-slate-400 mt-1">
              <span className="text-emerald-400 font-semibold">{stats?.completedProjects ?? 0}</span> completed
              {projects.some(project => project.requiresReview) && (
                <span className="text-amber-400"> ({projects.filter(project => project.requiresReview).length} require review)</span>
              )}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <FolderGit2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#111827] border border-gray-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Operations</div>
            <div className="text-2xl font-extrabold text-amber-400 font-mono mt-1">{stats?.inProgressProjects ?? 0}</div>
            <div className="text-xs text-slate-400 mt-1">Under execution right now</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Activity className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#111827] border border-gray-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Critical Priority</div>
            <div className="text-2xl font-extrabold text-rose-400 font-mono mt-1">{stats?.criticalProjects ?? 0}</div>
            <div className="text-xs text-slate-400 mt-1">Requires lead sign-off</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#111827] border border-gray-800 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Live DC Assets</div>
            <div className="text-2xl font-extrabold text-cyan-400 font-mono mt-1">{stats?.totalAssets ?? 0}</div>
            <div className="text-xs text-slate-400 mt-1">Tagged across DC Racks</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Server className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Project Work Streams (Implementation, Upgradation, Scheduled Maintenance Services) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Primary Project Streams
          </h3>
          <span className="text-xs text-slate-500">Click a category to filter work orders</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {streamCategories.map((category) => {
            const key = category.categoryKey || String(category.id);
            const filterKey = key;
            const typeKey = String(category.category || key).toUpperCase();
            const knownCategory = projectCategories[typeKey];
            const Icon = categoryIcons[category.icon] || knownCategory?.icon || Layers;
            const count = projects.filter((project) => {
              const projectCategory = project.category || getCategoryForType(project.projectType);
              return project.categoryKey
                ? project.categoryKey === key
                : projectCategory === typeKey && key === typeKey;
            }).length;
            const color = categoryColorStyles[category.color] || knownCategory?.color || categoryColorStyles.cyan;
            const label = category.name || knownCategory?.label || key;
            const description = category.description || knownCategory?.desc || 'Data center work stream';
            const badge = category.badge || knownCategory?.badge || 'Operations Category';

            return (
              <button
                key={key}
                onClick={() => onFilterType(filterKey)}
                className="p-5 rounded-2xl bg-[#111827] border border-gray-800 hover:border-gray-700 hover:bg-slate-900/80 transition-all text-left group flex flex-col justify-between shadow-sm relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`p-2.5 rounded-xl ${color}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-2xl font-extrabold font-mono text-white group-hover:text-cyan-400 transition">
                      {count}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white group-hover:text-cyan-300 transition flex items-center justify-between">
                    <span>{label}</span>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition transform group-hover:translate-x-1" />
                  </div>
                  <div className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    {description}
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-800/80 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="uppercase tracking-wider font-semibold text-slate-400">{badge}</span>
                  <span className="text-cyan-400 font-medium">Browse Stream &rarr;</span>
                </div>
              </button>
            );
          })}
          {streamCategories.length === 0 && (
            <div className="md:col-span-3 p-8 rounded-2xl bg-[#111827] border border-gray-800 text-center text-xs text-slate-500">
              No project categories have been configured yet.
            </div>
          )}
        </div>
      </div>

      {/* Infrastructure Domain Breakdown */}
      <div className="p-4 rounded-xl bg-[#111827] border border-gray-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Work Orders by Infrastructure Domain
          </div>
          <span className="text-[11px] text-slate-500">Across all categories</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {Object.entries(projectServices).map(([key, service]) => {
            const Icon = service.icon;
            const count = serviceCounts[key] ?? 0;

            return (
              <div
                key={key}
                className="p-3 rounded-lg bg-slate-900/60 border border-slate-800/80 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-md bg-slate-800 text-cyan-400">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-semibold text-slate-300">{service.label}</span>
                </div>
                <span className="text-xs font-mono font-bold text-white bg-slate-800 px-1.5 py-0.5 rounded">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid: Upcoming Scheduled Maintenance Services & Recent Operational Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scheduled Maintenance Services */}
        <div className="p-5 rounded-2xl bg-[#111827] border border-gray-800 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Upcoming Scheduled Maintenance Services</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">Off-Peak Change Requests</span>
          </div>

          <div className="flex-1 space-y-3">
            {stats?.upcomingWindows && stats.upcomingWindows.length > 0 ? (
              stats.upcomingWindows.map((proj) => {
                const date = new Date(proj.maintenanceWindowStart);
                return (
                  <div
                    key={proj.id}
                    onClick={() => onSelectProject(proj.id)}
                    className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-700 hover:bg-slate-800/60 transition cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-center px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 min-w-[50px]">
                        <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase">
                          {date.toLocaleDateString(undefined, { month: 'short' })}
                        </div>
                        <div className="text-base font-extrabold text-white font-mono leading-none">
                          {date.getDate()}
                        </div>
                      </div>
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[11px] font-mono font-bold text-cyan-400">{proj.projectCode}</span>
                          <ProjectTypeBadge type={proj.projectType} showShort />
                        </div>
                        <div className="text-xs font-semibold text-white truncate group-hover:text-cyan-300 transition">
                          {proj.title}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 transition transform group-hover:translate-x-0.5 flex-shrink-0" />
                  </div>
                );
              })
            ) : (
              <div className="h-full flex items-center justify-center p-8 text-center text-xs text-slate-500">
                No scheduled maintenance windows pending
              </div>
            )}
          </div>
        </div>

        {/* Live Operational Activity Log */}
        <div className="p-5 rounded-2xl bg-[#111827] border border-gray-800 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Live Data Center Audit Trail</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">Real-Time NOC Events</span>
          </div>

          <div className="flex-1 space-y-3">
            {stats?.recentActivities && stats.recentActivities.length > 0 ? (
              stats.recentActivities.map((act) => (
                <div key={act.id} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 mt-1.5 flex-shrink-0"></span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-200 leading-snug">{act.details}</p>
                    <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                      {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} •{' '}
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center p-8 text-center text-xs text-slate-500">
                No recent activity recorded
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
