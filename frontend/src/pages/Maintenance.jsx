import React from 'react';
import { Clock, Calendar, AlertTriangle, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import PriorityBadge from '../components/PriorityBadge';
import StatusBadge from '../components/StatusBadge';
import ProjectTypeBadge from '../components/ProjectTypeBadge';

export default function Maintenance({ projects = [], onSelectProject, onOpenNewProject, isAdmin }) {
  const windowProjects = projects
    .filter(p => p.category === 'MAINTENANCE' && p.maintenanceWindowStart)
    .sort((a, b) => new Date(a.maintenanceWindowStart) - new Date(b.maintenanceWindowStart));

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Schedule Maintenance</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Scheduled off-peak execution slots, expected downtime budgets, and rollback contingencies
          </p>
        </div>
        {isAdmin && <button
          onClick={() => onOpenNewProject('MAINTENANCE', 'MAINTENANCE_SERVER')}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 transition active:scale-95 self-start md:self-auto"
        >
          <span>Schedule Change Request (RFC)</span>
        </button>}
      </div>

      {/* Windows Timeline */}
      <div className="space-y-4">
        {windowProjects.length > 0 ? (
          windowProjects.map((proj) => {
            const start = new Date(proj.maintenanceWindowStart);
            const end = proj.maintenanceWindowEnd ? new Date(proj.maintenanceWindowEnd) : null;
            const isCompleted = proj.status === 'COMPLETED';

            return (
              <div
                key={proj.id}
                className={`p-5 rounded-2xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isCompleted
                    ? 'bg-slate-950/40 border-slate-800/80 opacity-70'
                    : 'bg-[#111827] border-gray-800 hover:border-gray-700'
                }`}
              >
                {/* Left: Window Date / Time Box */}
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-center flex-shrink-0 min-w-[90px]">
                    <div className="text-[10px] font-mono font-bold text-cyan-400 uppercase">
                      {start.toLocaleDateString(undefined, { month: 'short' })}
                    </div>
                    <div className="text-2xl font-black text-white font-mono leading-tight">
                      {start.getDate()}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {start.toLocaleDateString(undefined, { weekday: 'short' })}
                    </div>
                  </div>

                  {/* Project Details */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-cyan-400">{proj.projectCode}</span>
                      <ProjectTypeBadge type={proj.projectType} showShort />
                      <PriorityBadge priority={proj.priority} />
                      <StatusBadge status={proj.status} requiresReview={proj.requiresReview} />
                    </div>

                    <h3
                      onClick={() => onSelectProject(proj.id)}
                      className="text-sm font-bold text-white hover:text-cyan-400 transition cursor-pointer"
                    >
                      {proj.title}
                    </h3>

                    <div className="flex items-center gap-4 text-xs font-mono text-slate-400 flex-wrap">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-cyan-400" />
                        {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {end && ` - ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                      </span>

                      {proj.expectedDowntimeMinutes > 0 ? (
                        <span className="text-amber-400 font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Expected Outage: {proj.expectedDowntimeMinutes} mins
                        </span>
                      ) : (
                        <span className="text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Zero Outage Expected
                        </span>
                      )}

                      {proj.rollbackPlan && (
                        <span className="text-emerald-400/90 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Rollback Plan Approved
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Assigned Engineers & Open Dossier Button */}
                <div className="flex items-center gap-4 justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-gray-800">
                  <div className="flex -space-x-1.5 overflow-hidden">
                    {(proj.assignedStaff || []).map((s) => (
                      <div
                        key={s.id}
                        title={s.fullName}
                        className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-200"
                      >
                        {s.avatar || s.fullName[0]}
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => onSelectProject(proj.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
                  >
                     <span>View Checklist</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-12 text-center rounded-2xl bg-[#111827] border border-gray-800 text-slate-500 text-xs">
            No scheduled maintenance windows currently recorded.
          </div>
        )}
      </div>
    </div>
  );
}
