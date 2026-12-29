import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  Check,
  Sparkles,
  AlertTriangle,
  Layers,
  Rocket,
  Cpu,
  Wrench,
  Shield,
  Server,
  Network,
  Wifi,
  Cable,
  CheckCircle2
} from 'lucide-react';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from '../services/api';

const iconMap = {
  Rocket,
  Cpu,
  Wrench,
  Shield,
  Layers,
  Server,
  Network,
  Wifi,
  Cable
};

const colorOptions = [
  { id: 'purple', label: 'Purple (Implementation)', activeBorder: 'border-purple-500 bg-purple-950/40 text-purple-300', dot: 'bg-purple-500' },
  { id: 'blue', label: 'Blue (Upgradation)', activeBorder: 'border-blue-500 bg-blue-950/40 text-blue-300', dot: 'bg-blue-500' },
  { id: 'emerald', label: 'Emerald (Maintenance)', activeBorder: 'border-emerald-500 bg-emerald-950/40 text-emerald-300', dot: 'bg-emerald-500' },
  { id: 'cyan', label: 'Cyan (Infrastructure)', activeBorder: 'border-cyan-500 bg-cyan-950/40 text-cyan-300', dot: 'bg-cyan-500' },
  { id: 'amber', label: 'Amber (Urgent/Safety)', activeBorder: 'border-amber-500 bg-amber-950/40 text-amber-300', dot: 'bg-amber-500' },
  { id: 'rose', label: 'Rose (Critical/Audit)', activeBorder: 'border-rose-500 bg-rose-950/40 text-rose-300', dot: 'bg-rose-500' }
];

