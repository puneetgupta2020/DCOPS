import React, { useState, useEffect } from 'react';
import {
  ArrowLeft, ArrowRight, Plus, X, Image, CloudUpload, Trash2, Calendar, Clock,
  Users, MapPin, Server, Rocket, Cpu, Network, Wifi, Cable, Wrench,
  CheckCircle2, ChevronRight, Sparkles, RefreshCw, Search, CheckSquare,
  Layers, KeyRound, ShieldCheck, AlertTriangle, FileText, List, Database,
  Target, Rocket as RocketIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  projectCategories, projectServices, projectTypeDetails, getTypeKey
} from '../components/ProjectTypeBadge';
import {
  createProject, uploadProjectImage, getCategories, getLocations, getServices, getUsers, getRoles
} from '../services/api';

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

const CATEGORY_THEMES = {
  IMPLEMENTATION: {
    glow: 'shadow-purple-500/20',
    border: 'border-purple-500/30',
    accent: 'bg-purple-500/10 text-purple-400',
    text: 'text-purple-400'
  },
  UPGRADATION: {
    glow: 'shadow-blue-500/20',
    border: 'border-blue-500/30',
    accent: 'bg-blue-500/10 text-blue-400',
    text: 'text-blue-400'
  },
  MAINTENANCE: {
    glow: 'shadow-emerald-500/20',
    border: 'border-emerald-500/30',
    accent: 'bg-emerald-500/10 text-emerald-400',
    text: 'text-emerald-400'
  }
};

const CATEGORY_COLOR_CLASSES = {
  purple: 'text-purple-400 bg-purple-950/40 border-purple-800/50',
  blue: 'text-blue-400 bg-blue-950/40 border-blue-800/50',
  emerald: 'text-emerald-400 bg-emerald-950/40 border-emerald-800/50',
  amber: 'text-amber-400 bg-amber-950/40 border-amber-800/50',
  rose: 'text-rose-400 bg-rose-950/40 border-rose-800/50',
  cyan: 'text-cyan-400 bg-cyan-950/40 border-cyan-800/50',
  slate: 'text-slate-400 bg-slate-800/60 border-slate-700',
  indigo: 'text-indigo-400 bg-indigo-950/40 border-indigo-800/50',
  fuchsia: 'text-fuchsia-400 bg-fuchsia-950/40 border-fuchsia-800/50'
};

const STEPS = [
  { id: 1, label: 'Classification', desc: 'Work order type & service' },
  { id: 2, label: 'Service', desc: 'Target infrastructure service' },
  { id: 3, label: 'Scope & Timeline', desc: 'Title, window & priorities' },
  { id: 4, label: 'Resources', desc: 'Staff, locations & attachments' },
  { id: 5, label: 'Review & Create', desc: 'Confirm & submit' }
];

const PRIMARY_STAFF_ERROR = 'Select exactly 2 assigned Primary Engineers in Resources before creating the work order.';
const WINDOW_ERROR = 'Enter valid maintenance window times in Scope & Timeline; the end must be after the start.';

