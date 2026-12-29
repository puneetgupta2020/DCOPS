import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  X,
  Users,
  UserPlus,
  Shield,
  Wrench,
  Mail,
  Phone,
  CheckCircle2,
  FolderGit2,
  ArrowRight,
  Edit3,
  Trash2,
  AlertTriangle,
  Save,
  Plus
} from 'lucide-react';
import StaffModal from '../components/StaffModal';
import {
  getUsers,
  updateStaff,
  deleteStaff
} from '../services/api';

export default function Staff({ projects = [], onOpenNewStaff, onFilterStaffProjects }) {
  const { currentUser, isAdmin } = useAuth();

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editStaff, setEditStaff] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const res = await getUsers();
      if (res.data?.success) {
        setStaff(res.data.data || []);
      }
    } catch (e) {
      setError('Failed to load staff members');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (member) => {
    setEditStaff(member);
  };

  const handleDelete = (id) => {
    setDeleteId(id);
  };

  const handleUpdateStaff = async (updatedData) => {
    try {
      setLoading(true);
      await updateStaff(editStaff.id, updatedData);
      setSuccess('Staff member updated successfully');
      await loadStaff();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to update staff member');
    } finally {
      setLoading(false);
      setEditStaff(null);
    }
  };

  const handleDeleteStaff = async (id) => {
    if (!id) return;
    try {
      setLoading(true);
      await deleteStaff(id);
      setSuccess('Staff member deleted successfully');
      await loadStaff();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to delete staff member');
    } finally {
      setLoading(false);
      setDeleteId(null);
    }
  };

  const dismissAlert = () => {
    setError('');
    setSuccess('');
  };

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center justify-between gap-2 shadow-lg animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={dismissAlert} className="text-rose-400 hover:text-rose-200">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      {success && (
        <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-300 text-xs flex items-center justify-between gap-2 shadow-lg animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{success}</span>
          </div>
          <button onClick={dismissAlert} className="text-emerald-400 hover:text-emerald-200">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">Data Center Staff & Engineering Personnel</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Administrators, Network Specialists, Hypervisor Engineers, and Field Technicians
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={() => onOpenNewStaff()}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Staff Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staff.map((member) => {
          const memberId = Number(member.id);
          const assignedProjects = projects.filter(project =>
            Array.isArray(project.assignedStaffIds)
            && project.assignedStaffIds.some(staffId => Number(staffId) === memberId)
          );
          const isMe = currentUser?.id === member.id;
          const isMemberAdmin = member.role === 'ADMIN';
          const isInactive = member.status === 'INACTIVE';

          return (
            <div
              key={member.id}
              className={`p-4 rounded-2xl bg-[#111827] border transition shadow-sm flex flex-col justify-between ${
                isMe ? 'border-cyan-500/60 ring-1 ring-cyan-500/30' : isInactive ? 'border-rose-500/30 bg-rose-950/10' : 'border-gray-800 hover:border-gray-700'
              }`}
            >
              <div>
                {/* Header: Avatar, Name, Role badge */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-cyan-300">
                      {member.avatar || member.fullName.slice(0, 2)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{member.fullName}</h3>
                        {isMe && (
                          <span className="text-[9px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800 px-1.5 py-0.2 rounded">
                            ACTIVE YOU
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{member.title}</p>
                    </div>
                  </div>

                  <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold uppercase border ${
                    isMemberAdmin
                      ? 'bg-amber-950/70 text-amber-300 border-amber-800/60'
                      : isInactive
                        ? 'bg-rose-950/70 text-rose-300 border-rose-800/60'
                        : 'bg-blue-950/70 text-blue-300 border-blue-800/60'
                  }`}>
                    {member.role}
                  </span>
                </div>

                {/* Contact Info */}
                <div className="space-y-1.5 py-3 border-y border-gray-800/80 text-xs">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Mail className="w-3 h-3 text-slate-500 flex-shrink-0" />
                    <span className="font-mono text-slate-300 truncate">{member.email}</span>
                  </div>
                  {member.phone && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Phone className="w-3 h-3 text-slate-500 flex-shrink-0" />
                      <span className="font-mono text-slate-300">{member.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Workload and Actions */}
              <div className="mt-3 pt-2 flex items-center justify-between text-xs">
                <div>
                  <div className="text-[10px] text-slate-500">Assigned Work</div>
                  <div className="font-bold text-white font-mono flex items-center gap-1.5">
                    <FolderGit2 className="w-3 h-3 text-cyan-400" />
                    <span>{assignedProjects.length} Projects</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {isAdmin && !isMe && !isInactive && (
                    <button
                      onClick={() => handleEdit(member)}
                      className="p-1.5 rounded-lg text-cyan-400 hover:bg-slate-800 transition"
                      title="Edit staff member"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isAdmin && !isMe && (
                    <button
                      onClick={() => handleDelete(member.id)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition"
                      title={isInactive ? 'Reactivate staff member' : 'Deactivate staff member'}
                    >
                      {isInactive ? <Plus className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  {!isAdmin && (
                    <button
                      onClick={() => onFilterStaffProjects(member.id)}
                      className="p-1.5 rounded-lg text-cyan-400 hover:bg-slate-800 transition"
                      title="View projects assigned to this engineer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Staff Modal */}
      {editStaff && (
        <StaffModal
          isOpen={!!editStaff}
          onClose={() => setEditStaff(null)}
          onStaffCreated={handleUpdateStaff}
          editingStaff={editStaff}
        />
      )}

      {/* Delete Confirmation (inline dialog) */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#111827] border border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-white mb-2">Delete Staff Member?</h3>
            <p className="text-xs text-slate-400 mb-4">
              This will permanently remove the staff member from the database.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeleteId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteStaff(deleteId)}
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition disabled:opacity-50"
              >
                {loading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
