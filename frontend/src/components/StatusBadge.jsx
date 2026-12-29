import React from 'react';

const statusConfig = {
  PLANNING: { label: 'Planning', bg: 'bg-slate-800 text-slate-300 border-slate-700', dot: 'bg-slate-400' },
  PLANNED: { label: 'Planning', bg: 'bg-slate-800 text-slate-300 border-slate-700', dot: 'bg-slate-400' },
  APPROVED: { label: 'Approved', bg: 'bg-sky-950/70 text-sky-300 border-sky-800/60', dot: 'bg-sky-400' },
  INPROCESS: { label: 'InProcess', bg: 'bg-amber-950/70 text-amber-300 border-amber-800/60', dot: 'bg-amber-400 animate-pulse' },
  IN_PROGRESS: { label: 'InProcess', bg: 'bg-amber-950/70 text-amber-300 border-amber-800/60', dot: 'bg-amber-400 animate-pulse' },
  TESTING: { label: 'Testing & Verification', bg: 'bg-purple-950/70 text-purple-300 border-purple-800/60', dot: 'bg-purple-400' },
  COMPLETED: { label: 'Completed', bg: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60', dot: 'bg-emerald-400' },
  CANCELLED: { label: 'Cancelled', bg: 'bg-rose-950/70 text-rose-300 border-rose-800/60', dot: 'bg-rose-400' },
};

export default function StatusBadge({ status, size = 'sm', requiresReview = false }) {
  const config = requiresReview && status === 'COMPLETED'
    ? { label: 'Completed - review required', bg: 'bg-amber-950/70 text-amber-300 border-amber-800/60', dot: 'bg-amber-400' }
    : statusConfig[status] || { label: status, bg: 'bg-slate-800 text-slate-300 border-slate-700', dot: 'bg-slate-400' };
  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${config.bg} ${sizeClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`}></span>
      {config.label}
    </span>
  );
}