export default function CreateProjectPage({ onBack }) {
  const { currentUser } = useAuth();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    title: '',
    description: '',
    projectType: 'IMPLEMENTATION_SERVER',
    category: 'IMPLEMENTATION',
    categoryKey: 'IMPLEMENTATION',
    service: 'SERVER',
    priority: 'MEDIUM',
    status: 'PLANNING',
    maintenanceWindowStart: '',
    maintenanceWindowEnd: '',
    expectedDowntimeMinutes: 0,
    assignedStaffIds: [],
    primaryStaffIds: [],
    assignedStaffRoles: {},
    linkedLocationIds: [],
    rollbackPlan: ''
  });
  const [images, setImages] = useState([]);
  const [imageUploads, setImageUploads] = useState([]);
  const [imageCaptions, setImageCaptions] = useState({});
  const [locations, setLocations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [dynamicServices, setDynamicServices] = useState([]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [staffSearch, setStaffSearch] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const invalidWindow = Boolean(form.maintenanceWindowStart && form.maintenanceWindowEnd)
    && (!Number.isFinite(new Date(form.maintenanceWindowStart).getTime())
      || !Number.isFinite(new Date(form.maintenanceWindowEnd).getTime())
      || new Date(form.maintenanceWindowEnd) <= new Date(form.maintenanceWindowStart));

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [catRes, locRes, svcRes, userRes, roleRes] = await Promise.all([
        getCategories(),
        getLocations(),
        getServices(),
        getUsers(),
        getRoles()
      ]);

      if (catRes.data?.success) setCategories(catRes.data.data || []);
      if (locRes.data?.success) setLocations(locRes.data.data || []);
      if (svcRes.data?.success) setDynamicServices(svcRes.data.data || []);
      if (userRes.data?.success) setStaff(userRes.data.data || []);
      if (roleRes.data?.success) setRoles(roleRes.data.data || []);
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
    return member.fullName?.toLowerCase().includes(q) || member.title?.toLowerCase().includes(q) || member.email?.toLowerCase().includes(q);
  });

  const filteredLocations = locations.filter(loc => {
    if (!locationSearch.trim()) return true;
    const q = locationSearch.toLowerCase();
    return loc.name?.toLowerCase().includes(q) || loc.locationKey?.toLowerCase().includes(q) || loc.building?.toLowerCase().includes(q);
  });

  const categoryOptions = categories.length
    ? categories
    : Object.entries(projectCategories).map(([categoryKey, category]) => ({
      categoryKey,
      category: categoryKey,
      name: category.label,
      shortLabel: category.shortLabel,
      badge: category.badge,
      description: category.desc,
      color: categoryKey === 'IMPLEMENTATION' ? 'purple' : categoryKey === 'UPGRADATION' ? 'blue' : 'emerald',
      icon: categoryKey === 'IMPLEMENTATION' ? 'Rocket' : categoryKey === 'UPGRADATION' ? 'Cpu' : 'Wrench'
    }));
  const selectedCategory = categoryOptions.find(category => category.categoryKey === form.categoryKey);
  const isCustomCategory = Boolean(selectedCategory && !projectCategories[form.categoryKey]);
  const currentTypeKey = isCustomCategory
    ? `${form.categoryKey}_${form.service}`
    : getTypeKey(form.category, form.service);
  const currentTypeDetail = projectTypeDetails[currentTypeKey] || {};
  const serviceCategory = {
    ...(projectCategories[form.category] || {}),
    label: selectedCategory?.name || projectCategories[form.category]?.label || form.category,
    shortLabel: selectedCategory?.shortLabel || projectCategories[form.category]?.shortLabel || selectedCategory?.name || form.category,
    desc: selectedCategory?.description || projectCategories[form.category]?.desc || ''
  };
  const theme = CATEGORY_THEMES[form.category] || CATEGORY_THEMES.IMPLEMENTATION;
  const applicableRoles = roles.filter(role =>
    role.isActive
    && (!role.categoryKeys.length || role.categoryKeys.includes(String(form.categoryKey).toUpperCase()) || role.categoryKeys.includes(String(form.category).toUpperCase()))
    && (!role.serviceKeys.length || role.serviceKeys.includes(String(form.service).toUpperCase()))
  );
  const defaultProjectRole = applicableRoles.find(role => role.roleKey === 'ENGINEER') || applicableRoles[0];
  const defaultProjectRoleForStaff = (staffId) => {
    const member = staff.find(person => person.id === staffId);
    return applicableRoles.find(role => role.roleKey === member?.defaultProjectRole)?.roleKey
      || defaultProjectRole?.roleKey
      || '';
  };

  const allServices = {
    ...projectServices,
    ...Object.fromEntries(dynamicServices.map(s => [s.serviceKey, { icon: ICON_MAP[s.icon] || Server, label: s.name, desc: s.description || '' }]))
  };
  const currentServiceLabel = isCustomCategory
    ? `${allServices[form.service]?.label || form.service} ${selectedCategory.name}`
    : currentTypeDetail.label || form.service;
  const currentServiceDescription = isCustomCategory
    ? selectedCategory.description || allServices[form.service]?.desc || `Plan and execute ${allServices[form.service]?.label || 'service'} work for ${selectedCategory.name}.`
    : currentTypeDetail.desc || 'Standardized procedure and verification checklist will be loaded.';

  const selectCategory = (category) => {
    const categoryType = String(
      category.category || (projectCategories[category.categoryKey] ? category.categoryKey : 'IMPLEMENTATION')
    ).toUpperCase();
    setForm(prev => ({
      ...prev,
      category: categoryType,
      categoryKey: category.categoryKey,
      service: category.service && allServices[category.service]
        ? category.service
        : prev.service && allServices[prev.service] ? prev.service : 'SERVER'
    }));
  };

  const handleImageUpload = (file) => {
    const reader = new FileReader();
    const id = Date.now() + Math.random();
    setImageUploads(prev => [...prev, { id, file, preview: '', status: 'ready' }]);
    reader.onload = (e) => {
      setImageUploads(prev => prev.map(u => u.id === id ? { ...u, preview: e.target.result } : u));
    };
    reader.readAsDataURL(file);
    setImages(prev => [...prev, { id, fileName: file.name, caption: '', mimeType: file.type, fileSize: file.size }]);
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

  const toggleStaff = (id) => {
    setForm(prev => {
      const exists = prev.assignedStaffIds.includes(id);
      const assignedStaffIds = exists
        ? prev.assignedStaffIds.filter(sId => sId !== id)
        : [...prev.assignedStaffIds, id];
      const assignedStaffRoles = { ...prev.assignedStaffRoles };
      if (exists) {
        delete assignedStaffRoles[String(id)];
      } else {
        assignedStaffRoles[String(id)] = defaultProjectRoleForStaff(id);
      }
      return {
        ...prev,
        assignedStaffIds,
        primaryStaffIds: exists ? prev.primaryStaffIds.filter(sId => sId !== id) : prev.primaryStaffIds,
        assignedStaffRoles
      };
    });
  };

  const assignAllFilteredStaff = () => {
    setForm(prev => {
      const assignedStaffIds = Array.from(new Set([...prev.assignedStaffIds, ...filteredStaff.map(member => member.id)]));
      const assignedStaffRoles = { ...prev.assignedStaffRoles };
      assignedStaffIds.forEach(id => {
        if (!assignedStaffRoles[String(id)]) assignedStaffRoles[String(id)] = defaultProjectRoleForStaff(id);
      });
      return { ...prev, assignedStaffIds, assignedStaffRoles };
    });
  };

  const clearAssignedStaff = () => {
    setForm(prev => ({ ...prev, assignedStaffIds: [], primaryStaffIds: [], assignedStaffRoles: {} }));
  };

  const togglePrimaryStaff = (id) => {
    setError(previous => previous === PRIMARY_STAFF_ERROR ? '' : previous);
    setForm(prev => {
      if (!prev.assignedStaffIds.includes(id)) return prev;
      const selected = prev.primaryStaffIds.includes(id);
      if (!selected && prev.primaryStaffIds.length >= 2) return prev;
      return {
        ...prev,
        primaryStaffIds: selected
          ? prev.primaryStaffIds.filter(staffId => staffId !== id)
          : [...prev.primaryStaffIds, id]
      };
    });
  };

  const setStaffProjectRole = (id, role) => {
    setForm(prev => ({
      ...prev,
      assignedStaffRoles: { ...prev.assignedStaffRoles, [String(id)]: role }
    }));
  };

  const toggleLocation = (id) => {
    setForm(prev => {
      const exists = prev.linkedLocationIds.includes(id);
      return { ...prev, linkedLocationIds: exists ? prev.linkedLocationIds.filter(lId => lId !== id) : [...prev.linkedLocationIds, id] };
    });
  };

  const goNext = () => {
    if (step === 1 && !form.category) return;
    if (step === 2 && !form.service) return;
    if (step === 3 && (!form.title.trim() || !form.maintenanceWindowStart || !form.maintenanceWindowEnd)) {
      setError('Project title and maintenance window times are required');
      return;
    }
    if (step === 3 && invalidWindow) {
      setError('Scheduled maintenance window end must be after its start.');
      return;
    }
    setStep(s => Math.min(s + 1, 5));
  };

  const goPrev = () => setStep(s => Math.max(s - 1, 1));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Project title is required');
      return;
    }
    if (!form.maintenanceWindowStart || !form.maintenanceWindowEnd || invalidWindow) {
      setError(WINDOW_ERROR);
      return;
    }
    if (form.primaryStaffIds.length !== 2 || form.primaryStaffIds.some(id => !form.assignedStaffIds.includes(id))) {
      setError(PRIMARY_STAFF_ERROR);
      return;
    }
    setCreating(true);
    try {
      const projectRes = await createProject({ ...form, category: form.category, categoryKey: form.categoryKey, service: form.service, projectType: currentTypeKey, domain: form.service, createdBy: currentUser?.id || 1 });
      const newProject = projectRes.data?.data || projectRes.data;
      for (const upload of imageUploads) {
        const formData = new FormData();
        formData.append('image', upload.file);
        formData.append('caption', imageCaptions[upload.id] || '');
        await uploadProjectImage(newProject.id, formData);
      }
      if (onBack) onBack();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-slate-50 dark:bg-[#0a0f1b]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-sm text-cyan-400 font-mono">Loading project creation data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="new-project-workspace flex flex-1 h-full bg-slate-50 dark:bg-[#0a0f1b]">
      <div className="flex h-full">
        {/* Sidebar */}
        <div className="w-80 bg-white dark:bg-[#0b1120] border-r border-slate-800 flex flex-col">
          <div className="p-6 flex items-center gap-3 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight">DC Project</h2>
              <p className="text-[10px] text-slate-500 font-mono">Create Work Order</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-4">
              Creation Wizard
            </div>
            {STEPS.map((s) => {
              const isActive = step === s.id;
              const isCompleted = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  disabled={step > s.id + 1 && step !== s.id ? false : false}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition border ${isActive
                    ? 'border-cyan-500/60 bg-cyan-950/30 text-white ring-1 ring-cyan-500/30'
                    : isCompleted
                      ? 'border-emerald-800/50 bg-emerald-950/20 text-slate-300 hover:bg-slate-900'
                      : 'border-transparent bg-slate-900/40 text-slate-500 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition ${isActive
                    ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/30'
                    : isCompleted
                      ? 'bg-emerald-500 text-black'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.id}
                  </div>
                  <div className="flex flex-col">
                    <div className="text-xs font-semibold">{s.label}</div>
                    <div className="text-[9px] text-slate-400">{s.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onBack}
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-left border border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white hover:bg-slate-800 transition font-medium text-xs"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 h-full flex flex-col overflow-hidden">
          {/* Top Header */}
          <div className="h-16 border-b border-slate-800 bg-white dark:bg-[#0b1120] flex items-center justify-between px-6 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-cyan-400 bg-cyan-950/20 px-2 py-1 rounded border border-cyan-500/30">
                  STEP {step} OF 5
                </span>
                <h2 className="text-sm font-bold text-white tracking-tight">{STEPS[step - 1].label}</h2>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">{STEPS[step - 1].desc}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-slate-500">DCP-{new Date().getFullYear()}-AUTO</span>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-[#0a0f1b]">
            {error && (
              <div className="mb-6 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2 shadow-lg">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* ===== STEP 1: CLASSIFICATION ===== */}
            {step === 1 && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center justify-center text-[10px] font-mono font-bold">
                        1
                      </span>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                        Select Work Order Category
                      </h3>
                    </div>
                    <span className="text-[11px] text-slate-400">High-level operational objective</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {categoryOptions.map((cat) => {
                      const key = cat.categoryKey;
                      const categoryType = String(cat.category || (projectCategories[key] ? key : 'IMPLEMENTATION')).toUpperCase();
                      const baseCategory = projectCategories[categoryType] || {};
                      const Icon = ICON_MAP[cat.icon] || baseCategory.icon || Layers;
                      const color = CATEGORY_COLOR_CLASSES[cat.color] || CATEGORY_COLOR_CLASSES[categoryType === 'UPGRADATION' ? 'blue' : categoryType === 'MAINTENANCE' ? 'emerald' : 'purple'];
                      const categoryTheme = CATEGORY_THEMES[categoryType] || CATEGORY_THEMES.IMPLEMENTATION;
                      const isSelected = form.categoryKey === key;
                      return (
                        <button
                          type="button"
                          key={key}
                          onClick={() => selectCategory(cat)}
                          className={`p-4 rounded-xl border text-left transition-all duration-200 relative flex flex-col justify-between ${isSelected
                            ? `${categoryTheme.border} ${color} ring-1 ring-cyan-500`
                            : 'border-slate-800 bg-slate-900/60 hover:bg-slate-800/60 hover:border-slate-700'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2.5">
                              <span className={`p-2 rounded-lg border ${color}`}>
                                <Icon className="w-4 h-4" />
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-950/80 text-slate-300 border border-slate-800">
                                  {cat.badge || baseCategory.badge || 'Operations Category'}
                                </span>
                                {isSelected && (
                                  <CheckCircle2 className="w-4 h-4 text-cyan-400 drop-shadow" />
                                )}
                              </div>
                            </div>
                            <div className="text-sm font-bold text-white mb-1">{cat.name}</div>
                            <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                              {cat.description || baseCategory.desc || 'Data center operations project category.'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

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
                          {currentServiceLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {currentServiceDescription}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={!form.category}
                    className="self-end sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/30 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Proceed to Service</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* ===== STEP 2: SERVICE ===== */}
            {step === 2 && (
              <div className="space-y-6 animate-fade-in">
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
                    <span className="text-[11px] font-medium text-cyan-400">
                      {isCustomCategory
                        ? `${selectedCategory.name} Workflows`
                        : form.category === 'IMPLEMENTATION'
                          ? 'New Deployment Workflows'
                          : form.category === 'UPGRADATION'
                            ? 'Scale & Upgrade Workflows'
                            : form.category === 'MAINTENANCE'
                              ? 'Routine & Health Check Workflows'
                              : ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {Object.entries(allServices).map(([serviceKey, service]) => {
                      const typeKey = isCustomCategory
                        ? `${form.categoryKey}_${serviceKey}`
                        : getTypeKey(form.category, serviceKey);
                      const details = projectTypeDetails[typeKey] || {};
                      const Icon = service.icon;
                      const isSelected = form.service === serviceKey;
                      const serviceLabel = isCustomCategory
                        ? `${service.label} ${selectedCategory.name}`
                        : details.label || `${service.label} ${serviceCategory.shortLabel || ''}`;
                      const serviceDescription = isCustomCategory
                        ? selectedCategory.description || service.desc || `Plan and execute ${service.label.toLowerCase()} work for ${selectedCategory.name}.`
                        : details.desc || service.desc;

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
                              {serviceLabel}
                            </div>
                            <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">
                              {serviceDescription}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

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
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {currentTypeDetail.desc || 'Standardized procedure and verification checklist will be loaded.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={goPrev}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Classification</span>
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={!form.service}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>Proceed to Scope</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ===== STEP 3: SCOPE & TIMELINE ===== */}
            {step === 3 && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <label className="block text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-1.5">
                    <span>Project Title / Change Summary *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder={currentTypeDetail.placeholder || "e.g. Cisco Nexus Leaf Switch OS 10.3 Upgrade"}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition placeholder:text-slate-500"
                  />
                  {currentTypeDetail.placeholder && (
                    <button
                      type="button"
                      onClick={() => {
                        const clean = currentTypeDetail.placeholder.replace(/^e\.g\.\s*/i, '');
                        setForm(prev => ({ ...prev, title: clean }));
                      }}
                      className="mt-2 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Use suggested title template</span>
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Detailed Scope & Technical Execution Plan
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    placeholder={currentTypeDetail.scopePlaceholder || "Outline technical objectives, affected services, rack locations, and safety steps..."}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition placeholder:text-slate-500 resize-none"
                  />
                </div>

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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                  <div>
                    <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                      Expected Downtime (Minutes)
                    </label>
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

                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-semibold text-white">Scheduled Maintenance Window <span className="text-rose-400 text-[10px] font-normal">(Required)</span></span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="create-window-start" className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Window Start Time
                      </label>
                      <input
                        id="create-window-start"
                        type="datetime-local"
                        required
                        value={form.maintenanceWindowStart}
                        onChange={(e) => {
                          setForm(prev => ({ ...prev, maintenanceWindowStart: e.target.value }));
                          setError(previous => previous === WINDOW_ERROR ? '' : previous);
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="create-window-end" className="block text-[11px] font-medium text-slate-400 mb-1 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Window End Time
                      </label>
                      <input
                        id="create-window-end"
                        type="datetime-local"
                        required
                        min={form.maintenanceWindowStart || undefined}
                        aria-invalid={invalidWindow}
                        aria-describedby={invalidWindow ? 'create-window-error' : undefined}
                        value={form.maintenanceWindowEnd}
                        onChange={(e) => {
                          setForm(prev => ({ ...prev, maintenanceWindowEnd: e.target.value }));
                          setError(previous => previous === WINDOW_ERROR ? '' : previous);
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                    {invalidWindow && (
                      <p id="create-window-error" role="alert" className="text-xs text-rose-400">
                        Window end time must be after the start time.
                      </p>
                    )}
                  </div>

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

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Service</span>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={!form.title.trim() || !form.maintenanceWindowStart || !form.maintenanceWindowEnd || invalidWindow}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Proceed to Resources</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* ===== STEP 4: RESOURCES ===== */}
            {step === 4 && (
              <div className="space-y-6 animate-fade-in">
                {/* Assign Staff */}
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                      <Users className="w-4 h-4 text-cyan-400" />
                      <span>Assign DC Engineers</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-blue-950 border border-blue-700 text-blue-300">
                        {form.assignedStaffIds.length} Selected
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
                        onClick={assignAllFilteredStaff}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded bg-slate-900 border border-slate-800"
                      >
                        All
                      </button>
                      <button
                        type="button"
                        onClick={clearAssignedStaff}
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
                        return (
                          <button
                            type="button"
                            key={member.id}
                            onClick={() => toggleStaff(member.id)}
                            className={`flex items-center gap-2.5 p-2 rounded-lg text-left transition border ${isAssigned
                              ? 'bg-blue-950/50 border-blue-500/60 text-white shadow-sm'
                              : 'bg-slate-900/40 border-slate-800/80 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                            }`}
                          >
                            <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold transition flex-shrink-0 ${isAssigned ? 'bg-cyan-500 text-black shadow-sm' : 'bg-slate-800 text-slate-300'
                              }`}>
                              {member.avatar || member.fullName.slice(0, 2)}
                            </div>
                            <div className="overflow-hidden flex-1">
                              <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                                <span>{member.fullName}</span>
                                {member.role === 'ADMIN' && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-950/80 border border-amber-800 text-amber-300">
                                    Admin
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">{member.title}</div>
                            </div>
                            {isAssigned && <CheckSquare className="w-4 h-4 text-cyan-400 flex-shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Primary Engineers ({form.primaryStaffIds.length}/2 selected)
                  </div>
                  <p className="text-xs text-slate-400">
                    Select exactly two assigned staff for dual-progress tracking. Every assigned user, including any assigned administrator, completes their own checklist.
                  </p>
                  {form.assignedStaffIds.length ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {staff.filter(member => form.assignedStaffIds.includes(member.id)).map(member => {
                        const selected = form.primaryStaffIds.includes(member.id);
                        return (
                          <label key={member.id} className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2 text-xs text-slate-200">
                            <input
                              type="checkbox"
                              checked={selected}
                              disabled={!selected && form.primaryStaffIds.length >= 2}
                              onChange={() => togglePrimaryStaff(member.id)}
                              className="accent-blue-600"
                            />
                            <span>{member.fullName}{member.role === 'ADMIN' ? ' (Admin)' : ''}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Assign staff above to select Primary Engineers.</p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Assign Project Roles
                  </div>
                  {currentUser?.role === 'ADMIN' ? (
                    form.assignedStaffIds.length ? (
                      <div className="space-y-2">
                        {form.assignedStaffIds.map(id => {
                          const member = staff.find(person => person.id === id);
                          if (!member) return null;
                          return (
                            <div key={id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2">
                              <span className="text-xs text-slate-200 truncate">{member.fullName}</span>
                              <select
                                aria-label={`Project role for ${member.fullName}`}
                                value={applicableRoles.some(role => role.roleKey === form.assignedStaffRoles[String(id)])
                                  ? form.assignedStaffRoles[String(id)]
                                  : defaultProjectRole?.roleKey || ''}
                                onChange={event => setStaffProjectRole(id, event.target.value)}
                                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-cyan-500"
                              >
                                {applicableRoles.map(role => (
                                  <option key={role.roleKey} value={role.roleKey}>{role.name}</option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">{applicableRoles.length ? 'Select engineers above to assign their project roles.' : 'No active roles match this category and service.'}</p>
                    )
                  ) : (
                    <p className="text-xs text-slate-500">Only a Data Center Admin can assign project roles.</p>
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
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={goPrev}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Scope</span>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/30"
                  >
                    <span>Proceed to Review</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* ===== STEP 5: REVIEW & CREATE ===== */}
            {step === 5 && (
              <div className="space-y-6 animate-fade-in">
                <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-900/60 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-300">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">Summary Ready:</span>
                      <span className="font-semibold text-cyan-300">{form.title || 'Untitled Project'}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap">
                      <span>Category: <strong className="text-white">{selectedCategory?.name || form.category}</strong></span>
                      <span>•</span>
                      <span>Service: <strong className="text-white">{allServices[form.service]?.label || form.service}</strong></span>
                      <span>•</span>
                      <span>Type: <strong className="text-white">{currentServiceLabel || currentTypeKey}</strong></span>
                      <span>•</span>
                      <span>Priority: <strong className="text-white">{form.priority}</strong></span>
                      <span>•</span>
                      <span>Status: <strong className="text-white">{form.status}</strong></span>
                      <span>•</span>
                      <span>Staff: <strong className="text-white">{form.assignedStaffIds.length}</strong></span>
                      <span>•</span>
                      <span>Primary: <strong className="text-white">{form.primaryStaffIds.length}/2</strong></span>
                      <span>•</span>
                      <span>Locations: <strong className="text-white">{form.linkedLocationIds.length}</strong></span>
                      <span>•</span>
                      <span>Images: <strong className="text-white">{images.length}</strong></span>
                      <span>•</span>
                      <span>Downtime: <strong className="text-white">{form.expectedDowntimeMinutes}m</strong></span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono hidden lg:block">
                    Code: DCP-{new Date().getFullYear()}-AUTO
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="border-t border-slate-800 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-200">Assigned Engineers</span>
                      <span className="text-[11px] text-slate-400 font-mono">{form.assignedStaffIds.length} selected</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                      {staff.filter(s => form.assignedStaffIds.includes(s.id)).map(member => (
                        <div key={member.id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/40 border border-slate-800/80">
                          <div className="w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold bg-slate-800 text-slate-300">
                            {member.avatar || member.fullName.slice(0, 2)}
                          </div>
                          <span className="text-[10px] font-semibold text-slate-200 truncate">{member.fullName}</span>
                          {form.primaryStaffIds.includes(member.id) && (
                            <span className="text-[10px] font-semibold text-cyan-400">Primary</span>
                          )}
                        </div>
                      ))}
                      {form.assignedStaffIds.length === 0 && (
                        <div className="col-span-full py-2 text-center text-xs text-slate-500">None assigned</div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-200">Linked DC Locations</span>
                      <span className="text-[11px] text-slate-400 font-mono">{form.linkedLocationIds.length} linked</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {locations.filter(l => form.linkedLocationIds.includes(l.id)).map(location => (
                        <div key={location.id} className="p-2 rounded-lg bg-slate-900/40 border border-slate-800/80">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold font-mono text-cyan-300">{location.locationKey || 'N/A'}</span>
                          </div>
                          <div className="text-[10px] text-slate-300 truncate">{location.name}</div>
                          <div className="text-[9px] text-slate-500 font-mono">{location.building} • {location.floor} • {location.room}</div>
                        </div>
                      ))}
                      {form.linkedLocationIds.length === 0 && (
                        <div className="col-span-full py-2 text-center text-xs text-slate-500">None linked</div>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-slate-200">Attached Images</span>
                      <span className="text-[11px] text-slate-400 font-mono">{images.length} images</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {images.length === 0 ? (
                        <div className="col-span-full py-2 text-center text-xs text-slate-500">No images attached</div>
                      ) : (
                        images.map(img => (
                          <div key={img.id} className="aspect-square rounded-lg border border-slate-700 bg-slate-900 overflow-hidden">
                            {imageUploads.find(u => u.id === img.id)?.preview ? (
                              <img src={imageUploads.find(u => u.id === img.id).preview} alt={img.fileName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-slate-800">
                                <Image className="w-5 h-5 text-slate-500" />
                              </div>
                            )}
                            <div className="text-[9px] text-slate-400 p-1 truncate">{img.fileName}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <button
                    type="button"
                    onClick={goPrev}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Resources</span>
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
