import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit3,
  Save,
  Server,
  Rocket,
  Network,
  Layers,
  Wifi,
  Cable,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import {
  getServices,
  createService,
  updateService,
  deleteService
} from '../services/api';

export default function ServiceManagementModal({ isOpen, onClose, onServicesChanged }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', icon: 'Server', description: '', serviceKey: '' });
  const [createForm, setCreateForm] = useState({ name: '', icon: 'Server', description: '', serviceKey: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadServices();
      setError('');
      setSuccess('');
    }
  }, [isOpen]);

  const loadServices = async () => {
    try {
      setLoading(true);
      const res = await getServices();
      if (res.data?.success) {
        setServices(res.data.data || []);
      }
    } catch (e) {
      setError('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setError('');
    if (!createForm.name.trim()) {
      setError('Service name is required');
      return;
    }
    try {
      setLoading(true);
      await createService({
        name: createForm.name.trim(),
        icon: createForm.icon || 'Server',
        description: createForm.description || '',
        serviceKey: createForm.serviceKey || ''
      });
      setSuccess('Service created successfully');
      setCreateForm({ name: '', icon: 'Server', description: '', serviceKey: '' });
      await loadServices();
      if (onServicesChanged) onServicesChanged();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to create service');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (service) => {
    setEditingId(service.id);
    setEditForm({
      name: service.name,
      icon: service.icon || 'Server',
      description: service.description || '',
      serviceKey: service.serviceKey || ''
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: '', icon: 'Server', description: '', serviceKey: '' });
  };

  const handleUpdateService = async (e) => {
    e.preventDefault();
    setError('');
    if (!editForm.name.trim()) {
      setError('Service name is required');
      return;
    }
    try {
      setLoading(true);
      await updateService(editingId, {
        name: editForm.name.trim(),
        icon: editForm.icon || 'Server',
        description: editForm.description || '',
        serviceKey: editForm.serviceKey || ''
      });
      setSuccess('Service updated successfully');
      cancelEdit();
      await loadServices();
      if (onServicesChanged) onServicesChanged();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update service');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteService = async (id) => {
    if (!window.confirm('Delete this service? Projects using it will not be affected (soft delete).')) return;
    try {
      setLoading(true);
      await deleteService(id);
      setSuccess('Service deleted successfully');
      await loadServices();
      if (onServicesChanged) onServicesChanged();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to delete service');
    } finally {
      setLoading(false);
    }
  };

  const iconOptions = [
    { key: 'Server', label: 'Server', Icon: Server },
    { key: 'Rocket', label: 'Application', Icon: Rocket },
    { key: 'Network', label: 'Network', Icon: Network },
    { key: 'Layers', label: 'Switch', Icon: Layers },
    { key: 'Wifi', label: 'Wireless', Icon: Wifi },
    { key: 'Cable', label: 'Cable Work', Icon: Cable }
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm overflow-hidden">
      <div className="bg-[#0E1526] border border-slate-800 rounded-2xl w-full max-w-md max-h-[85vh] flex flex-col shadow-2xl shadow-black/80 overflow-hidden">

        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Manage Infrastructure Services</h2>
              <p className="text-xs text-slate-400 mt-0.5">Create, edit, and remove work order target services</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center justify-between gap-2 shadow-lg">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError('')} className="text-rose-400 hover:text-rose-200">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        {success && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-xs flex items-center justify-between gap-2 shadow-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{success}</span>
            </div>
            <button onClick={() => setSuccess('')} className="text-emerald-400 hover:text-emerald-200">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">

          {/* Create Service Form */}
          <div className="space-y-3 border-b border-slate-800 pb-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Add New Service</h3>
            <form onSubmit={handleCreateService} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">Service Name *</label>
                  <input
                    type="text"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    placeholder="e.g. Cloud Services"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 mb-1">Icon</label>
                  <select
                    value={createForm.icon}
                    onChange={(e) => setCreateForm({ ...createForm, icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                  >
                    {iconOptions.map(o => (
                      <option key={o.key} value={o.key}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">Description</label>
                <input
                  type="text"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  placeholder="Optional description"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">Service Key (optional)</label>
                <input
                  type="text"
                  value={createForm.serviceKey}
                  onChange={(e) => setCreateForm({ ...createForm, serviceKey: e.target.value })}
                  placeholder="AUTO-GENERATED"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Service'}
              </button>
            </form>
          </div>

          {/* Services List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Existing Services ({services.length})</h3>
            {services.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No services defined yet. Add one above.
              </div>
            ) : (
              <div className="space-y-2">
                {services.map((service) => {
                  const isEditing = editingId === service.id;
                  return (
                    <div
                      key={service.id}
                      className={`p-3 rounded-xl border flex items-center justify-between transition ${isEditing
                        ? 'bg-blue-900/20 border-blue-500/40 shadow-lg'
                        : 'bg-slate-900/50 border-white/10 hover:border-white/20'
                      }`}
                    >
                      {isEditing ? (
                        <form onSubmit={handleUpdateService} className="flex items-center gap-3 w-full">
                          <div className="flex-1">
                            <input
                              type="text"
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-cyan-500 text-white text-xs font-semibold focus:outline-none focus:border-cyan-500"
                            />
                          </div>
                          <div className="w-32">
                            <select
                              value={editForm.icon}
                              onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })}
                              className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-[10px] focus:outline-none focus:border-cyan-500"
                            >
                              {iconOptions.map(o => (
                                <option key={o.key} value={o.key}>{o.label}</option>
                              ))}
                            </select>
                          </div>
                          <button
                            type="submit"
                            disabled={loading}
                            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold transition disabled:opacity-50"
                          >
                            <Save className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold transition"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white/10 border border-white/5 flex items-center justify-center text-xs font-bold">
                              {service.icon ? service.icon : 'Server'}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-bold text-white truncate">{service.name}</div>
                              <div className="text-[9px] text-slate-400 font-mono truncate">
                                {service.serviceKey || 'N/A'}
                              </div>
                              {service.description && (
                                <div className="text-[9px] text-slate-500 line-clamp-1 mt-0.5">{service.description}</div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => startEdit(service)}
                              className="p-1.5 rounded-lg text-cyan-400 hover:text-cyan-300 hover:bg-white/5 transition"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteService(service.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-[#0B1120] flex-shrink-0">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 text-xs font-semibold rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
