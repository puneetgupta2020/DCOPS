import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Plus,
  Trash2,
  Edit3,
  Save,
  Rocket,
  Cpu,
  Wrench,
  Server,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Search,
  Network,
  Wifi,
  Cable,
  Shield,
  Database,
  Layers,
  KeyRound,
  Terminal,
  GitBranch,
  Cloud,
  Lock,
  Monitor,
  BarChart,
  TrendingUp,
  HardDrive,
  Mic,
  Bot,
  CircuitBoard,
  ServerCog,
  GitMerge,
  RefreshCw,
  AlertCircle,
  Antenna,
  Hourglass,
  PieChart,
  LayoutGrid,
  Type,
  Command,
  Code,
  FileCode,
  ClipboardList,
  Users2,
  ShieldCheck,
  Image,
  CloudUpload,
  FileText,
  X,
  Save as SaveIcon
} from 'lucide-react';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getServices,
  createService,
  updateService,
  deleteService,
  getChecklistTemplateConfigs,
  createChecklistTemplateConfig,
  updateChecklistTemplateConfig,
  deleteChecklistTemplateConfig,
  getLocations,
  createLocation,
  updateLocation,
  deleteLocation,
  getRoles,
  createRole,
  updateRole,
  deactivateRole
} from '../services/api';

const ICON_MAP = {
  Server,
  Rocket,
  Cpu,
  Wrench,
  MapPin,
  Network,
  Wifi,
  Cable,
  Shield,
  Database,
  Layers,
  KeyRound,
  Terminal,
  GitBranch,
  Cloud,
  Lock,
  Monitor,
  BarChart,
  TrendingUp,
  HardDrive,
  Mic,
  Bot,
  CircuitBoard,
  ServerCog,
  GitMerge,
  RefreshCw,
  AlertCircle,
  Antenna,
  Hourglass,
  PieChart,
  LayoutGrid,
  Type,
  Command,
  Code,
  FileCode,
  ClipboardList,
  Users2,
  ShieldCheck
};

const iconOptions = [
  { key: 'Server', label: 'Server', Icon: Server },
  { key: 'Network', label: 'Network', Icon: Network },
  { key: 'Database', label: 'Database', Icon: Database },
  { key: 'Cloud', label: 'Cloud', Icon: Cloud },
  { key: 'Rocket', label: 'Application', Icon: Rocket },
  { key: 'Cpu', label: 'Compute / CPU', Icon: Cpu },
  { key: 'HardDrive', label: 'Storage / Disk', Icon: HardDrive },
  { key: 'Wifi', label: 'Wireless', Icon: Wifi },
  { key: 'Cable', label: 'Cabling / Fiber', Icon: Cable },
  { key: 'Layers', label: 'Network Switch', Icon: Layers },
  { key: 'Antenna', label: 'RF / Antenna', Icon: Antenna },
  { key: 'Monitor', label: 'Monitoring', Icon: Monitor },
  { key: 'BarChart', label: 'Analytics', Icon: BarChart },
  { key: 'PieChart', label: 'Reports', Icon: PieChart },
  { key: 'Lock', label: 'Security', Icon: Lock },
  { key: 'Shield', label: 'Firewall / Shield', Icon: Shield },
  { key: 'ShieldCheck', label: 'Compliance', Icon: ShieldCheck },
  { key: 'Wrench', label: 'Maintenance', Icon: Wrench },
  { key: 'CircuitBoard', label: 'Hardware', Icon: CircuitBoard },
  { key: 'ServerCog', label: 'Server Mgmt', Icon: ServerCog },
  { key: 'Terminal', label: 'CLI / Terminal', Icon: Terminal },
  { key: 'Code', label: 'Code / Script', Icon: Code },
  { key: 'FileCode', label: 'Config File', Icon: FileCode },
  { key: 'GitBranch', label: 'Git Branch', Icon: GitBranch },
  { key: 'GitMerge', label: 'CI / CD', Icon: GitMerge },
  { key: 'RefreshCw', label: 'Refresh / Update', Icon: RefreshCw },
  { key: 'AlertCircle', label: 'Alert / Warning', Icon: AlertCircle },
  { key: 'AlertTriangle', label: 'Alert Triangle', Icon: AlertTriangle },
  { key: 'Mic', label: 'Logs / Audio', Icon: Mic },
  { key: 'Bot', label: 'Automation / Bot', Icon: Bot },
  { key: 'Hourglass', label: 'Timer / SLA', Icon: Hourglass },
  { key: 'LayoutGrid', label: 'Rack Layout', Icon: LayoutGrid },
  { key: 'Type', label: 'Type / Font', Icon: Type },
  { key: 'Command', label: 'Command Line', Icon: Command },
  { key: 'ClipboardList', label: 'Checklist', Icon: ClipboardList },
  { key: 'Users2', label: 'Users / Team', Icon: Users2 },
  { key: 'MapPin', label: 'Location / MapPin', Icon: MapPin },
  { key: 'KeyRound', label: 'Key / Access', Icon: KeyRound },
  { key: 'TrendingUp', label: 'Performance', Icon: TrendingUp },
  { key: 'CheckCircle2', label: 'Success / Check', Icon: CheckCircle2 }
];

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