export default function CategoryManagerModal({ isOpen, onClose, onCategoriesUpdated }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form State for Add / Edit
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    shortLabel: '',
    codePrefix: '',
    badge: '',
    description: '',
    color: 'blue',
    icon: 'Layers'
  });

  useEffect(() => {
    if (isOpen) {
      loadCategories();
      resetForm();
    }
  }, [isOpen]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getCategories();
      if (res.data?.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      setError('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      name: '',
      shortLabel: '',
      codePrefix: '',
      badge: '',
      description: '',
      color: 'blue',
      icon: 'Layers'
    });
    setError('');
  };

  const handleNameChange = (val) => {
    setForm(prev => {
      const updated = { ...prev, name: val };
      if (!isEditing && (!prev.codePrefix || prev.codePrefix === prev.name.substring(0, 3).toUpperCase())) {
        const cleaned = val.replace(/[^a-zA-Z0-9]/g, '');
        updated.codePrefix = cleaned.substring(0, 4).toUpperCase();
      }
      if (!isEditing && !prev.shortLabel) {
        updated.shortLabel = val.split(' ')[0] || val;
      }
      return updated;
    });
  };

  const handleStartEdit = (cat) => {
    setIsEditing(true);
    setEditingId(cat.id);
    setForm({
      name: cat.name || '',
      shortLabel: cat.shortLabel || '',
      codePrefix: cat.codePrefix || '',
      badge: cat.badge || '',
      description: cat.description || '',
      color: cat.color || 'blue',
      icon: cat.icon || 'Layers'
    });
    setError('');
    setSuccessMsg('');
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to deactivate category "${name}"?`)) return;
    try {
      setLoading(true);
      await deleteCategory(id);
      setSuccessMsg(`Category "${name}" removed.`);
      await loadCategories();
      if (onCategoriesUpdated) onCategoriesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete category');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!form.name.trim()) {
      setError('Category Name is required.');
      return;
    }
    if (!form.codePrefix.trim()) {
      setError('UID Code Prefix is required (e.g. IMP, UPG, MNT, MIG).');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name: form.name.trim(),
        shortLabel: form.shortLabel.trim() || form.name.trim(),
        codePrefix: form.codePrefix.trim().toUpperCase(),
        badge: form.badge.trim() || 'Custom Work',
        description: form.description.trim(),
        color: form.color,
        icon: form.icon
      };

      if (isEditing && editingId) {
        await updateCategory(editingId, payload);
        setSuccessMsg(`Category "${payload.name}" updated successfully!`);
      } else {
        await createCategory(payload);
        setSuccessMsg(`Category "${payload.name}" created with UID prefix "${payload.codePrefix}"!`);
      }

      resetForm();
      await loadCategories();
      if (onCategoriesUpdated) onCategoriesUpdated();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save category');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const year = new Date().getFullYear();
  const previewPrefix = form.codePrefix.trim().toUpperCase() || 'DCP';
  const previewUID = `${previewPrefix}-${year}-001`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md overflow-hidden">
      <div className="bg-[#0E1526] border border-slate-800 rounded-2xl w-full max-w-3xl h-[88vh] max-h-[750px] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Project Category & Category-Wise UID Manager</h2>
              <p className="text-xs text-slate-400">Add, edit, or configure DC categories and their unique code prefixes</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notifications */}
        {error && (
          <div className="mx-6 mt-3 p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2 flex-shrink-0">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-3 p-3 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2 flex-shrink-0">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Form: Add or Edit Category */}
          <form onSubmit={handleSubmit} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                {isEditing ? `Edit Category: ${form.name}` : 'Add New Category'}
              </span>
              {isEditing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-400 hover:text-white underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Category Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cloud Migration or Security Hardening"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Code Prefix (Category-wise UID) */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                  <span>UID Code Prefix *</span>
                  <span className="text-[10px] text-cyan-400 font-mono">Max 4 chars</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  placeholder="e.g. MIG, SEC, IMP"
                  value={form.codePrefix}
                  onChange={(e) => setForm({ ...form, codePrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-cyan-300 text-xs font-mono font-bold uppercase focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Live UID Preview Pill */}
            <div className="px-3.5 py-2 rounded-lg bg-blue-950/30 border border-blue-900/60 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                Category Projects will be assigned UID format:
              </span>
              <span className="font-mono font-bold text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800">
                {previewUID}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Short Label */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Short Label (for tabs & chips)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Migration"
                  value={form.shortLabel}
                  onChange={(e) => setForm({ ...form, shortLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Badge Text */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Badge Chip Text
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cloud & Hybrid or Audit"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Category Scope Description
              </label>
              <textarea
                rows={2}
                placeholder="Brief summary of what technical work falls under this category..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500 resize-none"
              />
            </div>

            {/* Color Accent Selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Accent Theme Color
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {colorOptions.map(c => {
                  const isSel = form.color === c.id;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setForm({ ...form, color: c.id })}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                        isSel
                          ? `${c.activeBorder} ring-1 ring-cyan-400`
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                      <span className="capitalize">{c.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 transition disabled:opacity-50 flex items-center gap-2"
              >
                {isEditing ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{isEditing ? 'Save Category Changes' : 'Create Category & Register UID Prefix'}</span>
              </button>
            </div>
          </form>

          {/* Existing Categories List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Active Data Center Categories ({categories.length})
              </h3>
              <span className="text-[11px] text-slate-500">Categories stored in database</span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {categories.map((cat) => {
                const IconComponent = iconMap[cat.icon] || Layers;
                return (
                  <div
                    key={cat.id}
                    className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4 transition hover:border-slate-700"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400 flex-shrink-0">
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div className="overflow-hidden">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-white">{cat.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-cyan-950 border border-cyan-800 text-cyan-300 font-bold">
                            Prefix: {cat.codePrefix || 'DCP'}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">
                            UID: {cat.codePrefix || 'DCP'}-{year}-00X
                          </span>
                          {cat.badge && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
                              {cat.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{cat.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(cat)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition"
                        title="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDelete(cat.id, cat.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                          title="Delete category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 flex items-center justify-between bg-[#0B1120] flex-shrink-0">
          <span className="text-xs text-slate-400">
            Changes immediately synchronize with MSSQL & local data storage
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

