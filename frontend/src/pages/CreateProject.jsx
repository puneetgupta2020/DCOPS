import React, { useState, useEffect } from 'react';
import {
  Plus,
  X,
  Image,
  CloudUpload,
  Trash2,
  Calendar,
  Clock,
  Users,
  MapPin,
  Server,
  Rocket,
  Cpu,
  Network,
  Wifi,
  Cable,
  Wrench,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Save,
  AlertTriangle,
  Info,
  ChevronRight,
  Sparkles,
  RefreshCw,
  Search,
  CheckSquare,
  KeyRound,
  ShieldCheck,
  Layers
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  projectCategories,
  projectServices,
  projectTypeDetails,
  getTypeKey,
  getCategoryForType,
  getServiceForType
} from '../components/ProjectTypeBadge';
import {
  createProject,
  uploadProjectImage,
  getProjects,
  getLocations,
  getServices,
  getUsers
} from '../services/api';

// Map string icon names from API to actual lucide-react components
const ICON_MAP = {
  Server,
  Rocket,
  Network,
  Layers,
  Wifi,
  Cable,
  Wrench,
  Cpu,
  KeyRound,
  ShieldCheck
};

export default function CreateProject({ isOpen, onBack, onCreated }) {
  const { currentUser, isAdmin, users } = useAuth();

  const [form, setForm] = useState({
    title: '',
    description: '',
    projectType: 'IMPLEMENTATION_SERVER',
    category: 'IMPLEMENTATION',
    service: 'SERVER',
    priority: 'MEDIUM',
    status: 'PLANNING',
    maintenanceWindowStart: '',
    maintenanceWindowEnd: '',
    expectedDowntimeMinutes: 0,
    assignedStaffIds: [],
    primaryStaffIds: [],
    linkedLocationIds: [],
    rollbackPlan: ''
  });

  const [images, setImages] = useState([]);
  const [imageUploads, setImageUploads] = useState([]);
  const [imageCaptions, setImageCaptions] = useState({});

  const [locations, setLocations] = useState([]);
  const [staff, setStaff] = useState([]);

  const [dynamicServices, setDynamicServices] = useState([]);

  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const [staffSearch, setStaffSearch] = useState('');
  const [locationSearch, setLocationSearch] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    loadData();
  }, [isOpen]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [locRes, svcRes, userRes] = await Promise.all([
        getLocations(),
        getServices(),
        getUsers()
      ]);

      if (locRes.data?.success) {
        setLocations(locRes.data.data || []);
      }
      if (svcRes.data?.success) {
        setDynamicServices(svcRes.data.data || []);
      }
      if (userRes.data?.success) {
        setStaff(userRes.data.data || []);
      }
    } catch (e) {
      console.error('Failed to load data:', e);
      setError('Failed to load initial data');
    } finally {
      setLoading(false);
    }
  };

  const filteredStaff = staff.filter(member => {
    if (!staffSearch.trim()) return true;
    const q = staffSearch.toLowerCase();
    return (
      member.fullName?.toLowerCase().includes(q) ||
      member.title?.toLowerCase().includes(q) ||
      member.email?.toLowerCase().includes(q)
    );
  });

  const filteredLocations = locations.filter(loc => {
    if (!locationSearch.trim()) return true;
    const q = locationSearch.toLowerCase();
    return (
      loc.name?.toLowerCase().includes(q) ||
      loc.locationKey?.toLowerCase().includes(q) ||
      loc.building?.toLowerCase().includes(q)
    );
  });

  const handleImageUpload = (file) => {
    const reader = new FileReader();
    const id = Date.now() + Math.random();
    setImageUploads(prev => [...prev, { id, file, preview: '', status: 'uploading' }]);

    reader.onload = (e) => {
      setImageUploads(prev => prev.map(u => u.id === id ? { ...u, preview: e.target.result } : u));
    };
    reader.readAsDataURL(file);

    setImages(prev => [...prev, {
      id,
      fileName: file.name,
      caption: '',
      mimeType: file.type,
      fileSize: file.size
    }]);
    setImageCaptions(prev => ({ ...prev, [id]: '' }));
  };

  const handleRemoveImage = (id) => {
    setImages(prev => prev.filter(img => img.id !== id));
    setImageUploads(prev => prev.filter(u => u.id !== id));
    setImageCaptions(prev => {
      const { [id]: _, ...rest } = prev;
      return rest;
    });
  };

  const handleImageCaptionChange = (id, value) => {
    setImageCaptions(prev => ({ ...prev, [id]: value }));
    setImages(prev => prev.map(img => img.id === id ? { ...img, caption: value } : img));
  };

  const toggleStaff = (id) => {
    setForm(prev => {
      const exists = prev.assignedStaffIds.includes(id);
      return {
        ...prev,
        assignedStaffIds: exists
          ? prev.assignedStaffIds.filter(sId => sId !== id)
          : [...prev.assignedStaffIds, id]
      };
    });
  };

  const toggleLocation = (id) => {
    setForm(prev => {
      const exists = prev.linkedLocationIds.includes(id);
      return {
        ...prev,
        linkedLocationIds: exists
          ? prev.linkedLocationIds.filter(lId => lId !== id)
          : [...prev.linkedLocationIds, id]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Project title is required');
      return;
    }

    if (form.primaryStaffIds.length !== 2) {
      setError('Please select exactly 2 Primary Engineers for dual-progress tracking');
      return;
    }

    setCreating(true);
    try {
      const projectRes = await createProject({
        ...form,
        category: form.category,
        service: form.service,
        projectType: getTypeKey(form.category, form.service),
        domain: form.service,
        createdBy: currentUser?.id || 1,
        primaryStaffIds: form.primaryStaffIds
      });

      const newProject = projectRes.data?.data || projectRes.data;

      if (imageUploads.length > 0) {
        for (const upload of imageUploads) {
          const formData = new FormData();
          formData.append('image', upload.file);
          formData.append('caption', imageCaptions[upload.id] || '');
          await uploadProjectImage(newProject.id, formData);
        }
      }

      if (onCreated) onCreated(newProject);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  const currentTypeKey = getTypeKey(form.category, form.service);
  const currentTypeDetail = projectTypeDetails[currentTypeKey] || {};
  const serviceCategory = projectCategories[form.category] || {};

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-xs text-cyan-400 font-mono">Loading project creation data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm overflow-hidden">
      <div className="bg-[#0E1526] border border-slate-800 rounded-2xl w-full max-w-5xl h-[92vh] max-h-[900px] flex flex-col shadow-2xl shadow-black/80 overflow-hidden relative">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-inner">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Create Data Center Project</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Define work order scope, assign engineers, link DC locations, and attach documentation images
              </p>
            </div>
          </div>
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Cancel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mx-6 mt-3 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center justify-between gap-2 shadow-lg flex-shrink-0 animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-rose-400 hover:text-rose-200">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Step 1: Classification */}
          <div className="space-y-5 animate-fade-in">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center justify-center text-[10px] font-mono font-bold">
                    1
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Step 1: Work Order Classification
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">High-level operational objective</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {Object.entries(projectCategories).map(([key, cat]) => {
                  const Icon = cat.icon;
                  const isSelected = form.category === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setForm(prev => ({ ...prev, category: key }))}
                      className={`p-4 rounded-xl border text-left transition-all duration-200 relative flex flex-col justify-between ${isSelected
                        ? cat.activeStyle
                        : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/60 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <span className={`p-2 rounded-lg border ${cat.color}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-950/80 text-slate-300 border border-slate-800">
                              {cat.badge}
                            </span>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-cyan-400 drop-shadow" />
                            )}
                          </div>
                        </div>
                        <div className="text-sm font-bold text-white mb-1">{cat.label}</div>
                        <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                          {cat.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Service Selection */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/40 flex items-center justify-center text-[10px] font-mono font-bold">
                    2
                  </span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Target Infrastructure Service
                  </h3>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[9px] font-semibold text-cyan-400 hover:bg-white/10 hover:text-cyan-300 transition"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Manage Services</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {(() => {
                  const dynamicServiceMap = {};
                  dynamicServices.forEach((s) => {
                    dynamicServiceMap[s.service_key] = {
                      icon: ICON_MAP[s.icon] || Server,
                      label: s.name,
                      desc: s.description || '',
                    };
                  });
                  const allServices = { ...projectServices, ...dynamicServiceMap };
                  return Object.entries(allServices).map(([serviceKey, service]) => {
                    const typeKey = getTypeKey(form.category, serviceKey);
                    const details = projectTypeDetails[typeKey] || {};
                    const Icon = service.icon;
                    const isSelected = form.service === serviceKey;

                    return (
                      <button
                        type="button"
                        key={serviceKey}
                        onClick={() => setForm(prev => ({ ...prev, service: serviceKey }))}
                        className={`p-3 rounded-xl border text-left transition-all duration-200 flex flex-col justify-between ${isSelected
                          ? details.activeBorder || 'border-cyan-500 bg-cyan-950/40 ring-1 ring-cyan-500'
                          : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800/60 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`p-1.5 rounded-lg border ${details.color || 'text-cyan-400 bg-cyan-950/40 border-cyan-800/50'}`}>
                            <Icon className="w-4 h-4" />
                          </span>
                          {isSelected ? (
                            <span className="text-[10px] font-bold text-cyan-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-medium">
                              {service.label}
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white leading-snug">
                            {details.label || `${service.label} ${serviceCategory.shortLabel || ''}`}
                          </div>
                          <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">
                            {details.desc || service.desc}
                          </div>
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Preview Card */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-inner">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-white">Work Order Selected:</span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-950/80 border border-blue-700 text-blue-300 font-bold text-[11px]">
                      {serviceCategory.label}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    <span className="px-2 py-0.5 rounded-md bg-cyan-950/80 border border-cyan-700 text-cyan-300 font-bold text-[11px]">
                      {currentTypeDetail.label || form.service}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Scope & Timeline */}
          <div className="space-y-5 animate-fade-in">
            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Project Title / Change Summary *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g. Cisco Nexus Leaf Switch OS 10.3 Upgrade"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition placeholder:text-slate-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Detailed Scope & Technical Execution Plan
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Outline technical objectives, affected services, rack locations, and safety steps..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition placeholder:text-slate-500 resize-none"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-2">
                Change Priority & Impact Level
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { val: 'CRITICAL', label: 'Critical', color: 'border-rose-600/70 bg-rose-950/40 text-rose-300', dot: 'bg-rose-500', desc: 'Production Service Impact' },
                  { val: 'HIGH', label: 'High', color: 'border-amber-600/70 bg-amber-950/40 text-amber-300', dot: 'bg-amber-500', desc: 'Urgent DC Change' },
                  { val: 'MEDIUM', label: 'Medium', color: 'border-blue-600/70 bg-blue-950/40 text-blue-300', dot: 'bg-blue-500', desc: 'Standard Scheduled Change' },
                  { val: 'LOW', label: 'Low', color: 'border-emerald-600/70 bg-emerald-950/40 text-emerald-300', dot: 'bg-emerald-500', desc: 'Routine / Non-disruptive' }
                ].map(p => {
                  const isSelected = form.priority === p.val;
                  return (
                    <button
                      type="button"
                      key={p.val}
                      onClick={() => setForm(prev => ({ ...prev, priority: p.val }))}
                      aria-pressed={isSelected}
                      className={`p-2.5 rounded-xl border text-left transition ${isSelected
                        ? `${p.color} ring-1 ring-white/20 font-bold shadow-md`
                        : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-2 h-2 rounded-full ${p.dot}`} />
                        <span className="text-xs font-bold text-white">{p.label}</span>
                      </div>
                      <p className="text-[10px] text-slate-300 line-clamp-1">{p.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">Initial Workflow Status</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 'PLANNING', label: 'Planning' },
                  { val: 'APPROVED', label: 'Approved' },
                  { val: 'INPROCESS', label: 'InProcess' }
                ].map(st => {
                  const isSel = form.status === st.val;
                  return (
                    <button
                      type="button"
                      key={st.val}
                      onClick={() => setForm(prev => ({ ...prev, status: st.val }))}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border transition text-center ${isSel
                        ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scheduled Maintenance Window */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-semibold text-white">Scheduled Maintenance Window <span className="text-rose-400 text-[10px] font-normal">(Required)</span></span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    Window Start Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.maintenanceWindowStart}
                    onChange={(e) => setForm(prev => ({ ...prev, maintenanceWindowStart: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    Window End Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.maintenanceWindowEnd}
                    onChange={(e) => setForm(prev => ({ ...prev, maintenanceWindowEnd: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </div>
              </div>

              {/* Downtime */}
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">Expected Downtime (Minutes)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={form.expectedDowntimeMinutes}
                    onChange={(e) => setForm(prev => ({ ...prev, expectedDowntimeMinutes: e.target.value }))}
                    className="w-28 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono text-center focus:outline-none focus:border-cyan-500"
                    placeholder="0"
                  />
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[0, 15, 30, 60].map(mins => (
                      <button
                        type="button"
                        key={mins}
                        onClick={() => setForm(prev => ({ ...prev, expectedDowntimeMinutes: mins }))}
                        className={`px-2 py-1.5 rounded-md text-[11px] font-mono border transition ${Number(form.expectedDowntimeMinutes) === mins
                          ? 'bg-cyan-950 border-cyan-500 text-cyan-300 font-bold'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {mins === 0 ? 'Zero-DT' : `${mins}m`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Rollback Plan */}
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">Rollback Plan</label>
              <textarea
                rows={2}
                value={form.rollbackPlan}
                onChange={(e) => setForm(prev => ({ ...prev, rollbackPlan: e.target.value }))}
                placeholder="Maintain regular failover procedures and backup configs before execution..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 transition placeholder:text-slate-500 resize-none"
              />
            </div>
          </div>

          {/* Step 3: Resources */}
          <div className="space-y-5 animate-fade-in">
            {/* Assign Staff */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <span>Assign DC Engineers (Select exactly 2 Primary Engineers)</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-950 border border-blue-700 text-blue-300">
                    {form.primaryStaffIds.length}/2 Primary Selected
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Filter engineers..."
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                      className="pl-8 pr-3 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 w-44"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = filteredStaff.map(s => s.id);
                      setForm(prev => ({ ...prev, assignedStaffIds: allIds }));
                    }}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded bg-slate-900 border border-slate-800"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, assignedStaffIds: [], primaryStaffIds: [] }))}
                    className="text-[11px] text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-900 border border-slate-800"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1.5 bg-slate-950/80 rounded-xl border border-slate-800">
                {filteredStaff.length === 0 ? (
                  <div className="col-span-2 py-6 text-center text-xs text-slate-500">
                    No staff members match "{staffSearch}"
                  </div>
                ) : (
                  filteredStaff.map((member) => {
                    const isAssigned = form.assignedStaffIds.includes(member.id);
                    const isPrimary = form.primaryStaffIds.includes(member.id);
                    const primaryCount = form.primaryStaffIds.length;
                    const canAddPrimary = primaryCount < 2 || isPrimary;
                    
                    return (
                      <button
                        type="button"
                        key={member.id}
                        onClick={() => {
                          if (isPrimary) {
                            // Remove from primary (and assigned)
                            setForm(prev => ({
                              ...prev,
                              primaryStaffIds: prev.primaryStaffIds.filter(id => id !== member.id),
                              assignedStaffIds: prev.assignedStaffIds.filter(id => id !== member.id)
                            }));
                          } else if (isAssigned) {
                            // Add to primary if slot available
                            if (primaryCount < 2) {
                              setForm(prev => ({
                                ...prev,
                                primaryStaffIds: [...prev.primaryStaffIds, member.id]
                              }));
                            }
                          } else {
                            // Add to assigned
                            setForm(prev => ({
                              ...prev,
                              assignedStaffIds: [...prev.assignedStaffIds, member.id]
                            }));
                          }
                        }}
                        disabled={!canAddPrimary && !isAssigned && !isPrimary}
                        className={`flex items-center gap-2.5 p-2 rounded-lg text-left transition border ${
                          isPrimary
                            ? 'bg-amber-950/50 border-amber-500/60 text-white shadow-sm'
                            : isAssigned
                            ? 'bg-blue-950/50 border-blue-500/60 text-white shadow-sm'
                            : !canAddPrimary
                            ? 'bg-slate-900/40 border-slate-800/80 text-slate-500 cursor-not-allowed opacity-50'
                            : 'bg-slate-900/40 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition flex-shrink-0 ${
                          isPrimary ? 'bg-amber-500 text-black shadow-sm' : 
                          isAssigned ? 'bg-cyan-500 text-black shadow-sm' : 
                          'bg-slate-800 text-slate-300'
                        }`}>
                          {member.avatar || member.fullName.slice(0, 2)}
                        </div>
                        <div className="overflow-hidden flex-1">
                          <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                            <span>{member.fullName}</span>
                            {isPrimary && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-800 text-amber-300">
                                Primary
                              </span>
                            )}
                            {member.role === 'ADMIN' && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-800 text-amber-300">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{member.title}</div>
                        </div>
                        {isPrimary ? (
                          <span className="w-4 h-4 text-amber-400 flex-shrink-0">★</span>
                        ) : isAssigned ? (
                          <CheckSquare className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                        ) : (
                          <span className="w-4 h-4 text-slate-600 flex-shrink-0">○</span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
              
              {form.primaryStaffIds.length < 2 && (
                <p className="text-[11px] text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />
                  Select exactly 2 Primary Engineers to enable dual-progress tracking
                </p>
              )}
            </div>

            {/* Link Locations */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-cyan-400" />
                  <span>Link DC Locations</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-700 text-cyan-300">
                    {form.linkedLocationIds.length} Linked
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Location, building, floor, room..."
                      value={locationSearch}
                      onChange={(e) => setLocationSearch(e.target.value)}
                      className="pl-8 pr-3 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 w-44"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = filteredLocations.map(l => l.id);
                      setForm(prev => ({ ...prev, linkedLocationIds: allIds }));
                    }}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded bg-slate-900 border border-slate-800"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, linkedLocationIds: [] }))}
                    className="text-[11px] text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-900 border border-slate-800"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1.5 bg-slate-950/80 rounded-xl border border-slate-800">
                {filteredLocations.length === 0 ? (
                  <div className="col-span-2 py-6 text-center text-xs text-slate-500">
                    No locations match current filters
                  </div>
                ) : (
                  filteredLocations.map((location) => {
                    const isLinked = form.linkedLocationIds.includes(location.id);
                    return (
                      <button
                        type="button"
                        key={location.id}
                        onClick={() => toggleLocation(location.id)}
                        className={`flex items-center justify-between p-2.5 rounded-lg text-left transition border ${isLinked
                          ? 'bg-cyan-950/40 border-cyan-500/60 text-white shadow-sm'
                          : 'bg-slate-900/40 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                        }`}
                      >
                        <div className="overflow-hidden flex-1 pr-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold font-mono text-cyan-300">
                              {location.locationKey || 'N/A'}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 font-mono">
                              {location.building} • {location.floor} • {location.room}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 truncate mt-0.5">{location.name}</div>
                          {location.rack && (
                            <div className="text-[10px] text-slate-500 font-mono">{location.rack}</div>
                          )}
                        </div>
                        {isLinked && <CheckSquare className="w-4 h-4 text-cyan-400 flex-shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Image Attachments */}
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Image className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Attach Documentation Images</h4>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">{images.length} images</span>
              </div>

              <div className="flex items-center gap-3">
                <label
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-dashed border-slate-700 bg-slate-900/50 text-slate-400 hover:border-cyan-500/50 hover:text-cyan-300 transition cursor-pointer text-[11px] font-medium"
                >
                  <CloudUpload className="w-3 h-3" />
                  <span>Select images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        Array.from(e.target.files).forEach(handleImageUpload);
                      }
                    }}
                  />
                </label>
                <span className="text-[10px] text-slate-500 font-mono">
                  JPG, PNG, GIF, WebP up to 10MB each
                </span>
              </div>

              {/* Image Gallery */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {images.length === 0 ? (
                  <div className="col-span-full py-6 text-center text-xs text-slate-500">
                    No images attached. Select documentation images above.
                  </div>
                ) : (
                  images.map((img, index) => {
                    const upload = imageUploads.find(u => u.id === img.id);
                    return (
                      <div key={img.id} className="relative group rounded-lg border border-slate-700 bg-slate-900 overflow-hidden aspect-square">
                        {upload?.preview ? (
                          <img src={upload.preview} alt={img.fileName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-slate-800">
                            <Image className="w-6 h-6 text-slate-500" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(img.id)}
                            className="p-1.5 rounded bg-rose-600 text-white hover:bg-rose-500"
                            title="Remove image"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="absolute bottom-0 left-0 right-0 p-2 bg-slate-900">
                          <div className="text-[9px] text-slate-200 truncate">{img.fileName}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {imageUploads.some(u => u.status === 'uploading') && (
                <div className="text-[10px] text-cyan-400 flex items-center gap-1">
                  <CloudUpload className="w-3 h-3 animate-spin" />
                  <span>Uploading images...</span>
                </div>
              )}
            </div>
          </div>

          {/* Summary */}
          <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-900/60 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-300">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">Summary Ready:</span>
                <span className="font-semibold text-cyan-300">{form.title || 'Untitled Project'}</span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap">
                <span>Category: <strong className="text-white">{form.category}</strong></span>
                <span>•</span>
                <span>Service: <strong className="text-white">{form.service}</strong></span>
                <span>•</span>
                <span>Priority: <strong className="text-white">{form.priority}</strong></span>
                <span>•</span>
                <span>Primary Staff: <strong className="text-white">{form.primaryStaffIds.length}/2</strong></span>
                <span>•</span>
                <span>Staff: <strong className="text-white">{form.assignedStaffIds.length}</strong></span>
                <span>•</span>
                <span>Locations: <strong className="text-white">{form.linkedLocationIds.length}</strong></span>
                <span>•</span>
                <span>Images: <strong className="text-white">{images.length}</strong></span>
              </div>
            </div>
            <div className="text-[11px] text-slate-400 font-mono hidden lg:block">
              Code: DCP-{new Date().getFullYear()}-AUTO
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>Form validation active</span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={creating || !form.title.trim()}
              className="px-6 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-cyan-600/30 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {creating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Creating Work Order...</span>
                </>
              ) : (
                <>
                  <span>Create Work Order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}