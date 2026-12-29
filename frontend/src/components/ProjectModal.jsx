import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Calendar,
  Clock,
  AlertTriangle,
  CheckSquare,
  Layers,
  Plus,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ArrowLeft,
  Search,
  Filter,
  Server,
  Cpu,
  Rocket,
  Network,
  Wifi,
  Cable,
  Wrench,
  Users,
  HardDrive,
  Check,
  Sparkles,
  SlidersHorizontal,
  Info,
  RefreshCw,
  MapPin
} from 'lucide-react';
import {
  projectCategories,
  projectServices,
  projectTypeDetails,
  getTypeKey,
  getCategoryForType,
  getServiceForType
} from './ProjectTypeBadge';
import ServiceManagementModal from './ServiceManagementModal';
import { getLocations, getServices } from '../services/api';

export default function ProjectModal({ isOpen, onClose, onProjectCreated, assets = [], staff = [] }) {
  const { currentUser, isAdmin } = useAuth();
  const safeStaff = Array.isArray(staff) ? staff : [];
  const safeAssets = Array.isArray(assets) ? assets : [];

  // Wizard Step: 1 = Classification, 2 = Scope & Timing, 3 = Resources & Safety
  const [currentStep, setCurrentStep] = useState(1);
  // View mode: 'wizard' or 'all'
  const [viewMode, setViewMode] = useState('wizard');

  const [selectedCategory, setSelectedCategory] = useState('IMPLEMENTATION');
  const [selectedService, setSelectedService] = useState('SERVER');
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [dynamicServices, setDynamicServices] = useState([]);

  const [form, setForm] = useState({
    title: '',
    description: '',
    projectType: 'IMPLEMENTATION_SERVER',
    category: 'IMPLEMENTATION',
    service: 'SERVER',
    priority: 'HIGH',
    status: 'PLANNING',
    maintenanceWindowStart: '',
    maintenanceWindowEnd: '',
    expectedDowntimeMinutes: 0,
    assignedStaffIds: safeStaff.length ? [safeStaff[0].id] : [],
    linkedLocationIds: []
  });

  const [staffSearch, setStaffSearch] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [locationFilterType, setLocationFilterType] = useState('ALL');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locations, setLocations] = useState([]);

  // Update projectType whenever selectedCategory or selectedService changes
  useEffect(() => {
    const typeKey = getTypeKey(selectedCategory, selectedService);
    setForm(prev => ({
      ...prev,
      category: selectedCategory,
      service: selectedService,
      projectType: typeKey
    }));
  }, [selectedCategory, selectedService]);

  // Reset step when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setError('');
      loadLocations();
      loadServices();
    }
  }, [isOpen]);

  const loadLocations = async () => {
    try {
      const res = await getLocations();
      if (res.data?.success) {
        setLocations(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to load locations:', e);
    }
  };

  const loadServices = async () => {
    try {
      const res = await getServices();
      if (res.data?.success) {
        setDynamicServices(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to load services:', e);
    }
  };

  if (!isOpen) return null;

  const currentTypeKey = getTypeKey(selectedCategory, selectedService);
  const currentTypeDetail = projectTypeDetails[currentTypeKey] || projectTypeDetails.IMPLEMENTATION_SERVER || {};
  const currentCategoryDetail = projectCategories[selectedCategory] || projectCategories.IMPLEMENTATION;

  const handleCategorySelect = (categoryKey) => {
    setSelectedCategory(categoryKey);
  };

  const handleServiceSelect = (serviceKey) => {
    setSelectedService(serviceKey);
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

  const selectAllStaff = () => {
    setForm(prev => ({
      ...prev,
      assignedStaffIds: safeStaff.map(s => s.id)
    }));
  };

  const clearAllStaff = () => {
    setForm(prev => ({
      ...prev,
      assignedStaffIds: []
    }));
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

  const selectAllLocation = () => {
    setForm(prev => ({
      ...prev,
      linkedLocationIds: locations.map(l => l.id)
    }));
  };

  const clearAllLocation = () => {
    setForm(prev => ({
      ...prev,
      linkedLocationIds: []
    }));
  };

  // Filtered staff based on search query
  const filteredStaff = safeStaff.filter(member => {
    if (!staffSearch.trim()) return true;
    const q = staffSearch.toLowerCase();
    return (
      member.fullName?.toLowerCase().includes(q) ||
      member.title?.toLowerCase().includes(q) ||
      member.email?.toLowerCase().includes(q) ||
      member.role?.toLowerCase().includes(q)
    );
  });

  // Filtered locations based on search query
  const filteredLocations = locations.filter(location => {
    if (!locationSearch.trim()) return true;
    const q = locationSearch.toLowerCase();
    return (
      location.name?.toLowerCase().includes(q) ||
      location.locationKey?.toLowerCase().includes(q) ||
      location.building?.toLowerCase().includes(q) ||
      location.floor?.toLowerCase().includes(q) ||
      location.room?.toLowerCase().includes(q) ||
      location.rack?.toLowerCase().includes(q)
    );
  });

  const windowDurationText = (() => {
    if (!form.maintenanceWindowStart || !form.maintenanceWindowEnd) return null;
    const start = new Date(form.maintenanceWindowStart).getTime();
    const end = new Date(form.maintenanceWindowEnd).getTime();
    if (isNaN(start) || isNaN(end)) return null;
    if (end <= start) return 'Warning: End time must be after Start time';
    const diffMinutes = Math.round((end - start) / (1000 * 60));
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    if (hours === 0) return `Duration: ${mins} mins`;
    if (mins === 0) return `Duration: ${hours} hour${hours > 1 ? 's' : ''}`;
    return `Duration: ${hours}h ${mins}m`;
  })();

  // Fill suggested title from project type detail
  const applySuggestedTitle = () => {
    if (currentTypeDetail.placeholder) {
      // Remove 'e.g. ' prefix if present
      const clean = currentTypeDetail.placeholder.replace(/^e\.g\.\s*/i, '');
      setForm(prev => ({ ...prev, title: clean }));
    }
  };

  const handleNextStep = () => {
    setError('');
    if (currentStep === 1) {
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!form.title.trim()) {
        setError('Please enter a Project Title before proceeding to Resources.');
        return;
      }
      if (!form.maintenanceWindowStart || !form.maintenanceWindowEnd) {
        setError('Please fill in both Scheduled Maintenance Window Start and End times before proceeding.');
        return;
      }
      const start = new Date(form.maintenanceWindowStart).getTime();
      const end = new Date(form.maintenanceWindowEnd).getTime();
      if (isNaN(start) || isNaN(end) || end <= start) {
        setError('Scheduled Maintenance Window End time must be after Start time.');
        return;
      }
      setCurrentStep(3);
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');

    if (!form.title.trim()) {
      setError('Please provide a project title');
      setCurrentStep(2);
      return;
    }

    try {
      setLoading(true);
      await onProjectCreated({
        ...form,
        category: selectedCategory,
        service: selectedService,
        projectType: getTypeKey(selectedCategory, selectedService)
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { num: 1, title: 'Work Order Type', subtitle: 'Category & Service' },
    { num: 2, title: 'Scope & Timeline', subtitle: 'Title, Priority & Schedule' },
    { num: 3, title: 'Team & Staff', subtitle: 'Staff & Safety' }
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm overflow-hidden">
        <div className="bg-[#0E1526] border border-slate-800 rounded-2xl w-full max-w-4xl h-[92vh] max-h-[850px] flex flex-col shadow-2xl shadow-black/80 overflow-hidden relative">

        {/* Top Header */}
        <div className="px-6 py-3.5 border-b border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-inner">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">Create Data Center Project / Work Order</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800/80 text-cyan-300 border border-slate-700">
                  DCP-{new Date().getFullYear()}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Standardized enterprise workflow for server, network, and facility change operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle (Wizard vs All-in-one) */}
            <div className="hidden sm:flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('wizard')}
                className={`px-2.5 py-1 rounded-md font-medium transition ${viewMode === 'wizard'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                  }`}
              >
                Guided Stepper
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`px-2.5 py-1 rounded-md font-medium transition ${viewMode === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                  }`}
              >
                All Sections
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stepper Navigation Bar (in wizard mode) */}
        {viewMode === 'wizard' && (
          <div className="px-6 py-3 bg-[#0D1424] border-b border-slate-800/80 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3 w-full">
              {steps.map((step, idx) => {
                const isActive = currentStep === step.num;
                const isCompleted = currentStep > step.num;
                return (
                  <React.Fragment key={step.num}>
                    <button
                      type="button"
                      onClick={() => {
                        // Allow direct jumping between steps
                        if (step.num === 3 && !form.title.trim()) {
                          setError('Please fill in the project title before going to Resources.');
                          return;
                        }
                        setError('');
                        setCurrentStep(step.num);
                      }}
                      className={`flex items-center gap-2.5 text-left transition px-3 py-1.5 rounded-xl border ${isActive
                          ? 'border-cyan-500/60 bg-cyan-950/30 text-white ring-1 ring-cyan-500/30'
                          : isCompleted
                            ? 'border-emerald-800/50 bg-emerald-950/20 text-slate-300 hover:bg-slate-900'
                            : 'border-slate-800/60 bg-slate-900/40 text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                        }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold transition ${isActive
                            ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/30'
                            : isCompleted
                              ? 'bg-emerald-500 text-black'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isCompleted ? <Check className="w-3.5 h-3.5" /> : step.num}
                      </div>
                      <div className="hidden md:block">
                        <div className="text-xs font-semibold leading-tight">{step.title}</div>
                        <div className="text-[10px] text-slate-400 leading-none">{step.subtitle}</div>
                      </div>
                    </button>

                    {idx < steps.length - 1 && (
                      <div className="flex-1 hidden sm:block h-[2px] bg-slate-800 relative">
                        <div
                          className={`h-full transition-all duration-300 ${currentStep > step.num ? 'bg-emerald-500/70' : 'bg-transparent'
                            }`}
                        />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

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

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* ================= STEP 1: CLASSIFICATION ================= */}
          {(viewMode === 'all' || currentStep === 1) && (
            <div className="space-y-5 animate-fade-in">
              {/* Category Selection */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center justify-center text-[10px] font-mono font-bold">
                      1
                    </span>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Step 1: Select Work Order Category
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400">High-level operational objective</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {Object.entries(projectCategories).map(([key, cat]) => {
                    const Icon = cat.icon;
                    const isSelected = selectedCategory === key;
                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => handleCategorySelect(key)}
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

              {/* Infrastructure Service Selection */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/40 flex items-center justify-center text-[10px] font-mono font-bold">
                      2
                    </span>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Target Infrastructure Service in {currentCategoryDetail.label}
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium text-cyan-400">
                    {selectedCategory === 'IMPLEMENTATION' && 'New Deployment Workflows'}
                    {selectedCategory === 'UPGRADATION' && 'Scale & Upgrade Workflows'}
                    {selectedCategory === 'MAINTENANCE' && 'Routine & Health Check Workflows'}
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setIsServiceModalOpen(true)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[9px] font-semibold text-cyan-400 hover:bg-white/10 hover:text-cyan-300 transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Manage Services</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {/* Merge static projectServices with dynamically loaded services */}
                  {(() => {
                    const dynamicServiceMap = {};
                    dynamicServices.forEach((s) => {
                      dynamicServiceMap[s.service_key] = {
                        icon: s.icon,
                        label: s.name,
                        desc: s.description || '',
                      };
                    });
                    const allServices = { ...projectServices, ...dynamicServiceMap };
                    return Object.entries(allServices).map(([serviceKey, service]) => {
                      const typeKey = getTypeKey(selectedCategory, serviceKey);
                      const details = projectTypeDetails[typeKey] || {};
                      const Icon = service.icon;
                      const isSelected = selectedService === serviceKey;

                      return (
                        <button
                          type="button"
                          key={serviceKey}
                          onClick={() => handleServiceSelect(serviceKey)}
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
                              {details.label || `${service.label} ${currentCategoryDetail.shortLabel}`}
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

              {/* Work Order Preview Card */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-inner">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-white">Work Order Selected:</span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-950/80 border border-blue-700 text-blue-300 font-bold text-[11px]">
                        {currentCategoryDetail.label}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                      <span className="px-2 py-0.5 rounded-md bg-cyan-950/80 border border-cyan-700 text-cyan-300 font-bold text-[11px]">
                        {currentTypeDetail.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {currentTypeDetail.desc || 'Standardized procedure and verification checklist will be loaded.'}
                    </p>
                  </div>
                </div>

                {viewMode === 'wizard' && (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="self-end sm:self-auto flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/30 whitespace-nowrap"
                  >
                    <span>Proceed to Scope</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ================= STEP 2: SCOPE & TIMELINE ================= */}
          {(viewMode === 'all' || currentStep === 2) && (
            <div className="space-y-5 animate-fade-in">
              {viewMode === 'all' && (
                <div className="pt-2 border-t border-slate-800">
                  <span className="w-5 h-5 rounded-md bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 inline-flex items-center justify-center text-[10px] font-mono font-bold mr-2">
                    3
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Step 2: Project Scope & Maintenance Schedule
                  </span>
                </div>
              )}

              {/* Title & Suggested Template Button */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <span>Project Title / Change Summary *</span>
                  </label>
                  {currentTypeDetail.placeholder && (
                    <button
                      type="button"
                      onClick={applySuggestedTitle}
                      className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Use suggested title template</span>
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={currentTypeDetail.placeholder || "e.g. Cisco Nexus Leaf Switch OS 10.3 Upgrade or Dell R750 Cluster Deployment"}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition placeholder:text-slate-500"
                />
              </div>

              {/* Detailed Scope */}
              <div>
                <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Detailed Scope & Technical Execution Plan
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={currentTypeDetail.scopePlaceholder || "Outline technical objectives, affected services, rack locations, and safety steps..."}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs leading-relaxed focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition placeholder:text-slate-500 resize-none"
                />
              </div>

              {/* Priority Selector (Visual 4 Cards) */}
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
                        onClick={() => setForm({ ...form, priority: p.val })}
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

              {/* Status & Expected Downtime */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Initial Status */}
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
                          onClick={() => setForm({ ...form, status: st.val })}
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

                {/* Expected Downtime */}
                <div>
                  <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Expected Downtime (Minutes)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      value={form.expectedDowntimeMinutes}
                      onChange={(e) => setForm({ ...form, expectedDowntimeMinutes: e.target.value })}
                      className="w-28 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono text-center focus:outline-none focus:border-cyan-500"
                      placeholder="0"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[0, 15, 30, 60].map(mins => (
                        <button
                          type="button"
                          key={mins}
                          onClick={() => setForm({ ...form, expectedDowntimeMinutes: mins })}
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

              {/* Maintenance Schedule Window */}
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-semibold text-white">Scheduled Maintenance Window <span className="text-rose-400 text-[10px] font-normal">(Required)</span></span>
                  </div>
                  {windowDurationText && (
                    <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border ${windowDurationText.startsWith('Warning')
                        ? 'bg-rose-950/80 border-rose-800 text-rose-300'
                        : 'bg-cyan-950/80 border-cyan-800 text-cyan-300'
                      }`}>
                      {windowDurationText}
                    </span>
                  )}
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
                      onChange={(e) => setForm({ ...form, maintenanceWindowStart: e.target.value })}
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
                      onChange={(e) => setForm({ ...form, maintenanceWindowEnd: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {viewMode === 'wizard' && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-xs font-semibold transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Classification</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md shadow-blue-600/30"
                  >
                    <span>Proceed to Team & DC Assets</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= STEP 3: RESOURCES & SAFETY ================= */}
          {(viewMode === 'all' || currentStep === 3) && (
            <div className="space-y-5 animate-fade-in">
              {viewMode === 'all' && (
                <div className="pt-2 border-t border-slate-800">
                  <span className="w-5 h-5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 inline-flex items-center justify-center text-[10px] font-mono font-bold mr-2">
                    4
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Step 3: Engineering Personnel, DC Assets & Safety Contingency
                  </span>
                </div>
              )}

              {/* Assign DC Staff Members */}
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
                      onClick={selectAllStaff}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded bg-slate-900 border border-slate-800"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={clearAllStaff}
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

              {/* Link Affected DC Locations */}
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

                    <select
                      value={locationFilterType}
                      onChange={(e) => setLocationFilterType(e.target.value)}
                      className="px-2 py-1 bg-slate-900 border border-slate-700 rounded-lg text-white text-[11px] focus:outline-none focus:border-cyan-500"
                    >
                      <option value="ALL">All Locations</option>
                    </select>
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

              {/* Dossier Review Card before submitting */}
              <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-900/60 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-300">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">Summary Ready:</span>
                    <span className="font-semibold text-cyan-300">{form.title || 'Untitled Project'}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap">
                    <span>Priority: <strong className="text-white">{form.priority}</strong></span>
                    <span>•</span>
                    <span>Staff: <strong className="text-white">{form.assignedStaffIds.length}</strong></span>
                    <span>•</span>
                    <span>Locations: <strong className="text-white">{form.linkedLocationIds.length}</strong></span>
                    <span>•</span>
                    <span>Downtime: <strong className="text-white">{form.expectedDowntimeMinutes}m</strong></span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 font-mono hidden lg:block">
                  Code: DCP-{new Date().getFullYear()}-AUTO
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Bottom Sticky Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <div className="text-xs text-slate-400 hidden sm:flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            <span>
              {viewMode === 'wizard' ? (
                <>Step <strong>{currentStep}</strong> of <strong>3</strong> • {steps[currentStep - 1]?.title}</>
              ) : (
                <>All Sections Mode Active</>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              Cancel
            </button>

            {viewMode === 'wizard' && currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep(prev => prev - 1)}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 transition flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
            )}

            {viewMode === 'wizard' && currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition flex items-center gap-1.5"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="px-6 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-cyan-600/30 transition disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? (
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
            )}
          </div>
        </div>

      </div>
    </div>

    <ServiceManagementModal
      isOpen={isServiceModalOpen}
      onClose={() => setIsServiceModalOpen(false)}
      onServicesChanged={() => {
        loadServices();
      }}
    />
    </>
  );
}