const ROLE_CAPABILITIES = [
  { key: 'view_assigned_projects', label: 'View assigned projects' },
  { key: 'complete_checklist_and_notes', label: 'Complete checklist steps and add notes' },
  { key: 'add_checklist_steps', label: 'Add checklist steps' },
  { key: 'change_project_status', label: 'Change project status' },
  { key: 'upload_project_documents', label: 'Upload project documents' }
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState('categories');

  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [checklistTemplates, setChecklistTemplates] = useState([]);
  const [locations, setLocations] = useState([]);
  const [roles, setRoles] = useState([]);
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    categoryKeys: [],
    serviceKeys: [],
    permissions: ['view_assigned_projects']
  });
  const [editingRoleId, setEditingRoleId] = useState(null);

  const [catForm, setCatForm] = useState({
    name: '',
    shortLabel: '',
    codePrefix: '',
    badge: '',
    service: '',
    category: '',
    icon: 'Server'
  });
  const [svcForm, setSvcForm] = useState({
    name: '',
    service_key: '',
    description: '',
    icon: 'Server'
  });
  const [locForm, setLocForm] = useState({
    name: '',
    locationKey: '',
    building: '',
    floor: '',
    room: '',
    rack: '',
    color: 'blue',
    icon: 'MapPin'
  });

  const [editingId, setEditingId] = useState(null);
  const [editingType, setEditingType] = useState(null);
  const [editingChecklistId, setEditingChecklistId] = useState(null);
  const [checklistForm, setChecklistForm] = useState({
    categoryKey: '',
    serviceKey: '',
    stepNumber: '1',
    stage: 'PRE_CHECKS',
    taskDescription: '',
    assigneeRole: 'LEAD'
  });
  const [checklistCategoryFilter, setChecklistCategoryFilter] = useState('ALL');
  const [checklistServiceFilter, setChecklistServiceFilter] = useState('ALL');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const colorOptions = ['blue', 'purple', 'emerald', 'amber', 'rose', 'cyan', 'slate', 'indigo', 'fuchsia'];
  const visibleChecklistTemplates = checklistTemplates.filter(template =>
    (checklistCategoryFilter === 'ALL' || template.categoryKey === checklistCategoryFilter || (!template.categoryKey && template.projectType))
    && (checklistServiceFilter === 'ALL' || (template.serviceKey || '') === checklistServiceFilter)
  );

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [catRes, svcRes, locRes, checklistRes] = await Promise.all([
        getCategories(),
        getServices(),
        getLocations(),
        getChecklistTemplateConfigs()
      ]);
      const rolesRes = await getRoles(true);
      if (catRes.data?.success) setCategories(catRes.data.data || []);
      if (svcRes.data?.success) setServices(svcRes.data.data || []);
      if (locRes.data?.success) setLocations(locRes.data.data || []);
      if (checklistRes.data?.success) setChecklistTemplates(checklistRes.data.data || []);
      if (rolesRes.data?.success) setRoles(rolesRes.data.data || []);
    } catch (e) {
      console.error('Failed to load settings data:', e);
      setError(e.response?.data?.message || e.message || 'Failed to load settings data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createCategory({
        name: catForm.name,
        shortLabel: catForm.shortLabel,
        codePrefix: catForm.codePrefix,
        badge: catForm.badge,
        service: catForm.service || null,
        category: catForm.category || null,
        icon: catForm.icon
      });
      if (res.data?.success) {
        setSuccess('Category created successfully');
        setCatForm({ name: '', shortLabel: '', codePrefix: '', badge: '', service: '', category: '', icon: 'Server' });
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create category');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await updateCategory(editingId, {
        name: catForm.name,
        shortLabel: catForm.shortLabel,
        codePrefix: catForm.codePrefix,
        badge: catForm.badge,
        service: catForm.service || null,
        category: catForm.category || null,
        icon: catForm.icon
      });
      if (res.data?.success) {
        setSuccess('Category updated successfully');
        setEditingId(null);
        setCatForm({ name: '', shortLabel: '', codePrefix: '', badge: '', service: '', category: '', icon: 'Server' });
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update category');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    setError('');
    try {
      await deleteCategory(id);
      setSuccess('Category deleted');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete category');
    }
  };

  const handleEditCategory = (cat) => {
    setEditingId(cat.id);
    setEditingType('category');
    setCatForm({
      name: cat.name || '',
      shortLabel: cat.shortLabel || '',
      codePrefix: cat.codePrefix || '',
      badge: cat.badge || '',
      service: cat.service || '',
      category: cat.category || '',
      icon: cat.icon || 'Server'
    });
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createService({
        name: svcForm.name,
        service_key: svcForm.service_key,
        description: svcForm.description,
        icon: svcForm.icon
      });
      if (res.data?.success) {
        setSuccess('Service created successfully');
        setSvcForm({ name: '', service_key: '', description: '', icon: 'Server' });
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create service');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateService = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await updateService(editingId, {
        name: svcForm.name,
        service_key: svcForm.service_key,
        description: svcForm.description,
        icon: svcForm.icon
      });
      if (res.data?.success) {
        setSuccess('Service updated successfully');
        setEditingId(null);
        setSvcForm({ name: '', service_key: '', description: '', icon: 'Server' });
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update service');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteService = async (id) => {
    if (!window.confirm('Delete this service?')) return;
    setError('');
    try {
      await deleteService(id);
      setSuccess('Service deleted');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete service');
    }
  };

  const handleEditService = (svc) => {
    setEditingId(svc.id);
    setEditingType('service');
    setSvcForm({
      name: svc.name || '',
      service_key: svc.service_key || '',
      description: svc.description || '',
      icon: svc.icon || 'Server'
    });
  };

  const resetChecklistForm = () => {
    setEditingChecklistId(null);
    setChecklistForm({
      categoryKey: '',
      serviceKey: '',
      stepNumber: '1',
      stage: 'PRE_CHECKS',
      taskDescription: '',
      assigneeRole: 'LEAD'
    });
  };

  const handleSaveChecklistTemplate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const payload = {
        ...checklistForm,
        stepNumber: Number(checklistForm.stepNumber),
        serviceKey: checklistForm.serviceKey || null
      };
      if (editingChecklistId) {
        await updateChecklistTemplateConfig(editingChecklistId, payload);
      } else {
        await createChecklistTemplateConfig(payload);
      }
      setSuccess(editingChecklistId ? 'Checklist step updated.' : 'Checklist step created.');
      resetChecklistForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save checklist step.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditChecklistTemplate = (template) => {
    setEditingChecklistId(template.id);
    setChecklistForm({
      categoryKey: template.categoryKey || '',
      serviceKey: template.serviceKey || '',
      stepNumber: String(template.stepNumber),
      stage: template.stage,
      taskDescription: template.taskDescription,
      assigneeRole: template.assigneeRole || 'LEAD'
    });
    setActiveTab('checklists');
    // Scroll to top to show the edit form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteChecklistTemplate = async (template) => {
    const scope = template.serviceName || 'all services';
    if (!window.confirm(`Delete step ${template.stepNumber} for ${template.categoryName || template.categoryKey} / ${scope}?`)) return;
    setError('');
    setSuccess('');
    try {
      await deleteChecklistTemplateConfig(template.id);
      setSuccess('Checklist step deleted.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete checklist step.');
    }
  };

  const handleCreateLocation = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await createLocation({
        name: locForm.name,
        locationKey: locForm.locationKey,
        building: locForm.building,
        floor: locForm.floor,
        room: locForm.room,
        rack: locForm.rack,
        color: locForm.color,
        icon: locForm.icon
      });
      if (res.data?.success) {
        setSuccess('Location created successfully');
        setLocForm({ name: '', locationKey: '', building: '', floor: '', room: '', rack: '', color: 'blue', icon: 'MapPin' });
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to create location');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateLocation = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await updateLocation(editingId, {
        name: locForm.name,
        locationKey: locForm.locationKey,
        building: locForm.building,
        floor: locForm.floor,
        room: locForm.room,
        rack: locForm.rack,
        color: locForm.color,
        icon: locForm.icon
      });
      if (res.data?.success) {
        setSuccess('Location updated successfully');
        setEditingId(null);
        setLocForm({ name: '', locationKey: '', building: '', floor: '', room: '', rack: '', color: 'blue', icon: 'MapPin' });
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update location');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLocation = async (id) => {
    if (!window.confirm('Delete this location?')) return;
    setError('');
    try {
      await deleteLocation(id);
      setSuccess('Location deleted');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete location');
    }
  };

  const handleEditLocation = (loc) => {
    setEditingId(loc.id);
    setEditingType('location');
    setLocForm({
      name: loc.name || '',
      locationKey: loc.locationKey || '',
      building: loc.building || '',
      floor: loc.floor || '',
      room: loc.room || '',
      rack: loc.rack || '',
      color: loc.color || 'blue',
      icon: loc.icon || 'MapPin'
    });
  };

  const resetRoleForm = () => {
    setEditingRoleId(null);
    setRoleForm({
      name: '',
      description: '',
      categoryKeys: [],
      serviceKeys: [],
      permissions: ['view_assigned_projects']
    });
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const save = editingRoleId ? updateRole(editingRoleId, roleForm) : createRole(roleForm);
      await save;
      setSuccess(editingRoleId ? 'Role updated successfully.' : 'Role created successfully.');
      resetRoleForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save role.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditRole = (role) => {
    setEditingRoleId(role.id);
    setRoleForm({
      name: role.name,
      description: role.description || '',
      categoryKeys: role.categoryKeys || [],
      serviceKeys: role.serviceKeys || [],
      permissions: role.permissions || ['view_assigned_projects']
    });
    setActiveTab('roles');
  };

  const handleDeactivateRole = async (role) => {
    if (!window.confirm(`Deactivate the "${role.name}" role?`)) return;
    setError('');
    setSuccess('');
    try {
      await deactivateRole(role.id);
      setSuccess('Role deactivated.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to deactivate role.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-[#0a0f1b]">
        <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 h-full bg-[#0a0f1b]">
      <div className="flex h-full">
        {/* Sidebar */}
        <div className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col">
          <div className="p-6 flex items-center gap-3 border-b border-slate-800">
            <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight">DC Settings</h2>
              <p className="text-[10px] text-slate-500 font-mono">System Configuration</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-1">
            {[
              { id: 'categories', label: 'Categories', icon: Database, desc: 'Work order categories & types' },
              { id: 'services', label: 'Services', icon: Cpu, desc: 'Infrastructure service definitions' },
              { id: 'checklists', label: 'Checklist Templates', icon: ClipboardList, desc: 'Category and service work steps' },
              { id: 'locations', label: 'Locations', icon: MapPin, desc: 'Data center sites, buildings, rooms' },
              { id: 'roles', label: 'Roles', icon: ShieldCheck, desc: 'Project access and capabilities' }
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition border ${isActive
                    ? 'border-cyan-500/60 bg-cyan-950/30 text-white ring-1 ring-cyan-500/30'
                    : 'border-transparent bg-slate-900/40 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  {React.createElement(tab.icon, { className: 'w-4 h-4 flex-shrink-0' })}
                  <div className="flex flex-col">
                    <div className="text-xs font-semibold">{tab.label}</div>
                    <div className="text-[9px] text-slate-500">{tab.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-slate-800">
            <button
              type="button"
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-left border border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white hover:bg-slate-800 transition font-medium text-xs"
            >
              <X className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 h-full flex flex-col overflow-hidden">
          <div className="h-16 border-b border-slate-800 bg-slate-900 flex items-center justify-between px-6 flex-shrink-0">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-bold text-white tracking-tight">{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Management</h2>
              <p className="text-[11px] text-slate-400 font-mono">Configure system reference data</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (activeTab === 'roles') resetRoleForm();
                  else if (activeTab === 'checklists') {
                    resetChecklistForm();
                    // Scroll to top to show the form
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                  else {
                    setEditingId(null);
                    setEditingType(null);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition border ${(activeTab === 'roles' ? editingRoleId : activeTab === 'checklists' ? editingChecklistId : editingId) ? 'bg-cyan-950/30 border-cyan-500/50 text-cyan-300 hover:bg-cyan-950/50' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'}`}
              >
                {(activeTab === 'roles' ? editingRoleId : activeTab === 'checklists' ? editingChecklistId : editingId) ? 'Cancel Edit' : 'Add New'}
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 bg-[#0a0f1b]">
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2 shadow-lg">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2 shadow-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* ===== CATEGORIES TAB ===== */}
            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">
                    {editingId ? 'Edit Category' : 'Add Category'}
                  </h3>
                  <form onSubmit={editingId ? handleUpdateCategory : handleCreateCategory} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Name</label>
                        <input
                          type="text"
                          value={catForm.name}
                          onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. Implementation Project"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Category Type</label>
                        <select
                          value={catForm.category}
                          onChange={(e) => setCatForm({ ...catForm, category: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="">Not specified (optional)</option>
                          <option value="IMPLEMENTATION">Implementation</option>
                          <option value="UPGRADATION">Upgradation</option>
                          <option value="MAINTENANCE">Maintenance</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Short Label</label>
                        <input
                          type="text"
                          value={catForm.shortLabel}
                          onChange={(e) => setCatForm({ ...catForm, shortLabel: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. Impl"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Service (optional)</label>
                        <select
                          value={catForm.service}
                          onChange={(e) => setCatForm({ ...catForm, service: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="">Not specified</option>
                          {services.map((service) => (
                            <option key={service.id} value={service.serviceKey}>{service.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Code Prefix</label>
                        <input
                          type="text"
                          value={catForm.codePrefix}
                          onChange={(e) => setCatForm({ ...catForm, codePrefix: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. PROJ"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Badge</label>
                        <input
                          type="text"
                          value={catForm.badge}
                          onChange={(e) => setCatForm({ ...catForm, badge: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. New Deployment"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Icon</label>
                        <select
                          value={catForm.icon}
                          onChange={(e) => setCatForm({ ...catForm, icon: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          {iconOptions.map(o => (
                            <option key={o.key} value={o.key}>{o.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition shadow-md shadow-blue-600/30"
                    >
                      {saving ? 'Saving...' : editingId ? 'Update Category' : 'Create Category'}
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">Existing Categories</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800">
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Name</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Type</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Service</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Badge</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categories.map(cat => (
                          <tr key={cat.id} className="border-b border-slate-800/50 hover:bg-slate-900/30">
                            <td className="py-3 text-slate-200">{cat.name}</td>
                            <td className="py-3 text-slate-400">{cat.category || '—'}</td>
                            <td className="py-3 text-slate-400">{cat.service || '—'}</td>
                            <td className="py-3 text-slate-400">{cat.badge}</td>
                            <td className="py-3 text-right flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditCategory(cat)}
                                className="px-2 py-1 rounded text-[10px] text-cyan-400 hover:bg-cyan-950/20 border border-cyan-900/30"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCategory(cat.id)}
                                className="px-2 py-1 rounded text-[10px] text-rose-400 hover:bg-rose-950/20 border border-rose-900/30"
                              >
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                        {categories.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-xs text-slate-500">No categories found</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ===== SERVICES TAB ===== */}
            {activeTab === 'services' && (
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">
                    {editingId ? 'Edit Service' : 'Add Service'}
                  </h3>
                  <form onSubmit={editingId ? handleUpdateService : handleCreateService} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Service Name</label>
                        <input
                          type="text"
                          value={svcForm.name}
                          onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. Server"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Service Key</label>
                        <input
                          type="text"
                          value={svcForm.service_key}
                          onChange={(e) => setSvcForm({ ...svcForm, service_key: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. SERVER"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">Description</label>
                      <textarea
                        rows={2}
                        value={svcForm.description}
                        onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        placeholder="Service description..."
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">Icon</label>
                      <select
                        value={svcForm.icon}
                        onChange={(e) => setSvcForm({ ...svcForm, icon: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                      >
                        {iconOptions.map(o => (
                          <option key={o.key} value={o.key}>{o.label}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition shadow-md shadow-blue-600/30"
                    >
                      {saving ? 'Saving...' : editingId ? 'Update Service' : 'Create Service'}
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">Existing Services</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800">
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Name</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Key</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Icon</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.map(svc => (
                          <tr key={svc.id} className="border-b border-slate-800/50 hover:bg-slate-900/30">
                            <td className="py-3 text-slate-200">{svc.name}</td>
                            <td className="py-3 text-slate-400 font-mono">{svc.service_key}</td>
                            <td className="py-3 text-slate-400">{svc.icon}</td>
                            <td className="py-3 text-right flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditService(svc)}
                                className="px-2 py-1 rounded text-[10px] text-cyan-400 hover:bg-cyan-950/20 border border-cyan-900/30"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteService(svc.id)}
                                className="px-2 py-1 rounded text-[10px] text-rose-400 hover:bg-rose-950/20 border border-rose-900/30"
                              >
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                        {services.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-xs text-slate-500">No services found</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ===== CHECKLIST TEMPLATE TAB ===== */}
            {activeTab === 'checklists' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-cyan-900/50 bg-cyan-950/20 p-4">
                  <p className="text-xs leading-relaxed text-cyan-100/80">
                    These steps apply to new projects. A category-and-service checklist replaces the defaults;
                    otherwise a category-wide checklist is used, followed by existing project-type defaults.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">
                    {editingChecklistId ? 'Edit Checklist Step' : 'Add Checklist Step'}
                  </h3>
                  <form onSubmit={handleSaveChecklistTemplate} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Category</span>
                        <select
                          required
                          value={checklistForm.categoryKey}
                          onChange={(e) => setChecklistForm({ ...checklistForm, categoryKey: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="">Select category</option>
                          {categories.map(category => (
                            <option key={category.categoryKey} value={category.categoryKey}>{category.name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Service scope</span>
                        <select
                          value={checklistForm.serviceKey}
                          onChange={(e) => setChecklistForm({ ...checklistForm, serviceKey: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="">All services (category-wide)</option>
                          {services.map(service => {
                            const serviceKey = service.serviceKey || service.service_key;
                            return <option key={serviceKey} value={serviceKey}>{service.name}</option>;
                          })}
                        </select>
                      </label>
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Step number</span>
                        <input
                          required
                          min="1"
                          step="1"
                          type="number"
                          value={checklistForm.stepNumber}
                          onChange={(e) => setChecklistForm({ ...checklistForm, stepNumber: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Stage</span>
                        <select
                          value={checklistForm.stage}
                          onChange={(e) => setChecklistForm({ ...checklistForm, stage: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="PRE_CHECKS">Pre-checks</option>
                          <option value="IMPLEMENTATION">Implementation</option>
                          <option value="POST_VERIFICATION">Post-verification</option>
                        </select>
                      </label>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-[1fr_220px] gap-4">
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Task description</span>
                        <textarea
                          required
                          rows={3}
                          maxLength={4000}
                          value={checklistForm.taskDescription}
                          onChange={(e) => setChecklistForm({ ...checklistForm, taskDescription: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="Describe the work and verification required..."
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Assigned to</span>
                        <select
                          value={checklistForm.assigneeRole}
                          onChange={(e) => setChecklistForm({ ...checklistForm, assigneeRole: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="LEAD">Lead engineer</option>
                          <option value="SECONDARY">Second engineer</option>
                        </select>
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={saving || !categories.length}
                      className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold transition"
                    >
                      {saving ? 'Saving...' : editingChecklistId ? 'Update Checklist Step' : 'Add Checklist Step'}
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Configured Checklist Steps</h3>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={checklistCategoryFilter}
                        onChange={(e) => setChecklistCategoryFilter(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-[10px]"
                      >
                        <option value="ALL">All categories</option>
                        {categories.map(category => (
                          <option key={category.categoryKey} value={category.categoryKey}>{category.name}</option>
                        ))}
                      </select>
                      <select
                        value={checklistServiceFilter}
                        onChange={(e) => setChecklistServiceFilter(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-[10px]"
                      >
                        <option value="ALL">All service scopes</option>
                        <option value="">Category-wide</option>
                        {services.map(service => {
                          const serviceKey = service.serviceKey || service.service_key;
                          return <option key={serviceKey} value={serviceKey}>{service.name}</option>;
                        })}
                      </select>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800">
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Category / Service</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Step</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Stage</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Task</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Assigned to</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleChecklistTemplates.map(template => (
                          <tr key={template.id} className="border-b border-slate-800/50 align-top">
                            <td className="py-3 pr-3 text-slate-200">
                              <div>{template.categoryName || template.categoryKey}</div>
                              <div className="mt-1 text-[10px] text-slate-500">{template.serviceName || 'All services'}</div>
                            </td>
                            <td className="py-3 pr-3 text-cyan-300 font-mono">{template.stepNumber}</td>
                            <td className="py-3 pr-3 text-slate-300">{template.stage.replace(/_/g, ' ')}</td>
                            <td className="py-3 pr-3 text-slate-300 whitespace-normal">{template.taskDescription}</td>
                            <td className="py-3 pr-3 text-slate-400">{template.assigneeRole === 'SECONDARY' ? 'Second engineer' : 'Lead engineer'}</td>
                            <td className="py-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleEditChecklistTemplate(template)}
                                className="px-2 py-1 mr-1 rounded text-[10px] text-cyan-400 hover:bg-cyan-950/20 border border-cyan-900/30"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteChecklistTemplate(template)}
                                className="px-2 py-1 rounded text-[10px] text-rose-400 hover:bg-rose-950/20 border border-rose-900/30"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                        {visibleChecklistTemplates.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-6 text-center text-xs text-slate-500">
                              No custom checklist steps match this scope. Add a step above to define one.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ===== LOCATIONS TAB ===== */}
            {activeTab === 'locations' && (
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">
                    {editingId ? 'Edit Location' : 'Add Location'}
                  </h3>
                  <form onSubmit={editingId ? handleUpdateLocation : handleCreateLocation} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Location Name</label>
                        <input
                          type="text"
                          value={locForm.name}
                          onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. Main Data Center"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Location Key</label>
                        <input
                          type="text"
                          value={locForm.locationKey}
                          onChange={(e) => setLocForm({ ...locForm, locationKey: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. DC-01"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Building</label>
                        <input
                          type="text"
                          value={locForm.building}
                          onChange={(e) => setLocForm({ ...locForm, building: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. Building A"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Floor</label>
                        <input
                          type="text"
                          value={locForm.floor}
                          onChange={(e) => setLocForm({ ...locForm, floor: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. 1"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Room</label>
                        <input
                          type="text"
                          value={locForm.room}
                          onChange={(e) => setLocForm({ ...locForm, room: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. 101"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Rack</label>
                        <input
                          type="text"
                          value={locForm.rack}
                          onChange={(e) => setLocForm({ ...locForm, rack: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. R12"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Color</label>
                        <select
                          value={locForm.color}
                          onChange={(e) => setLocForm({ ...locForm, color: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          {colorOptions.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Icon</label>
                        <select
                          value={locForm.icon}
                          onChange={(e) => setLocForm({ ...locForm, icon: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                        >
                          {iconOptions.map(o => (
                            <option key={o.key} value={o.key}>{o.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition shadow-md shadow-blue-600/30"
                    >
                      {saving ? 'Saving...' : editingId ? 'Update Location' : 'Create Location'}
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">Existing Locations</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-800">
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Name</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Key</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider">Building • Floor • Room</th>
                          <th className="pb-2 text-slate-400 font-semibold uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {locations.map(loc => (
                          <tr key={loc.id} className="border-b border-slate-800/50 hover:bg-slate-900/30">
                            <td className="py-3 text-slate-200">{loc.name}</td>
                            <td className="py-3 text-slate-400 font-mono">{loc.locationKey}</td>
                            <td className="py-3 text-slate-400">{loc.building} • {loc.floor} • {loc.room}</td>
                            <td className="py-3 text-right flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleEditLocation(loc)}
                                className="px-2 py-1 rounded text-[10px] text-cyan-400 hover:bg-cyan-950/20 border border-cyan-900/30"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLocation(loc.id)}
                                className="px-2 py-1 rounded text-[10px] text-rose-400 hover:bg-rose-950/20 border border-rose-900/30"
                              >
                                Del
                              </button>
                            </td>
                          </tr>
                        ))}
                        {locations.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-xs text-slate-500">No locations found</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'roles' && (
              <div className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                  <h3 className="text-xs font-bold text-slate-200 mb-1 uppercase tracking-wider">
                    {editingRoleId ? 'Edit Project Role' : 'Create Project Role'}
                  </h3>
                  <p className="text-[11px] text-slate-400 mb-4">
                    Roles are assigned to staff on each project. Empty category or service scope means all.
                  </p>
                  <form onSubmit={handleSaveRole} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Role name</span>
                        <input
                          required
                          maxLength={100}
                          value={roleForm.name}
                          onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="e.g. Network Change Engineer"
                        />
                      </label>
                      <label className="block">
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">Description</span>
                        <input
                          value={roleForm.description}
                          onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                          placeholder="What this role is responsible for"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <fieldset className="space-y-2">
                        <legend className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-2">Category scope</legend>
                        {categories.map(category => (
                          <label key={category.categoryKey} className="flex items-center gap-2 text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={roleForm.categoryKeys.includes(category.categoryKey)}
                              onChange={(e) => setRoleForm({
                                ...roleForm,
                                categoryKeys: e.target.checked
                                  ? [...roleForm.categoryKeys, category.categoryKey]
                                  : roleForm.categoryKeys.filter(key => key !== category.categoryKey)
                              })}
                              className="accent-cyan-500"
                            />
                            {category.name}
                          </label>
                        ))}
                        {categories.length === 0 && <p className="text-xs text-slate-500">No categories configured.</p>}
                      </fieldset>
                      <fieldset className="space-y-2">
                        <legend className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-2">Service scope</legend>
                        {services.map(service => (
                          <label key={service.serviceKey} className="flex items-center gap-2 text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={roleForm.serviceKeys.includes(service.serviceKey)}
                              onChange={(e) => setRoleForm({
                                ...roleForm,
                                serviceKeys: e.target.checked
                                  ? [...roleForm.serviceKeys, service.serviceKey]
                                  : roleForm.serviceKeys.filter(key => key !== service.serviceKey)
                              })}
                              className="accent-cyan-500"
                            />
                            {service.name}
                          </label>
                        ))}
                        {services.length === 0 && <p className="text-xs text-slate-500">No services configured.</p>}
                      </fieldset>
                    </div>

                    <fieldset>
                      <legend className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider mb-2">Project capabilities</legend>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {ROLE_CAPABILITIES.map(capability => (
                          <label key={capability.key} className="flex items-center gap-2 text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={roleForm.permissions.includes(capability.key)}
                              disabled={capability.key === 'view_assigned_projects'}
                              onChange={(e) => setRoleForm({
                                ...roleForm,
                                permissions: e.target.checked
                                  ? [...roleForm.permissions, capability.key]
                                  : roleForm.permissions.filter(permission => permission !== capability.key)
                              })}
                              className="accent-cyan-500"
                            />
                            {capability.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold transition"
                    >
                      {saving ? 'Saving...' : editingRoleId ? 'Update Role' : 'Create Role'}
                    </button>
                  </form>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                  <h3 className="text-xs font-bold text-slate-200 mb-4 uppercase tracking-wider">Configured Roles</h3>
                  <div className="space-y-3">
                    {roles.map(role => (
                      <div key={role.id} className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{role.name}</span>
                            {!role.isActive && <span className="text-[9px] uppercase text-rose-300 bg-rose-950/50 border border-rose-900 px-1.5 py-0.5 rounded">Inactive</span>}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">{role.description || 'No description'}</p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            {role.categoryKeys?.length ? role.categoryKeys.join(', ') : 'All categories'}
                            {' · '}
                            {role.serviceKeys?.length ? role.serviceKeys.join(', ') : 'All services'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => handleEditRole(role)} className="px-2.5 py-1 rounded text-[10px] text-cyan-300 border border-cyan-900/50 hover:bg-cyan-950/30">
                            {role.isActive ? 'Edit' : 'Edit / Activate'}
                          </button>
                          {role.isActive && (
                            <button type="button" onClick={() => handleDeactivateRole(role)} className="px-2.5 py-1 rounded text-[10px] text-rose-300 border border-rose-900/50 hover:bg-rose-950/30">Deactivate</button>
                          )}
                        </div>
                      </div>
                    ))}
                    {roles.length === 0 && <p className="py-4 text-center text-xs text-slate-500">No project roles configured.</p>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
