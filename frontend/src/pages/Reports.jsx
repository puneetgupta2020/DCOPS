import React from 'react';
import { Download, FileBarChart2, FolderGit2, Server, Users } from 'lucide-react';

const normalizeStatus = (status) => {
  const value = String(status || '').toUpperCase();
  if (value === 'INPROCESS' || value === 'IN_PROGRESS') return 'In Progress';
  if (value === 'PLANNED' || value === 'PLANNING') return 'Planning';
  if (value === 'COMPLETED') return 'Completed';
  return value || 'Unknown';
};

const escapeCsvValue = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

const exportCsv = (projects, assets, staff) => {
  const headers = [
    'Record Type',
    'Name',
    'Code / Asset Tag',
    'Category / Asset Type',
    'Status',
    'Priority',
    'Assigned Staff',
    'Rack Location'
  ];
  const projectRows = projects.map((project) => [
    'Project',
    project.title,
    project.projectCode,
    project.projectType,
    normalizeStatus(project.status),
    project.priority,
    project.assignedStaffIds?.length || 0,
    ''
  ]);
  const assetRows = assets.map((asset) => [
    'Asset',
    asset.name,
    asset.assetTag,
    asset.assetType,
    asset.status,
    '',
    '',
    asset.rackLocation
  ]);
  const projectRowsByStaff = staff.map((member) => {
    const assignedProjects = projects.filter((project) =>
      project.assignedStaffIds?.some((id) => Number(id) === Number(member.id))
    ).length;
    return [
      'Staff',
      member.fullName,
      member.username,
      member.role,
      member.status || 'ACTIVE',
      '',
      assignedProjects,
      ''
    ];
  });
  const csv = [headers, ...projectRows, ...assetRows, ...projectRowsByStaff]
    .map((row) => row.map(escapeCsvValue).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'data-center-operations-report.csv';
  link.click();
  URL.revokeObjectURL(url);
};

function SummaryCard({ label, value, caption, Icon, iconClass }) {
  return (
    <div className="p-5 rounded-xl bg-[#111827] border border-gray-800 shadow-sm flex items-center justify-between">
      <div>
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{label}</div>
        <div className="text-2xl font-extrabold text-white font-mono mt-1">{value}</div>
        <div className="text-xs text-slate-400 mt-1">{caption}</div>
      </div>
      <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${iconClass}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

function ReportTable({ title, description, headers, rows, emptyMessage }) {
  return (
    <section className="rounded-2xl bg-[#111827] border border-gray-800 overflow-hidden">
      <div className="p-5 border-b border-gray-800">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <p className="text-xs text-slate-400 mt-1">{description}</p>
      </div>
      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/70 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                {headers.map((header) => (
                  <th key={header} className="px-5 py-3 font-semibold">{header}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80">
              {rows.map((row) => (
                <tr key={row.key} className="text-slate-300">
                  {row.cells.map((cell, index) => (
                    <td key={`${row.key}-${index}`} className="px-5 py-3">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-6 text-center text-xs text-slate-500">{emptyMessage}</div>
      )}
    </section>
  );
}

export default function Reports({ projects = [], assets = [], staff = [] }) {
  const statusLabels = ['In Progress', 'Planning', 'Completed'];
  const statusRows = statusLabels.map((label) => {
    const count = projects.filter((project) => normalizeStatus(project.status) === label).length;
    return {
      key: label,
      cells: [
        label,
        count,
        projects.length ? `${Math.round((count / projects.length) * 100)}%` : '0%'
      ]
    };
  });

  const assetTypes = [...new Set(assets.map((asset) => asset.assetType || 'Other'))].sort();
  const inventoryRows = assetTypes.map((type) => {
    const typeAssets = assets.filter((asset) => (asset.assetType || 'Other') === type);
    const activeCount = typeAssets.filter((asset) => asset.status === 'ACTIVE').length;
    return {
      key: type,
      cells: [type.replace(/_/g, ' '), typeAssets.length, activeCount]
    };
  });

  const workloadRows = staff.map((member) => {
    const assignedProjects = projects.filter((project) =>
      project.assignedStaffIds?.some((id) => Number(id) === Number(member.id))
    ).length;
    return {
      key: member.id,
      cells: [
        member.fullName,
        member.role,
        member.status || 'ACTIVE',
        assignedProjects
      ]
    };
  });

  const inProgressCount = projects.filter((project) => normalizeStatus(project.status) === 'In Progress').length;
  const activeStaffCount = staff.filter((member) => member.status !== 'INACTIVE').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 mb-1">
            <FileBarChart2 className="w-4 h-4" />
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider">Operations Core</span>
          </div>
          <h2 className="text-xl font-extrabold text-white">Data Center Reports</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Current project delivery, asset inventory, and staff workload summaries
          </p>
        </div>
        <button
          onClick={() => exportCsv(projects, assets, staff)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-600/30 transition active:scale-95 self-start md:self-auto"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard
          label="Total Projects"
          value={projects.length}
          caption="All recorded work orders"
          Icon={FolderGit2}
          iconClass="bg-blue-600/10 border-blue-500/20 text-blue-400"
        />
        <SummaryCard
          label="In Progress"
          value={inProgressCount}
          caption="Currently active work"
          Icon={FileBarChart2}
          iconClass="bg-amber-500/10 border-amber-500/20 text-amber-400"
        />
        <SummaryCard
          label="Assets"
          value={assets.length}
          caption="Registered inventory items"
          Icon={Server}
          iconClass="bg-cyan-500/10 border-cyan-500/20 text-cyan-400"
        />
        <SummaryCard
          label="Active Staff"
          value={activeStaffCount}
          caption="Enabled user accounts"
          Icon={Users}
          iconClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ReportTable
          title="Project Status"
          description="Work order distribution by current status"
          headers={['Status', 'Projects', 'Share']}
          rows={statusRows}
          emptyMessage="No project records available."
        />
        <ReportTable
          title="Asset Inventory by Type"
          description="Registered assets and active items in each category"
          headers={['Asset Type', 'Total Assets', 'Active']}
          rows={inventoryRows}
          emptyMessage="No asset records available."
        />
        <ReportTable
          title="Staff Workload"
          description="Assigned project count by staff member"
          headers={['Staff Member', 'Account Role', 'Account Status', 'Projects']}
          rows={workloadRows}
          emptyMessage="No staff records available."
        />
        <ReportTable
          title="Project Portfolio"
          description="Projects grouped by project type"
          headers={['Project Type', 'Projects']}
          rows={[...new Set(projects.map((project) => project.projectType || 'Unspecified'))]
            .sort()
            .map((type) => ({
              key: type,
              cells: [
                String(type).replace(/_/g, ' '),
                projects.filter((project) => (project.projectType || 'Unspecified') === type).length
              ]
            }))}
          emptyMessage="No project records available."
        />
      </div>
    </div>
  );
}
