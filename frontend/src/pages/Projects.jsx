import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Filter,
  Plus,
  Calendar,
  Clock,
  ArrowRight,
  Trash2,
  Pencil,
  CheckCircle2,
  Layers,
  UserCheck,
  Server,
  Rocket,
  Network,
  Wifi,
  Cable,
  Cpu,
  Wrench
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ProjectTypeBadge, {
  projectCategories,
  projectServices,
  projectTypeDetails,
  getCategoryForType,
  getServiceForType
} from '../components/ProjectTypeBadge';
import { getProjectImages } from '../services/api';

export default function Projects({
  projects = [],
  onSelectProject,
  onOpenNewProject,
  onEditProject,
  onDeleteProject,
  initialFilterType = 'ALL'
}) {
  const { currentUser, isAdmin } = useAuth();
  const [search, setSearch] = useState('');

  // Initial category resolution
  const getInitialCategory = () => {
    if (initialFilterType === 'ALL') return 'ALL';
    if (projectCategories[initialFilterType]) return initialFilterType;
    return getCategoryForType(initialFilterType) || initialFilterType;
  };

  const [selectedCategory, setSelectedCategory] = useState(getInitialCategory);
  const [selectedService, setSelectedService] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [onlyMyProjects, setOnlyMyProjects] = useState(false);
  const [projectImages, setProjectImages] = useState([]);

  useEffect(() => {
    const loadImages = async () => {
      const allImages = [];
      for (const proj of projects) {
        try {
          const res = await getProjectImages(proj.id);
          if (res.data?.success) {
            const imgs = res.data.data || [];
            allImages.push({ projectId: proj.id, uploaderIds: imgs.map(image => Number(image.uploadedBy)) });
          } else {
            console.error('Failed to load project document proof:', res.data?.message || 'Invalid response');
            allImages.push({ projectId: proj.id, uploaderIds: null });
          }
        } catch (e) {
          console.error('Failed to load project document proof:', e);
          allImages.push({ projectId: proj.id, uploaderIds: null });
        }
      }
      setProjectImages(allImages);
    };
    loadImages();
  }, [projects]);

  // Filter projects
  const filtered = projects.filter(p => {
    const pCategory = p.category || getCategoryForType(p.projectType);
    const pService = p.service || getServiceForType(p.projectType);

    if (selectedCategory !== 'ALL' && p.categoryKey !== selectedCategory && pCategory !== selectedCategory) return false;
    if (selectedService !== 'ALL' && pService !== selectedService) return false;
    if (selectedStatus !== 'ALL') {
      const matchPlanning = (selectedStatus === 'PLANNING' || selectedStatus === 'PLANNED') && (p.status === 'PLANNING' || p.status === 'PLANNED');
      const matchInProcess = (selectedStatus === 'INPROCESS' || selectedStatus === 'IN_PROGRESS') && (p.status === 'INPROCESS' || p.status === 'IN_PROGRESS');
      if (!matchPlanning && !matchInProcess && p.status !== selectedStatus) return false;
    }
    if (selectedPriority !== 'ALL' && p.priority !== selectedPriority) return false;
    if (onlyMyProjects && !p.assignedStaffIds?.includes(currentUser?.id)) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchCode = p.projectCode.toLowerCase().includes(q);
      const matchDesc = p.description && p.description.toLowerCase().includes(q);
      const matchType = p.projectType && p.projectType.toLowerCase().includes(q);
      const matchCategory = pCategory.toLowerCase().includes(q);
      const matchService = pService.toLowerCase().includes(q);

      if (!matchTitle && !matchCode && !matchDesc && !matchType && !matchCategory && !matchService) {
        return false;
      }
    }
    return true;
  });

  // Calculate counts for categories
  const countByCategory = {
    ALL: projects.length,
    IMPLEMENTATION: projects.filter(p => (p.category || getCategoryForType(p.projectType)) === 'IMPLEMENTATION').length,
    UPGRADATION: projects.filter(p => (p.category || getCategoryForType(p.projectType)) === 'UPGRADATION').length,
    MAINTENANCE: projects.filter(p => (p.category || getCategoryForType(p.projectType)) === 'MAINTENANCE').length
  };

  // Calculate counts for services within current category selection
  const relevantProjects = selectedCategory === 'ALL'
    ? projects
    : projects.filter(p => (p.category || getCategoryForType(p.projectType)) === selectedCategory);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Data Center Projects & Operations</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage implementation requests, hardware & network upgrades, and maintenance of DC services
          </p>
        </div>
        {isAdmin && <button
          onClick={onOpenNewProject}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 transition active:scale-95 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New DC Project</span>
        </button>}
      </div>

      {/* Primary Category Filter Tabs (Implementation / Upgradation / Maintenance of Services) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-gray-800 scrollbar-none">
        <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedService('ALL');
              }}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 ${
            selectedCategory === 'ALL'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
          }`}
        >
          <span>All Work Orders</span>
          <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${selectedCategory === 'ALL' ? 'bg-blue-800 text-white' : 'bg-slate-800 text-slate-300'}`}>
            {countByCategory.ALL}
          </span>
        </button>

        {Object.entries(projectCategories).map(([key, cat]) => {
          const Icon = cat.icon;
          const count = countByCategory[key];
          const isSelected = selectedCategory === key;
          return (
            <button
              key={key}
              onClick={() => {
                setSelectedCategory(key);
                setSelectedService('ALL');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-2 border ${
                isSelected
                  ? 'bg-cyan-500 border-cyan-400 text-black shadow-md shadow-cyan-500/20 font-bold'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-cyan-900 text-white' : 'bg-slate-800 text-slate-300'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Secondary Service Filter Pills (Server, Application, Network, Switch, Wireless, Cable Work) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none text-xs">
        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">
          Filter Service:
        </span>
        <button
          onClick={() => setSelectedService('ALL')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
            selectedService === 'ALL'
              ? 'bg-slate-800 text-cyan-400 border border-cyan-500/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          All Services ({relevantProjects.length})
        </button>

        {Object.entries(projectServices).map(([serviceKey, service]) => {
          const Icon = service.icon;
          const count = relevantProjects.filter(p => (p.service || getServiceForType(p.projectType)) === serviceKey).length;
          const isSelected = selectedService === serviceKey;

          return (
            <button
              key={serviceKey}
              onClick={() => setSelectedService(serviceKey)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-slate-800 text-cyan-300 border-cyan-500 font-semibold shadow-sm'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-3 h-3 text-cyan-400" />
              <span>{service.label}</span>
              <span className="text-[10px] text-slate-500 font-mono">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Search and Secondary Filters */}
      <div className="flex flex-col md:flex-row items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by code (DCP-2026-001), server, switch, wireless, cable, title..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 transition"
          />
        </div>

        {/* Status Dropdown */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="w-full md:w-auto px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="PLANNING">Planning</option>
          <option value="APPROVED">Approved</option>
          <option value="INPROCESS">InProcess</option>
          <option value="TESTING">Testing</option>
          <option value="COMPLETED">Completed</option>
        </select>

        {/* Priority Dropdown */}
        <select
          value={selectedPriority}
          onChange={(e) => setSelectedPriority(e.target.value)}
          className="w-full md:w-auto px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-cyan-500"
        >
          <option value="ALL">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>

        {/* My Projects Toggle */}
        <button
          onClick={() => setOnlyMyProjects(!onlyMyProjects)}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition border ${
            onlyMyProjects
              ? 'bg-amber-950/60 border-amber-600 text-amber-300'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Assigned to Me</span>
        </button>
      </div>

      {/* Projects Table */}
      {filtered.length > 0 ? (
        <div className="rounded-2xl bg-[#111827] border border-gray-800 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800 bg-slate-900/50 whitespace-nowrap">
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider hidden md:table-cell">Start Date</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider hidden md:table-cell">End Date</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider">Project Title</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider hidden sm:table-cell">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider">Priority</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider hidden xl:table-cell">Progress</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-300 uppercase tracking-wider hidden lg:table-cell">Assigned Staff</th>
                <th className="px-4 py-3 text-center font-semibold text-slate-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((proj, index) => {
                const isAssignedToMe = proj.assignedStaffIds?.includes(currentUser?.id);
                const uploaderIds = projectImages.find(pi => pi.projectId === proj.id)?.uploaderIds;
                const assignedIds = [...new Set((proj.assignedStaffIds || []).map(Number))];
                const total = (proj.totalSteps ?? 0) + assignedIds.length;
                const done = Array.isArray(uploaderIds)
                  ? (proj.completedSteps ?? 0) + assignedIds.filter(id => uploaderIds.includes(id)).length
                  : null;
                const progressPercent = done !== null && total > 0 ? Math.round((done / total) * 100) : 0;
                
                const startDate = proj.maintenanceWindowStart ? new Date(proj.maintenanceWindowStart) : null;
                const formattedStartDate = startDate ? startDate.toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'short', 
                  day: 'numeric' 
                }) : 'N/A';

                const endDate = proj.maintenanceWindowEnd ? new Date(proj.maintenanceWindowEnd) : null;
                const formattedEndDate = endDate ? endDate.toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'short', 
                  day: 'numeric' 
                }) : 'N/A';

                return (
                  <tr
                    key={proj.id}
                    className={`border-b border-gray-800 hover:bg-slate-900/50 transition whitespace-nowrap ${index % 2 === 0 ? 'bg-[#111827]' : 'bg-slate-900/20'}`}
                  >
                    {/* Start Date - Hidden on small screens */}
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-slate-400 text-[10px] font-mono">
                        {formattedStartDate}
                      </span>
                    </td>

                    {/* End Date - Hidden on small screens */}
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className="text-slate-400 text-[10px] font-mono">
                        {formattedEndDate}
                      </span>
                    </td>

                    {/* Project Title */}
                    <td className="px-4 py-3">
                      <button
                        onClick={() => onSelectProject(proj.id)}
                        className="text-white hover:text-cyan-400 font-semibold transition max-w-xs line-clamp-1"
                      >
                        {proj.title}
                      </button>
                    </td>

                    {/* Status - Hidden on small screens */}
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <StatusBadge status={proj.status} requiresReview={proj.requiresReview} />
                    </td>

                    {/* Priority */}
                    <td className="px-4 py-3">
                      <PriorityBadge priority={proj.priority} />
                    </td>

                    {/* Progress - Hidden on extra large screens */}
                    <td className="px-4 py-3 hidden xl:table-cell">
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-400 font-mono">
                          {done === null ? 'Proof unavailable' : `${done} / ${total}`}
                        </div>
                        <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              progressPercent === 100 ? 'bg-emerald-400' : 'bg-blue-500'
                            }`}
                            style={{ width: `${progressPercent}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>

                    {/* Assigned Staff - Hidden on medium screens */}
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex items-center gap-1 flex-wrap">
                        <div className="flex -space-x-1.5">
                          {(proj.assignedStaff || []).slice(0, 2).map((staff) => (
                            <div
                              key={staff.id}
                              title={`${staff.fullName} (${staff.title})`}
                              className="w-5 h-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-200"
                            >
                              {staff.avatar || staff.fullName[0]}
                            </div>
                          ))}
                          {(proj.assignedStaff || []).length > 2 && (
                            <div className="w-5 h-5 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-[9px] font-bold text-slate-200">
                              +{(proj.assignedStaff || []).length - 2}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onSelectProject(proj.id)}
                          className="text-cyan-400 hover:text-cyan-300 transition font-semibold text-[10px]"
                          title="View Checklist"
                        >
                          View
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditProject(proj.id);
                              }}
                              className="p-1 rounded text-cyan-400 hover:text-cyan-200 hover:bg-cyan-950/40 transition"
                              title="Edit Project"
                              aria-label={`Edit project ${proj.projectCode}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Decommission project ${proj.projectCode}?`)) {
                                  onDeleteProject(proj.id);
                                }
                              }}
                              className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition"
                              title="Delete Project"
                              aria-label={`Delete project ${proj.projectCode}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-12 text-center rounded-2xl bg-[#111827] border border-gray-800 space-y-3">
          <Layers className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No projects found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            No Data Center projects matched the selected filters. Change filters or initialize a new project.
          </p>
          {isAdmin && <button
            onClick={onOpenNewProject}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition"
          >
            Create New Project
          </button>}
        </div>
      )}
    </div>
  );
}
