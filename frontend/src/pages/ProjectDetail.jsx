import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getProjectById,
  updateProject,
  updateChecklistStep,
  addChecklistStep,
  uploadProjectImage,
  getProjectImages,
  getProjectImageContent,
  deleteProjectImage,
  getRoles,
  getStaffProgress,
  updateStaffChecklistStep
} from '../services/api';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Server,
  Users,
  CheckCircle2,
  Circle,
  Plus,
  AlertTriangle,
  FileText,
  Save,
  Activity,
  CloudUpload,
  Image,
  Pencil,
  X,
  ClipboardList,
  ChevronRight
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ProjectTypeBadge from '../components/ProjectTypeBadge';

function DocumentCard({ projectId, image, isAdmin, onDelete }) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setPreview('');
    setError('');
    if (!image.mimeType?.startsWith('image/')) return;
    let active = true;
    let objectUrl;
    getProjectImageContent(projectId, image.id).then(response => {
      if (!active) return;
      objectUrl = URL.createObjectURL(response.data);
      setPreview(objectUrl);
    }).catch(err => {
      console.error('Failed to load document preview:', err);
      if (active) setError('Preview unavailable');
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [projectId, image.id, image.mimeType]);

  const download = async () => {
    setDownloading(true);
    setError('');
    try {
      const response = await getProjectImageContent(projectId, image.id);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = image.caption || image.fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError('Unable to download document');
      console.error('Failed to download document:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900 p-2 space-y-2">
      {preview ? (
        <img src={preview} alt={image.caption || image.fileName} className="h-24 w-full rounded object-cover" />
      ) : (
        <div className="h-24 flex items-center justify-center rounded bg-slate-800">
          <FileText className="w-6 h-6 text-slate-400" />
        </div>
      )}
      <div className="text-xs text-slate-200 break-all">{image.caption || image.fileName}</div>
      {error && <div role="alert" className="text-xs text-rose-400">{error}</div>}
      <div className="flex items-center gap-2">
        <button type="button" onClick={download} disabled={downloading} className="text-xs text-cyan-400 hover:text-cyan-300 disabled:opacity-50">
          {downloading ? 'Downloading...' : 'Download'}
        </button>
        {isAdmin && <button type="button" onClick={() => onDelete(image.id)} className="text-xs text-rose-400 hover:text-rose-300">
          Delete
        </button>}
      </div>
    </div>
  );
}

export default function ProjectDetail({ projectId, staffMembers = [], onBack, onProjectUpdated, startInEditMode = false }) {
const { currentUser, isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [autoEditorOpened, setAutoEditorOpened] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editError, setEditError] = useState('');
  const [savingProject, setSavingProject] = useState(false);
  const [newStepText, setNewStepText] = useState('');
  const [newStepStage, setNewStepStage] = useState('IMPLEMENTATION');
  const [savingStepId, setSavingStepId] = useState(null);
  const [editingNotes, setEditingNotes] = useState({});
  const [projectImages, setProjectImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [savingStaffId, setSavingStaffId] = useState(null);
  const [roles, setRoles] = useState([]);
  const [staffProgress, setStaffProgress] = useState({});

  const getStaffProgressSummary = (staffId) => {
    const checklistSteps = staffProgress[staffId]?.checklistSteps || {};
    const steps = project?.checklists || [];
    const completedSteps = steps.filter(step => checklistSteps[step.id]?.isCompleted).length;
    const totalSteps = steps.length;
    return {
      completedSteps,
      totalSteps,
      percentage: totalSteps ? Math.round((completedSteps / totalSteps) * 100) : 0
    };
  };

useEffect(() => {
    fetchProject();
    loadImages();
    loadStaffProgress();
    getRoles().then(response => {
      if (response.data?.success) setRoles(response.data.data || []);
    }).catch(error => console.error('Failed to load project roles:', error));

    const refreshInterval = window.setInterval(() => {
      fetchProject({ silent: true });
      loadImages();
      loadStaffProgress();
    }, 15000);

    return () => window.clearInterval(refreshInterval);
  }, [projectId]);

const fetchProject = async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const res = await getProjectById(projectId);
      if (res.data?.success) {
        const projectData = res.data.data;
        const imgRes = await getProjectImages(projectId);
        if (imgRes.data?.success) {
          setProjectImages(imgRes.data.data || []);
        }
        setProject(projectData);
      }
    } catch (e) {
      console.error('Failed to fetch project details:', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadStaffProgress = async () => {
    try {
      const res = await getStaffProgress(projectId);
      if (res.data?.success) {
        setStaffProgress(res.data.data || {});
      }
    } catch (e) {
      console.error('Failed to fetch staff progress:', e);
    }
  };

  const loadImages = async () => {
    try {
      const res = await getProjectImages(projectId);
      if (res.data?.success) {
        setProjectImages(res.data.data || []);
      }
    } catch (e) {
      console.error('Failed to fetch project images:', e);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await updateProject(projectId, { status: newStatus });
      await Promise.all([fetchProject(), onProjectUpdated?.()]);
    } catch (e) {
      alert('Failed to save project: ' + (e.response?.data?.message || e.message || 'Unknown error'));
    }
  };

  const openProjectEditor = () => {
    setEditForm(createProjectEditForm(project));
    setEditError('');
    setIsEditOpen(true);
  };

  useEffect(() => {
    if (!startInEditMode || !isAdmin || !project || autoEditorOpened) return;
    setEditForm(createProjectEditForm(project));
    setEditError('');
    setIsEditOpen(true);
    setAutoEditorOpened(true);
  }, [startInEditMode, isAdmin, project, autoEditorOpened]);

  const handleSaveProject = async (event) => {
    event.preventDefault();
    if (!editForm?.title.trim()) {
      setEditError('Project title is required.');
      return;
    }
    if (Boolean(editForm.maintenanceWindowStart) !== Boolean(editForm.maintenanceWindowEnd)) {
      setEditError('Enter both maintenance window times or leave both blank.');
      return;
    }
    if (
      editForm.maintenanceWindowStart
      && new Date(editForm.maintenanceWindowEnd) <= new Date(editForm.maintenanceWindowStart)
    ) {
      setEditError('Maintenance window end must be after its start.');
      return;
    }

    try {
      setSavingProject(true);
      setEditError('');
      const updateData = {
        title: editForm.title.trim(),
        description: editForm.description,
        priority: editForm.priority,
        maintenanceWindowStart: editForm.maintenanceWindowStart || null,
        maintenanceWindowEnd: editForm.maintenanceWindowEnd || null,
        expectedDowntimeMinutes: Number(editForm.expectedDowntimeMinutes || 0),
        rollbackPlan: editForm.rollbackPlan
      };
      if (editForm.status !== project.status) updateData.status = editForm.status;
      const originalAssignedStaffIds = (project.assignedStaffIds || (project.assignedStaff || []).map(member => member.id)).map(Number);
      if (JSON.stringify(editForm.assignedStaffIds) !== JSON.stringify(originalAssignedStaffIds)) {
        updateData.assignedStaffIds = editForm.assignedStaffIds;
        updateData.assignedStaffRoles = editForm.assignedStaffRoles;
      }
      await updateProject(projectId, updateData);
      setIsEditOpen(false);
      await fetchProject();
      await onProjectUpdated?.();
    } catch (error) {
      setEditError(error.response?.data?.message || error.message || 'Failed to update project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleEditStaffToggle = (staffId) => {
    const numericStaffId = Number(staffId);
    const assignedStaffIds = editForm.assignedStaffIds.map(Number);
    if (assignedStaffIds.includes(numericStaffId)) {
      const assignedStaffRoles = { ...editForm.assignedStaffRoles };
      delete assignedStaffRoles[String(numericStaffId)];
      setEditForm({
        ...editForm,
        assignedStaffIds: assignedStaffIds.filter(id => id !== numericStaffId),
        assignedStaffRoles
      });
      setEditError('');
      return;
    }

    const member = staffMembers.find(person => Number(person.id) === numericStaffId);
    const compatibleRoles = roles.filter(role =>
      role.isActive
      && (!(role.categoryKeys || []).length
        || role.categoryKeys.includes(String(project.categoryKey || '').toUpperCase())
        || role.categoryKeys.includes(String(project.category || '').toUpperCase()))
      && (!(role.serviceKeys || []).length || role.serviceKeys.includes(String(project.domain || '').toUpperCase()))
    );
    const role = compatibleRoles.find(item => item.roleKey === member?.defaultProjectRole)
      || compatibleRoles.find(item => item.roleKey === 'ENGINEER')
      || compatibleRoles[0];
    if (!role) {
      setEditError('No active project role is available for this project. Configure a compatible role before assigning staff.');
      return;
    }

    setEditForm({
      ...editForm,
      assignedStaffIds: [...assignedStaffIds, numericStaffId],
      assignedStaffRoles: { ...editForm.assignedStaffRoles, [String(numericStaffId)]: role.roleKey }
    });
    setEditError('');
  };

  const handleAssignedStaffChange = async (staffId, replacementId) => {
    const assignedStaffIds = (project.assignedStaffIds || (project.assignedStaff || []).map(member => member.id)).map(Number);
    const numericReplacementId = Number(replacementId);
    if (numericReplacementId === Number(staffId) || assignedStaffIds.includes(numericReplacementId)) return;

    const currentStaff = (project.assignedStaff || []).find(member => Number(member.id) === Number(staffId));
    const assignedStaffRoles = { ...(project.assignedStaffRoles || {}) };
    const projectRole = assignedStaffRoles[String(staffId)] || currentStaff?.projectRole || 'ENGINEER';
    delete assignedStaffRoles[String(staffId)];
    assignedStaffRoles[String(numericReplacementId)] = projectRole;

    try {
      setSavingStaffId(staffId);
      await updateProject(projectId, {
        assignedStaffIds: assignedStaffIds.map(id => id === Number(staffId) ? numericReplacementId : id),
        assignedStaffRoles
      });
      await fetchProject();
      await onProjectUpdated?.();
    } catch (error) {
      alert('Failed to change assigned engineer: ' + (error.response?.data?.message || error.message || 'Unknown error'));
    } finally {
      setSavingStaffId(null);
    }
  };

  const handleToggleStaffChecklist = async (stepId, staffId) => {
    try {
      setSavingStepId(stepId);
      const progress = staffProgress[staffId] || {};
      const currentStepStatus = progress.checklistSteps?.[stepId]?.isCompleted || false;
      const updatedCompleted = !currentStepStatus;
      
      await updateStaffChecklistStep(projectId, staffId, stepId, {
        isCompleted: updatedCompleted
      });
      await Promise.all([fetchProject(), loadStaffProgress(), onProjectUpdated?.()]);
    } catch (e) {
      alert('Failed to update staff step: ' + (e.response?.data?.message || e.message));
    } finally {
      setSavingStepId(null);
    }
  };

  const handleSaveStepNote = async (stepId) => {
    try {
      setSavingStepId(stepId);
      const note = editingNotes[stepId] || '';
      await updateChecklistStep(projectId, stepId, { notes: note });
      await Promise.all([fetchProject(), onProjectUpdated?.()]);
    } catch (e) {
      alert('Failed to save note: ' + (e.response?.data?.message || e.message));
    } finally {
      setSavingStepId(null);
    }
  };

  const handleAddStep = async (e) => {
    e.preventDefault();
    if (!newStepText.trim()) return;

    try {
      await addChecklistStep(projectId, {
        taskDescription: newStepText,
        stage: newStepStage,
        assignedTo: currentUser?.id
      });
      setNewStepText('');
      await Promise.all([fetchProject(), onProjectUpdated?.()]);
    } catch (e) {
      alert('Failed to add checklist step');
    }
  };

  const handleUploadDocument = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setUploadingImages(true);
      for (const file of files) {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('caption', file.name);
        await uploadProjectImage(projectId, formData);
      }
      await Promise.all([loadImages(), fetchProject({ silent: true }), onProjectUpdated?.()]);
      e.target.value = '';
    } catch (err) {
      alert('Failed to upload document: ' + (err.response?.data?.message || err.message));
    } finally {
      setUploadingImages(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await deleteProjectImage(projectId, imageId);
      await Promise.all([loadImages(), fetchProject({ silent: true }), onProjectUpdated?.()]);
    } catch (err) {
      alert('Failed to delete document: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-slate-400">
        Loading Data Center Project Dossier...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-12 text-center space-y-3">
        <div className="text-white font-bold">Project not found</div>
        <button onClick={onBack} className="text-xs text-cyan-400 hover:underline">
          Return to Projects
        </button>
      </div>
    );
  }

  // Group checklists by stage
  const stages = [
    { key: 'PRE_CHECKS', title: '1. Pre-Change Verification & Safety Checks', color: 'text-sky-400' },
    { key: 'IMPLEMENTATION', title: '2. Live Implementation & Execution', color: 'text-amber-400' },
    { key: 'POST_VERIFICATION', title: '3. Post-Upgrade Verification & Handover', color: 'text-emerald-400' }
  ];

  // Each assigned user's proof counts as a checklist item.
  const assignedIds = [...new Set((project.assignedStaffIds || (project.assignedStaff || []).map(staff => staff.id)).map(Number))];
  const participants = assignedIds
    .map(id => (project.assignedStaff || []).find(staff => Number(staff.id) === Number(id))
      || { id, fullName: `User ${id}` })
    .filter(staff => isAdmin || Number(staff.id) === Number(currentUser?.id))
    .map(staff => staff.role === 'ADMIN'
      ? { ...staff, fullName: `${staff.fullName || 'Administrator'} (Admin)` }
      : staff);
  const participantIds = participants.map(staff => Number(staff.id));
  const uploaders = new Set(projectImages.map(image => Number(image.uploadedBy)));
  const proofCompleted = participantIds.filter(id => uploaders.has(id)).length;
  const totalChecklistItems = ((project.checklists || []).length + 1) * participantIds.length;
  const completedChecklistItems = participantIds.reduce((count, staffId) =>
    count + getStaffProgressSummary(staffId).completedSteps, 0) + proofCompleted;
  
  const assignedRoleKey = project.assignedStaffRoles?.[String(currentUser?.id)];
  const currentProjectRole = roles.find(role => role.roleKey === assignedRoleKey);
  const isProjectReadOnly = !isAdmin && project.status === 'COMPLETED';
  const canCompleteChecklist = !isProjectReadOnly && (isAdmin || currentProjectRole?.permissions.includes('complete_checklist_and_notes'));
  const canAddChecklistSteps = !isProjectReadOnly && (isAdmin || currentProjectRole?.permissions.includes('add_checklist_steps'));
  const canChangeProjectStatus = isAdmin;
  const canUploadDocuments = !isProjectReadOnly && (isAdmin || currentProjectRole?.permissions.includes('upload_project_documents'));
  const progressPercent = totalChecklistItems > 0
    ? Math.min(100, Math.round((completedChecklistItems / totalChecklistItems) * 100))
    : 0;
  const visibleAssignedStaff = isAdmin || !currentUser
    ? (project.assignedStaff || [])
    : (project.assignedStaff || []).filter(staff => Number(staff.id) === Number(currentUser?.id));
  const availableStaffMembers = staffMembers.filter(member =>
    member.status !== 'INACTIVE'
    || (project.assignedStaffIds || (project.assignedStaff || []).map(assigned => assigned.id))
      .some(id => Number(id) === Number(member.id))
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 font-medium text-slate-300 hover:text-blue-400 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Projects</span>
          </button>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
          <span className="truncate font-mono text-slate-400">{project.projectCode}</span>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openProjectEditor}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-blue-500 hover:bg-slate-700 transition"
          >
            <Pencil className="h-3.5 w-3.5 text-blue-400" />
            Edit Project
          </button>
        )}
      </div>

      <section aria-label="Project overview" className="overflow-hidden rounded-lg border border-slate-700 bg-[#111827]">
        <div className="border-b border-slate-800 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-blue-900/60 text-blue-300">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-slate-400">Project / Work order</div>
              <h1 className="mt-1 break-words text-xl font-semibold tracking-tight text-white sm:text-2xl">{project.title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                {project.description || 'No detailed scope outlined.'}
              </p>
            </div>
            <StatusBadge status={project.status} requiresReview={project.requiresReview} size="md" />
          </div>
        </div>
        {project.requiresReview && (
          <div role="status" className="border-t border-amber-800 bg-amber-950/40 px-5 py-3 text-xs text-amber-300 sm:px-6">
            Saved status is Completed, but checklist sign-offs, document proof, or administrator approval need review.
          </div>
        )}
        {isProjectReadOnly && (
          <div role="status" className="border-t border-slate-700 bg-slate-900 px-5 py-3 text-xs text-slate-300 sm:px-6">
            This completed project is read-only. Ask an administrator to reopen it before making changes.
          </div>
        )}

        <div className="grid gap-x-6 gap-y-4 px-5 py-5 sm:grid-cols-2 sm:px-6 xl:grid-cols-4">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-400">Work order</div>
            <div className="mt-1.5 break-words font-mono text-sm font-semibold text-blue-300">{project.projectCode}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <ProjectTypeBadge type={project.projectType} showCategory />
              <PriorityBadge priority={project.priority} />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400"><Calendar className="h-3.5 w-3.5" /> Maintenance window</div>
            <div className="mt-1.5 break-words text-xs font-medium leading-5 text-slate-100">
              {project.maintenanceWindowStart
                ? `${new Date(project.maintenanceWindowStart).toLocaleString()}${project.maintenanceWindowEnd ? ' to ' + new Date(project.maintenanceWindowEnd).toLocaleString() : ''}`
                : 'Flexible / Not Locked'}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400"><Clock className="h-3.5 w-3.5" /> Downtime impact</div>
            <div className="mt-1.5 text-sm font-medium text-slate-100">
              {project.expectedDowntimeMinutes > 0 ? `${project.expectedDowntimeMinutes} Minutes` : '0 Minutes (Hitless)'}
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
              <span>Work progress</span>
              <span className="font-semibold text-blue-300">{progressPercent}%</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-100">{completedChecklistItems} of {totalChecklistItems} items</div>
            <div role="progressbar" aria-label="Work progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent} className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        </div>
        <nav aria-label="Project sections" className="flex gap-1 overflow-x-auto border-t border-slate-800 px-3 sm:px-4">
          {[
            ['project-checklist', 'Checklist'],
            ['project-team', 'Team & equipment'],
            ['project-documents', 'Documents'],
            ['project-activity', 'Activity']
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="shrink-0 border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-slate-400 hover:border-blue-400 hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
              {label}
            </a>
          ))}
        </nav>
      </section>

      <div className="project-workspace-grid">
      <section id="project-team" aria-label="Team and equipment" className="project-workspace-team grid grid-cols-1 gap-4">
        {/* Linked DC Assets */}
        <div className="p-4 rounded-lg bg-[#111827] border border-slate-700 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-bold text-white">DC Equipment & Racks</h3>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              {(project.linkedAssets || []).length} Tagged
            </span>
          </div>

          <div className="space-y-1.5 flex-1">
            {(project.linkedAssets || []).length > 0 ? (
              project.linkedAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="p-3 rounded-md bg-slate-900 border border-slate-800 flex items-start justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1">
                      <span className="font-mono font-bold text-cyan-300">{asset.assetTag}</span>
                      <span className="text-[8px] uppercase font-bold px-1 py-0.1 rounded bg-slate-700 text-slate-300">
                        {asset.assetType}
                      </span>
                    </div>
                    <div className="font-bold text-white">{asset.name}</div>
                    <div className="text-xs text-slate-400 font-mono">
                      Location: <span className="text-slate-200">{asset.rackLocation}</span>
                    </div>
                  </div>
                  <div className="text-right text-xs font-mono text-slate-400">
                    <div>IP: {asset.ipAddress || 'DHCP'}</div>
                    <div className="text-slate-500">{asset.managementIp}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-xs text-slate-500">
                No DC hardware linked.
              </div>
            )}
          </div>
        </div>

        {/* Assigned DC Staff Members */}
        <div className="p-4 rounded-lg bg-[#111827] border border-slate-700 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-bold text-white">Assigned DC Engineers</h3>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              {visibleAssignedStaff.length} Engineers
            </span>
          </div>

          <div className="space-y-1.5 flex-1">
            {visibleAssignedStaff.length > 0 ? (
              visibleAssignedStaff.map((staff) => (
                <div
                  key={staff.id}
                  className="p-3 rounded-md bg-slate-900 border border-slate-800 flex flex-wrap gap-3 items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-slate-800 border border-blue-500/40 flex items-center justify-center font-bold text-xs text-cyan-300">
                      {staff.avatar || staff.fullName[0]}
                    </div>
                    <div>
                      <div className="font-bold text-white flex items-center gap-1">
                        {staff.fullName}
                        {staff.role === 'ADMIN' && (
                          <span className="text-[8px] bg-amber-900 text-amber-300 border border-amber-700 px-1 rounded font-mono font-bold">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">{staff.title}</div>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-400 font-mono flex flex-col items-end gap-1">
                    {isAdmin ? (
                      <>
                        <select
                          aria-label={`Assigned engineer for ${staff.fullName}`}
                          value={staff.id}
                          onChange={event => handleAssignedStaffChange(staff.id, event.target.value)}
                          disabled={savingStaffId === staff.id}
                          className="max-w-40 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-cyan-300 disabled:opacity-50"
                        >
                          {availableStaffMembers
                            .filter(member => Number(member.id) === Number(staff.id)
                              || !(project.assignedStaffIds || []).some(id => Number(id) === Number(member.id)))
                            .map(member => (
                              <option key={member.id} value={member.id}>
                                {member.fullName} ({member.username || member.title || member.id})
                              </option>
                            ))}
                        </select>
                        <span className="text-[10px] text-cyan-300">
                          {roles.find(role => role.roleKey === (project.assignedStaffRoles?.[String(staff.id)] || staff.projectRole))?.name || 'Role unavailable'}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] text-cyan-300">
                        {roles.find(role => role.roleKey === (project.assignedStaffRoles?.[String(staff.id)] || staff.projectRole))?.name || 'Role unavailable'}
                      </span>
                    )}
                    <div>{staff.phone || 'NOC Ext'}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-xs text-slate-500">
                No engineers assigned yet.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Per-person progress */}
      {participants.length > 0 && (
        <div className="project-workspace-progress p-4 rounded-lg bg-[#111827] border border-slate-700 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              <h3 className="text-sm font-bold text-white">Individual checklist progress</h3>
            </div>
            <span className="text-xs text-slate-400">
              {isAdmin ? 'Each assigned user must sign off' : 'Your checklist progress'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {participants.map((staff) => {
              const staffId = Number(staff.id);
              const progress = getStaffProgressSummary(staffId);
              const isComplete = progress.percentage === 100;
              
              return (
                <div key={staffId} className={`p-3 rounded-md border ${isComplete ? 'bg-emerald-950/40 border-emerald-700' : 'bg-slate-900 border-slate-800'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-xs font-bold text-amber-300">
                      {staff?.avatar || staff?.fullName?.slice(0, 2) || '?'}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1">
                        {staff?.fullName || 'Unknown'}
                        {isComplete && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">{staff?.title || ''}</div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-300">Progress</span>
                      <span className="text-xs font-mono font-bold text-white">
                        {progress.completedSteps}/{progress.totalSteps} ({progress.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${isComplete ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${progress.percentage}%` }}
                      />
                    </div>
                    {isComplete && (
                      <div className="text-xs text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Progress complete
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step-by-Step Execution Checklist */}
      <section id="project-checklist" aria-label="Execution checklist" className="project-workspace-checklist p-4 sm:p-5 rounded-lg bg-[#111827] border border-slate-700 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-white">Execution checklist</h2>
            <p className="mt-1 text-xs text-slate-400">
              Verify and sign off on each milestone with notes
            </p>
          </div>
          <div className="text-xs font-medium text-slate-200 bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700">
            {completedChecklistItems} / {totalChecklistItems} Done
          </div>
        </div>
        {!isAdmin && !isProjectReadOnly && currentUser && currentProjectRole && !canCompleteChecklist && (
          <p role="status" className="text-xs text-amber-400">
            Your project role does not allow checklist sign-off. Contact an administrator.
          </p>
        )}

{/* Render Checklist Stages */}
        <div className="space-y-3">
          {stages.map((stage) => {
            const stepsInStage = (project.checklists || []).filter(c => c.stage === stage.key);
            if (stepsInStage.length === 0) return null;

            const stageTotal = stepsInStage.length * participantIds.length;
            const stageCompleted = participantIds.reduce((count, staffId) =>
              count + stepsInStage.filter(step => staffProgress[staffId]?.checklistSteps?.[step.id]?.isCompleted).length, 0);

            return (
              <div key={stage.key} className="space-y-1">
                <div className={`text-xs font-bold uppercase tracking-wider ${stage.color} flex flex-wrap items-center gap-2 py-2`}>
                  <span>{stage.title}</span>
                  <span className="text-xs text-slate-500 font-mono">
                    ({stageCompleted}/{stageTotal})
                  </span>
                </div>

                <div className="space-y-1.5">
                  {stepsInStage.map((step) => {
                    const isSaving = savingStepId === step.id;
                    
                    // Get per-staff completion status for this step
                    const staffStepStatus = {};
                    participantIds.forEach(staffId => {
                      const progress = staffProgress[staffId];
                      if (progress?.checklistSteps) {
                        staffStepStatus[staffId] = progress.checklistSteps[step.id]?.isCompleted || false;
                      }
                    });

                    const allStaffCompleted = participantIds.length > 0 && participantIds.every(staffId => staffStepStatus[staffId]);
                    const stepIsComplete = allStaffCompleted;

                    return (
                      <div
                        key={step.id}
                        className={`p-3 rounded-md border transition-colors duration-100 ${
                          stepIsComplete
                            ? 'bg-slate-950/40 border-emerald-800 text-slate-400'
                            : 'bg-slate-900 border-slate-800 text-white'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {/* Per-Staff Checkboxes or Global Checkbox */}
                          <div className="flex flex-col gap-1 mt-0.5 flex-shrink-0 min-w-[80px] sm:min-w-[100px]">
                            {participants.map((staff) => {
                                const staffId = Number(staff.id);
                                const isCompleted = staffStepStatus[staffId] || false;
                                const isCurrentUserStaff = currentUser && Number(currentUser.id) === Number(staffId);
                                const canToggle = canCompleteChecklist && isCurrentUserStaff;
                                
                                return (
                                  <div key={staffId} className="flex items-center gap-1.5 text-xs">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleStaffChecklist(step.id, staffId)}
                                      disabled={!canToggle || isSaving}
                                      className="transition-colors duration-100"
                                      title={canToggle
                                        ? (isCompleted ? `${staff?.fullName || 'Staff'} completed - click to re-open` : `Mark complete for ${staff?.fullName || 'Staff'}`)
                                        : `${staff?.fullName || 'Staff'}: ${isCompleted ? 'completed' : 'pending'}`}
                                    >
                                      {isCompleted ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                      ) : (
                                        <Circle className="w-4 h-4 text-slate-600 hover:text-cyan-400" />
                                      )}
                                    </button>
                                    <span className={`truncate ${isCompleted ? 'text-emerald-400 line-through' : 'text-slate-400'}`}>
                                      {isAdmin && isCurrentUserStaff ? 'Admin (you)' : (staff?.fullName?.split(' ')[0] || 'Staff')}
                                    </span>
                                  </div>
                                );
                              })}
                          </div>

                          {/* Task Description & Meta */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className={`text-xs font-semibold leading-relaxed ${stepIsComplete ? 'line-through text-slate-400' : 'text-white'}`}>
                                Step #{step.stepNumber}: {step.taskDescription}
                              </span>
                              {stepIsComplete && (
                                <span className="text-xs text-emerald-400 font-mono bg-emerald-900 px-1.5 py-0.2 rounded border border-emerald-700">
                                  {isAdmin ? 'All sign-offs complete' : 'Your sign-off complete'}
                                </span>
                              )}
                            </div>

                            {/* Execution Notes / Command Output Field */}
                            {canCompleteChecklist && <div className="pt-0.5 flex items-center gap-1">
                              <input
                                type="text"
                                value={editingNotes[step.id] !== undefined ? editingNotes[step.id] : (step.notes || '')}
                                onChange={(e) => setEditingNotes({ ...editingNotes, [step.id]: e.target.value })}
                                placeholder="Execution notes..."
                                className="min-w-0 flex-1 px-2 py-1 rounded bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500 font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveStepNote(step.id)}
                                disabled={isSaving}
                                className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-xs text-slate-300 font-bold transition-colors duration-100 flex items-center gap-0.5 flex-shrink-0"
                              >
                                <Save className="w-2.5 h-2.5" />
                                <span>Save</span>
                              </button>
                            </div>}
                            {isProjectReadOnly && step.notes && (
                              <p className="pt-0.5 text-xs text-slate-400 whitespace-pre-wrap">{step.notes}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Custom Step Form */}
        {canAddChecklistSteps && <form onSubmit={handleAddStep} className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
          <select
            value={newStepStage}
            onChange={(e) => setNewStepStage(e.target.value)}
            className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
          >
            <option value="PRE_CHECKS">Pre-Checks</option>
            <option value="IMPLEMENTATION">Implementation</option>
            <option value="POST_VERIFICATION">Post-Verification</option>
          </select>
          <input
            type="text"
            required
            value={newStepText}
            onChange={(e) => setNewStepText(e.target.value)}
            placeholder="Add technical step..."
            className="flex-1 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors duration-100"
          >
            <Plus className="w-3 h-3" />
            <span>Add Step</span>
          </button>
        </form>}
      </section>

      {/* Project Audit Log & Activity Trail */}
      <section id="project-activity" aria-label="Project activity" className="project-workspace-activity p-4 sm:p-5 rounded-lg bg-[#111827] border border-slate-700 space-y-3">
        <div className="flex items-center gap-1">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-bold text-white">Audit Trail</h2>
        </div>
        <div className="space-y-1.5">
          {(project.activityLogs || []).length > 0 ? (
            project.activityLogs.map((log) => (
              <div key={log.id} className="p-2 rounded bg-slate-800 border border-slate-700 flex items-start gap-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1 flex-shrink-0"></span>
                <div className="flex-1">
                  <div className="text-slate-200">{log.details}</div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500">No activity logged yet.</div>
          )}
        </div>
      </section>

      {/* Document Proof Upload */}
      <section id="project-documents" aria-label="Project documents" className="project-workspace-documents p-4 sm:p-5 rounded-lg bg-[#111827] border border-slate-700 space-y-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <CloudUpload className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Attach Document Proof</h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            {projectImages.length} Attached
          </span>
        </div>

        {/* File Upload Input */}
        {canUploadDocuments && <label className="flex items-center gap-2 px-3 py-2 rounded-md border border-dashed border-slate-600 bg-slate-900 text-slate-300 hover:border-blue-400 hover:text-blue-300 transition cursor-pointer text-xs font-medium">
          <CloudUpload className="w-3 h-3" />
          <span>{uploadingImages ? 'Uploading...' : 'Select your document / image'}</span>
          <input
            type="file"
            accept="image/*,application/pdf,.doc,.docx,.txt,.csv"
            multiple
            disabled={uploadingImages}
            className="hidden"
            onChange={handleUploadDocument}
          />
        </label>}
        <p className="text-xs text-slate-400 mt-0.5">
          Each assigned user must upload their own proof. Administrators can review all uploads; other users can see only their own.
        </p>
        {!isProjectReadOnly && !canUploadDocuments && participantIds.includes(Number(currentUser?.id)) && (
          <p role="status" className="text-xs text-amber-400">Your project role does not allow document uploads. Contact an administrator.</p>
        )}

        <div className="space-y-4">
          {participants.map(staff => {
            const documents = projectImages.filter(image => Number(image.uploadedBy) === Number(staff.id));
            const isOwn = Number(staff.id) === Number(currentUser?.id);
            return (
              <div key={staff.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-200">{isOwn ? 'Your proof' : `${staff.fullName} - proof`}</span>
                  <span className={documents.length ? 'text-emerald-400' : 'text-amber-400'}>
                    {documents.length ? `${documents.length} attached` : 'Proof required'}
                  </span>
                </div>
                {documents.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {documents.map(image => (
                      <DocumentCard key={image.id} projectId={projectId} image={image} isAdmin={isAdmin} onDelete={handleDeleteImage} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {isAdmin && projectImages.some(image => !participantIds.includes(Number(image.uploadedBy))) && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-200">Other or uncredited uploads (not counted as assigned proof)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {projectImages.filter(image => !participantIds.includes(Number(image.uploadedBy))).map(image => (
                  <DocumentCard key={image.id} projectId={projectId} image={image} isAdmin={isAdmin} onDelete={handleDeleteImage} />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 p-6 bg-slate-900/50 border-t border-slate-800 rounded-b-xl">
          {(() => {
            const hasRequiredDocs = participantIds.length > 0 && proofCompleted === participantIds.length;
            const allChecklistsDone = participantIds.length > 0
              && (project.checklists || []).length > 0
              && participantIds.every(staffId => getStaffProgressSummary(staffId).percentage === 100);
            const canApprove = allChecklistsDone && hasRequiredDocs && project.status !== 'CANCELLED';
            if (!canChangeProjectStatus) return null;

            return (
              <>
                {(project.status !== 'COMPLETED' || project.requiresReview) && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange('COMPLETED')}
                    disabled={!canApprove}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition border border-emerald-600 bg-emerald-900/20 text-emerald-400 hover:text-emerald-300 hover:border-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {project.status === 'COMPLETED' ? 'Approve completion' : 'Complete'}
                  </button>
                )}
                {project.status === 'COMPLETED' && (
                  <button type="button" onClick={() => handleStatusChange('INPROCESS')}
                    className="px-4 py-2 rounded-lg text-sm font-semibold border border-slate-600 text-slate-300 hover:bg-slate-800">
                    Uncomplete
                  </button>
                )}
                {!canApprove && (project.status !== 'COMPLETED' || project.requiresReview) && (
                  <span className="text-xs text-slate-400">All assigned users must complete each step and upload their own document proof.</span>
                )}
              </>
            );
          })()}
        </div>
      </section>
      </div>

      {isEditOpen && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <form
            onSubmit={handleSaveProject}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#111827] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-[#0E1526] px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-white">Edit Project</h2>
                <p className="text-xs text-slate-400 mt-1">{project.projectCode}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close project editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {editError && (
                <div role="alert" className="rounded-lg border border-rose-800 bg-rose-950/60 p-3 text-xs text-rose-300">
                  {editError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Project title *</label>
                <input
                  required
                  value={editForm.title}
                  onChange={event => setEditForm({ ...editForm, title: event.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={event => setEditForm({ ...editForm, description: event.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-cyan-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Priority</label>
                  <select
                    value={editForm.priority}
                    onChange={event => setEditForm({ ...editForm, priority: event.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  >
                    {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Status</label>
                  <select
                    value={editForm.status}
                    onChange={event => setEditForm({ ...editForm, status: event.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  >
                    {[
                      ['PLANNING', 'Planning'],
                      ['APPROVED', 'Approved'],
                      ['INPROCESS', 'In process'],
                      ['TESTING', 'Testing'],
                      ['COMPLETED', 'Completed'],
                      ['CANCELLED', 'Cancelled']
                    ].map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                    {!['PLANNING', 'APPROVED', 'INPROCESS', 'TESTING', 'COMPLETED', 'CANCELLED'].includes(editForm.status) && (
                      <option value={editForm.status}>{editForm.status}</option>
                    )}
                  </select>
                </div>
              </div>
              <div className="space-y-2 rounded-lg border border-slate-700 bg-slate-900/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-semibold text-slate-300">Assigned DC Engineers</label>
                    <p className="mt-1 text-[10px] text-slate-500">Select the staff assigned to this project. Project roles are assigned automatically.</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-blue-800 bg-blue-950 px-2 py-0.5 text-[10px] font-mono text-blue-300">
                    {editForm.assignedStaffIds.length} Selected
                  </span>
                </div>
                <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {availableStaffMembers.map(member => {
                    const isAssigned = editForm.assignedStaffIds.some(id => Number(id) === Number(member.id));
                    return (
                      <label
                        key={member.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2 text-xs transition ${
                          isAssigned
                            ? 'border-cyan-700 bg-cyan-950/40 text-white'
                            : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isAssigned}
                          onChange={() => handleEditStaffToggle(member.id)}
                          className="accent-cyan-500"
                        />
                        <span className="min-w-0 flex-1 truncate">
                          <span className="font-semibold">{member.fullName}</span>
                          {member.title && <span className="ml-1 text-slate-500">· {member.title}</span>}
                        </span>
                        {member.role === 'ADMIN' && (
                          <span className="shrink-0 rounded border border-amber-800 bg-amber-950 px-1 text-[9px] text-amber-300">Admin</span>
                        )}
                      </label>
                    );
                  })}
                  {availableStaffMembers.length === 0 && (
                    <div className="py-3 text-center text-xs text-slate-500">No active staff members available.</div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Maintenance window start</label>
                  <input
                    type="datetime-local"
                    value={editForm.maintenanceWindowStart}
                    onChange={event => setEditForm({ ...editForm, maintenanceWindowStart: event.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Maintenance window end</label>
                  <input
                    type="datetime-local"
                    min={editForm.maintenanceWindowStart || undefined}
                    value={editForm.maintenanceWindowEnd}
                    onChange={event => setEditForm({ ...editForm, maintenanceWindowEnd: event.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Expected downtime (minutes)</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.expectedDowntimeMinutes}
                  onChange={event => setEditForm({ ...editForm, expectedDowntimeMinutes: event.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Rollback plan</label>
                <textarea
                  rows={3}
                  value={editForm.rollbackPlan}
                  onChange={event => setEditForm({ ...editForm, rollbackPlan: event.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-800 px-5 py-4">
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                disabled={savingProject}
                className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProject}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {savingProject ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function createProjectEditForm(project) {
  return {
    title: project.title || '',
    description: project.description || '',
    priority: project.priority || 'MEDIUM',
    status: project.status || 'PLANNING',
    maintenanceWindowStart: toDateTimeLocal(project.maintenanceWindowStart),
    maintenanceWindowEnd: toDateTimeLocal(project.maintenanceWindowEnd),
    expectedDowntimeMinutes: project.expectedDowntimeMinutes || 0,
    rollbackPlan: project.rollbackPlan || '',
    assignedStaffIds: (project.assignedStaffIds || (project.assignedStaff || []).map(member => member.id)).map(Number),
    assignedStaffRoles: { ...(project.assignedStaffRoles || {}) }
  };
}

