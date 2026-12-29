import React from 'react';
import { AlertTriangle, AlertCircle, ArrowUp, ArrowDown } from 'lucide-react';

const priorityConfig = {
  CRITICAL: { label: 'Critical', bg: 'bg-rose-950/80 text-rose-300 border-rose-800', icon: AlertCircle },
  HIGH: { label: 'High', bg: 'bg-orange-950/70 text-orange-300 border-orange-800/60', icon: ArrowUp },
  MEDIUM: { label: 'Medium', bg: 'bg-blue-950/70 text-blue-300 border-blue-800/60', icon: AlertTriangle },
  LOW: { label: 'Low', bg: 'bg-slate-800 text-slate-300 border-slate-700', icon: ArrowDown },
};

export default function PriorityBadge({ priority }) {
  const config = priorityConfig[priority] || priorityConfig.MEDIUM;
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded border ${config.bg}`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
}
