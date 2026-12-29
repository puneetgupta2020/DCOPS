import React, { useState, useEffect } from 'react';
import { X, UserPlus, AlertTriangle, Save, Edit3 } from 'lucide-react';
import { getRoles } from '../services/api';

export default function StaffModal({ isOpen, onClose, onStaffCreated, editingStaff = null }) {
  const [form, setForm] = useState({
    username: '',
    password: '',
    fullName: '',
    email: '',
    role: 'STAFF',
    defaultProjectRole: '',
    title: 'Senior Network Engineer',
    phone: ''
  });

  const [projectRoles, setProjectRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    getRoles()
      .then(response => {
        if (active && response.data?.success) {
          const roles = response.data.data || [];
          setProjectRoles(roles);
          setForm(current => current.defaultProjectRole && !roles.some(role => role.roleKey === current.defaultProjectRole)
            ? { ...current, defaultProjectRole: '' }
            : current);
        }
      })
      .catch(() => {
        if (active) setError('Failed to load project roles. Please retry.');
      });
    return () => { active = false; };
  }, [isOpen]);

  // Pre-fill form when editing
  useEffect(() => {
    if (editingStaff) {
      setForm({
        username: editingStaff.username || '',
        password: '',
        fullName: editingStaff.fullName || '',
        email: editingStaff.email || '',
        role: editingStaff.role || 'STAFF',
        defaultProjectRole: editingStaff.defaultProjectRole || '',
        title: editingStaff.title || '',
        phone: editingStaff.phone || ''
      });
    } else {
      setForm({
        username: '',
        password: '',
        fullName: '',
        email: '',
        role: 'STAFF',
        defaultProjectRole: '',
        title: 'Senior Network Engineer',
        phone: ''
      });
    }
  }, [editingStaff]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.fullName || !form.email || (!isEditMode && !form.password)) {
      setError('Username, Password, Full Name, and Email are required.');
      return;
    }
    if (form.password && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    try {
      setLoading(true);
      await onStaffCreated(form);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save staff member');
    } finally {
      setLoading(false);
    }
  };

  const isEditMode = !!editingStaff;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[#111827] border border-gray-800 rounded-2xl w-full max-w-md flex flex-col shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between bg-[#0E1526]">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg ${isEditMode ? 'bg-cyan-600/20 border border-cyan-500/30' : 'bg-blue-600/20 border border-blue-500/30'} flex items-center justify-center ${isEditMode ? 'text-cyan-400' : 'text-blue-400'}`}>
              {isEditMode ? <Edit3 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {isEditMode ? 'Edit DC Staff Member' : 'Add DC Staff Member'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEditMode ? 'Update engineering personnel details' : 'Register engineering personnel for project assignments'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={e => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Vikram Malhotra"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Username *</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={e => setForm({ ...form, username: e.target.value })}
                placeholder="vikram.m"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Account Access Role</label>
              <select
                value={form.role}
                onChange={e => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
              >
                <option value="STAFF">DC Engineering Staff</option>
                <option value="ADMIN">DC Administrator</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cyan-300 mb-1">Project Role Mapping — Settings &amp; Config</label>
            <select
              value={form.defaultProjectRole}
              onChange={e => setForm({ ...form, defaultProjectRole: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            >
              <option value="">No default — choose per project</option>
              {projectRoles.map(projectRole => (
                <option key={projectRole.roleKey} value={projectRole.roleKey}>{projectRole.name}</option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500 mt-1">
              Select an active role configured in Settings &amp; Config → Roles. It is preselected for new projects only when its category and service scope match. Account access stays Admin or Engineering Staff.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {isEditMode ? 'New Password (leave blank to keep current)' : 'Password *'}
            </label>
            <input
              type="password"
              required={!isEditMode}
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              placeholder={isEditMode ? 'Enter a new password' : 'At least 8 characters'}
              autoComplete={isEditMode ? 'new-password' : 'new-password'}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              placeholder="vikram.malhotra@datacenter.local"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Job Title / Technical Discipline</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Storage SAN Architect / Network Specialist"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Emergency Phone / Extension</label>
            <input
              type="text"
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 00000"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition disabled:opacity-50 ${
                isEditMode
                  ? 'bg-cyan-600 hover:bg-cyan-500 text-white'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {loading ? 'Saving...' : isEditMode ? 'Save Changes' : 'Add to DC Staff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
