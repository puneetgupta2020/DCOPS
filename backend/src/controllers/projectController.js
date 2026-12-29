const { db } = require('../config/db');
const { roleMatchesProject } = require('../utils/projectRoles');
const { getVisibleProjects } = require('../middleware/projectRole');

async function normalizeProjectRoles(assignedStaffIds, assignedStaffRoles = {}, project) {
  if (!Array.isArray(assignedStaffIds)) {
    throw new Error('Assigned staff must be provided as a list.');
  }
  if (!assignedStaffRoles || typeof assignedStaffRoles !== 'object' || Array.isArray(assignedStaffRoles)) {
    throw new Error('Project roles must be provided as a user-to-role map.');
  }

  const roles = {};
  for (const id of assignedStaffIds || []) {
    const roleKey = assignedStaffRoles[String(id)];
    if (!roleKey) {
      throw new Error(`A project role must be selected for user ${id}.`);
    }
    const role = await db.getRoleByKey(roleKey);
    if (!role || !role.isActive) {
      throw new Error(`Selected project role for user ${id} is not active.`);
    }
    if (!roleMatchesProject(role, project)) {
      throw new Error(`Selected project role for user ${id} does not apply to this category and service.`);
    }
    roles[String(id)] = roleKey;
  }
  return roles;
}

function getValidPrimaryStaffIds(primaryStaffIds, assignedStaffIds) {
  if (!Array.isArray(primaryStaffIds) || !Array.isArray(assignedStaffIds)) return null;

  const primaryIds = primaryStaffIds.map(Number);
  const assignedIds = assignedStaffIds.map(Number);
  if (primaryIds.length !== 2
    || new Set(primaryIds).size !== 2
    || primaryIds.some((id) => !Number.isInteger(id) || id <= 0 || !assignedIds.includes(id))) {
    return null;
  }
  return primaryIds;
}

function getAssignedStaffIds(project) {
  return [...new Set((project.assignedStaffIds || []).map(Number))];
}

function hasCompletedChecklist(steps, progress) {
  return steps.length > 0 && steps.every(step =>
    progress?.checklistSteps?.[String(step.id)]?.isCompleted === true
  );
}

function maintenanceWindowError(start, end) {
  const hasStart = start !== null && start !== undefined && start !== '';
  const hasEnd = end !== null && end !== undefined && end !== '';
  if (!hasStart && !hasEnd) return null;
  if (!hasStart || !hasEnd) return 'Enter both maintenance window start and end times, or leave both blank.';
  if (!((typeof start === 'string' || start instanceof Date) && (typeof end === 'string' || end instanceof Date))) {
    return 'Enter valid maintenance window start and end times.';
  }
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) {
    return 'Enter valid maintenance window start and end times.';
  }
  return endTime <= startTime ? 'Maintenance window end must be after its start.' : null;
}

function hasRequiredProof(project, images) {
  const assignedIds = getAssignedStaffIds(project);
  const uploaders = new Set(images.map(image => Number(image.uploadedBy)));
  return assignedIds.length > 0 && assignedIds.every(id => uploaders.has(id));
}

function requiresChecklistReview(project, progress, images) {
  const steps = project.checklists || [];
  const assignedIds = getAssignedStaffIds(project);
  const assignedDone = steps.length > 0 && assignedIds.length > 0 && assignedIds.every(id =>
    hasCompletedChecklist(steps, progress[String(id)])
  );
  return !assignedDone || !project.checklistApprovedBy || !hasRequiredProof(project, images);
}

exports.getProjects = async (req, res) => {
  try {
    const { type, category, service, status, priority, search, staffId } = req.query;
    let projects = await getVisibleProjects(req.user);

    const summaries = projects.length ? await db.getStaffProgressSummaries() : [];
    const images = projects.length && (req.user.role === 'ADMIN' || projects.some(project => project.status === 'COMPLETED'))
      ? await db.getProjectImagesAll() : [];
    const imagesByProject = new Map();
    for (const image of images) {
      if (!imagesByProject.has(Number(image.projectId))) imagesByProject.set(Number(image.projectId), []);
      imagesByProject.get(Number(image.projectId)).push(image);
    }
    const summariesByProject = new Map();
    for (const summary of summaries) {
      const current = summariesByProject.get(summary.project_id) || new Map();
      current.set(Number(summary.staff_id), summary);
      summariesByProject.set(summary.project_id, current);
    }

    projects = projects.map(p => {
      const isDualProgress = (p.primaryStaffIds || []).length === 2;
      const projectSummaries = summariesByProject.get(p.id) || new Map();
      const assignedIds = getAssignedStaffIds(p);
      const stepsPerPerson = Number(p.totalSteps) || 0;
      const assignedCompleted = assignedIds.reduce((sum, id) =>
        sum + Number(projectSummaries.get(id)?.completed_steps || 0), 0);
      const ownSummary = projectSummaries.get(Number(req.user.id));
      const allAssignedDone = stepsPerPerson > 0 && assignedIds.length > 0 && assignedIds.every(id =>
        Number(projectSummaries.get(id)?.completed_steps || 0) === stepsPerPerson
      );
      const proofComplete = hasRequiredProof(p, imagesByProject.get(Number(p.id)) || []);
      const requiresReview = p.status === 'COMPLETED' && (
        !allAssignedDone || !p.checklistApprovedBy || !proofComplete
      );
      const readyForApproval = allAssignedDone && proofComplete && p.status !== 'CANCELLED'
        && (p.status !== 'COMPLETED' || requiresReview);
      const totalSteps = req.user.role === 'ADMIN' ? stepsPerPerson * assignedIds.length : stepsPerPerson;
      const completedSteps = req.user.role === 'ADMIN'
        ? assignedCompleted
        : Number(ownSummary?.completed_steps || 0);
      p = { ...p, isDualProgress, requiresReview, totalSteps, completedSteps,
        progressPercentage: totalSteps ? Math.round(completedSteps / totalSteps * 100) : 0 };
      if (req.user.role === 'ADMIN') p.readyForApproval = readyForApproval;
      delete p.checklistApprovedBy;
      if (req.user.role !== 'ADMIN') {
        const visibleAssignedStaffIds = (p.assignedStaffIds || [])
          .map(Number)
          .filter(id => id === Number(req.user.id));
        const visiblePrimaryStaffIds = (p.primaryStaffIds || [])
          .map(Number)
          .filter(id => id === Number(req.user.id));
        p = {
          ...p,
          assignedStaffIds: visibleAssignedStaffIds,
          primaryStaffIds: visiblePrimaryStaffIds,
          assignedStaffRoles: {
            [String(req.user.id)]: p.assignedStaffRoles?.[String(req.user.id)]
          },
          assignedStaff: (p.assignedStaff || []).filter(
            staff => Number(staff.id) === Number(req.user.id)
          )
        };
      }
      return p;
    });

    if (type && type !== 'ALL') {
      projects = projects.filter(p => p.projectType === type);
    }
    if (category && category !== 'ALL') {
      projects = projects.filter(p => (p.category || '').toUpperCase() === category.toUpperCase());
    }
    if (service && service !== 'ALL') {
      projects = projects.filter(p => (p.service || '').toUpperCase() === service.toUpperCase());
    }
    if (status && status !== 'ALL') {
      projects = projects.filter(p => {
        if (status === 'PLANNING' || status === 'PLANNED') {
          return p.status === 'PLANNING' || p.status === 'PLANNED';
        }
        if (status === 'INPROCESS' || status === 'IN_PROGRESS') {
          return p.status === 'INPROCESS' || p.status === 'IN_PROGRESS';
        }
        return p.status === status;
      });
    }
    if (priority && priority !== 'ALL') {
      projects = projects.filter(p => p.priority === priority);
    }
    if (staffId) {
      projects = projects.filter(p => (p.assignedStaffIds || []).includes(Number(staffId)));
    }
    if (search) {
      const q = search.toLowerCase();
      projects = projects.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.projectCode.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    res.json({ success: true, count: projects.length, data: projects });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProjectById = async (req, res) => {
  try {
    const project = await db.getProjectById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Data Center Project not found' });
    }
    if (req.user.role !== 'ADMIN') {
      const roleKey = project.assignedStaffRoles?.[String(req.user.id)];
      const role = roleKey ? await db.getRoleByKey(roleKey) : null;
      if (!(project.assignedStaffIds || []).includes(Number(req.user.id))
        || !role
        || !role.isActive
        || !role.permissions.includes('view_assigned_projects')
        || !roleMatchesProject(role, project)) {
        return res.status(403).json({ success: false, message: 'You do not have access to this project.' });
      }
    }
    project.isDualProgress = (project.primaryStaffIds || []).length === 2;
    if (project.status === 'COMPLETED') {
      const [progress, images] = await Promise.all([
        db.getStaffProgress(req.params.id),
        db.getProjectImages(req.params.id)
      ]);
      project.requiresReview = requiresChecklistReview(project, progress, images);
    } else {
      project.requiresReview = false;
    }
    delete project.checklistApprovedBy;
    if (req.user.role !== 'ADMIN') {
      const visibleAssignedStaffIds = (project.assignedStaffIds || [])
        .map(Number)
        .filter(id => id === Number(req.user.id));
      const visiblePrimaryStaffIds = (project.primaryStaffIds || [])
        .map(Number)
        .filter(id => id === Number(req.user.id));
      project.assignedStaffIds = visibleAssignedStaffIds;
      project.primaryStaffIds = visiblePrimaryStaffIds;
      project.assignedStaffRoles = {
        [String(req.user.id)]: project.assignedStaffRoles?.[String(req.user.id)]
      };
      project.assignedStaff = (project.assignedStaff || []).filter(
        staff => Number(staff.id) === Number(req.user.id)
      );
    }
    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createProject = async (req, res) => {
  try {
    const {
      title,
      description,
      projectType,
      category,
      categoryKey,
      service,
      priority,
      status,
      maintenanceWindowStart,
      maintenanceWindowEnd,
      expectedDowntimeMinutes,
      rollbackPlan,
      assignedStaffIds,
      primaryStaffIds,
      assignedStaffRoles,
      linkedLocationIds,
      linkedAssetIds
    } = req.body;

    if (!title || !projectType) {
      return res.status(400).json({
        success: false,
        message: 'Project Title and Project Type are required'
      });
    }
    if (typeof status === 'string' && status.trim().toUpperCase() === 'COMPLETED') {
      return res.status(400).json({ success: false, message: 'A new project cannot be completed before checklist sign-off.' });
    }
    const windowError = maintenanceWindowError(maintenanceWindowStart, maintenanceWindowEnd);
    if (windowError) return res.status(400).json({ success: false, message: windowError });

    const staffIds = assignedStaffIds || [req.user.id];
    const primaryIds = getValidPrimaryStaffIds(primaryStaffIds, staffIds);
    if (!primaryIds) {
      return res.status(400).json({
        success: false,
        message: 'Exactly 2 assigned Primary Engineers are required for dual-progress tracking.'
      });
    }

    let projectRoles;
    try {
      projectRoles = await normalizeProjectRoles(staffIds, assignedStaffRoles, { category, categoryKey, domain: service });
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    const createdProject = await db.createProject({
      title,
      description,
      projectType,
      category,
      categoryKey,
      domain: service,
      priority: priority || 'MEDIUM',
      status: status || 'PLANNING',
      maintenanceWindowStart: maintenanceWindowStart || null,
      maintenanceWindowEnd: maintenanceWindowEnd || null,
      expectedDowntimeMinutes: expectedDowntimeMinutes || 0,
      rollbackPlan: rollbackPlan || 'Maintain regular failover procedures and backup configs before execution.',
      assignedStaffIds: staffIds,
      primaryStaffIds: primaryIds,
      assignedStaffRoles: projectRoles,
      linkedLocationIds: linkedLocationIds || [],
      linkedAssetIds: linkedAssetIds || [],
      createdBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Data Center Project successfully initiated',
      data: createdProject
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    if (req.body.status !== undefined) {
      if (typeof req.body.status !== 'string' || !req.body.status.trim()) {
        return res.status(400).json({ success: false, message: 'Project status must be a non-empty string.' });
      }
      req.body.status = req.body.status.trim().toUpperCase();
    }
    if (req.body.assignedStaffRoles !== undefined
      || req.body.assignedStaffIds !== undefined
      || req.body.primaryStaffIds !== undefined) {
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: 'Only Data Center Administrators can assign project members and roles.'
        });
      }

      const currentProject = await db.getProjectById(req.params.id);
      if (!currentProject) {
        return res.status(404).json({ success: false, message: 'Project not found' });
      }
      const staffIds = req.body.assignedStaffIds !== undefined
        ? req.body.assignedStaffIds
        : currentProject.assignedStaffIds;
      const primaryStaffIds = req.body.primaryStaffIds !== undefined
        ? req.body.primaryStaffIds
        : currentProject.primaryStaffIds;
      const primaryIds = getValidPrimaryStaffIds(primaryStaffIds, staffIds);
      if (!primaryIds) {
        return res.status(400).json({
          success: false,
          message: 'Exactly 2 assigned Primary Engineers are required for dual-progress tracking.'
        });
      }
      if (req.body.primaryStaffIds !== undefined) {
        req.body.primaryStaffIds = primaryIds;
      }
      try {
        const roleMap = req.body.assignedStaffRoles !== undefined
          ? req.body.assignedStaffRoles
          : currentProject.assignedStaffRoles;
          const roleScopeProject = {
            ...currentProject,
            category: req.body.category || currentProject.category,
            domain: req.body.domain || req.body.service || currentProject.domain
          };
          req.body.assignedStaffRoles = await normalizeProjectRoles(staffIds, roleMap, roleScopeProject);
      } catch (error) {
        return res.status(400).json({ success: false, message: error.message });
      }
    }

    if (req.body.maintenanceWindowStart !== undefined || req.body.maintenanceWindowEnd !== undefined) {
      const currentProject = req.project || await db.getProjectById(req.params.id);
      if (!currentProject) {
        return res.status(404).json({ success: false, message: 'Project not found' });
      }
      const start = req.body.maintenanceWindowStart !== undefined
        ? req.body.maintenanceWindowStart : currentProject.maintenanceWindowStart;
      const end = req.body.maintenanceWindowEnd !== undefined
        ? req.body.maintenanceWindowEnd : currentProject.maintenanceWindowEnd;
      const windowError = maintenanceWindowError(start, end);
      if (windowError) return res.status(400).json({ success: false, message: windowError });
      if (req.body.maintenanceWindowStart === '') req.body.maintenanceWindowStart = null;
      if (req.body.maintenanceWindowEnd === '') req.body.maintenanceWindowEnd = null;
    }

    if (req.user.role !== 'ADMIN') {
      const allowedFields = new Set(['status']);
      if (Object.keys(req.body).some(field => !allowedFields.has(field))) {
        return res.status(403).json({ success: false, message: 'Your project role only permits status changes through this endpoint.' });
      }
      if (req.body.status === 'COMPLETED') {
        return res.status(403).json({
          success: false,
          message: 'Only Data Center Administrators can mark a project as Completed.'
        });
      }
      if (req.body.status !== undefined) {
        const currentProject = req.project || await db.getProjectById(req.params.id);
        if (!currentProject) {
          return res.status(404).json({ success: false, message: 'Project not found' });
        }
        if (currentProject.status === 'COMPLETED') {
          return res.status(403).json({
            success: false,
            message: 'Only Data Center Administrators can reopen a completed project.'
          });
        }
      }
    }

    if (req.body.status === 'COMPLETED') {
      const currentProject = await db.getProjectById(req.params.id);
      if (!currentProject) {
        return res.status(404).json({ success: false, message: 'Project not found' });
      }
      const checklists = currentProject.checklists || [];
      if (req.body.assignedStaffIds !== undefined) {
        const users = await db.getUsers();
        currentProject.assignedStaffIds = req.body.assignedStaffIds;
        currentProject.assignedStaff = users.filter(user =>
          currentProject.assignedStaffIds.map(Number).includes(Number(user.id))
        );
      }
      const staffProgress = await db.getStaffProgress(req.params.id);
      const assignedIds = getAssignedStaffIds(currentProject);
      const assignedDone = assignedIds.length > 0 && assignedIds.every(staffId =>
        hasCompletedChecklist(checklists, staffProgress[String(staffId)])
      );
      if (!checklists.length || !assignedDone) {
        return res.status(400).json({
          success: false,
          message: 'Cannot mark project as Completed. All assigned users must complete their own checklist first.'
        });
      }
      // Attachment counts as a checklist item - document proof is mandatory
      const projectImages = await db.getProjectImages(req.params.id);
      if (!hasRequiredProof(currentProject, projectImages || [])) {
        return res.status(400).json({
          success: false,
          message: 'Cannot mark project as Completed. Each assigned user must upload their own document proof.'
        });
      }
    }

    const updated = await db.updateProject(req.params.id, {
      ...req.body,
      updatedBy: req.user.id
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.json({ success: true, message: 'Project updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const deleted = await db.deleteProject(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    res.json({ success: true, message: 'Project decommissioned/deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateChecklistStep = async (req, res) => {
  try {
    const { isCompleted, notes } = req.body;
    if (isCompleted !== undefined) {
      return res.status(400).json({ success: false, message: 'Checklist completion must be recorded separately for each user.' });
    }
    const stepExists = (req.project.checklists || []).some(step => String(step.id) === String(req.params.stepId));
    if (!stepExists) {
      return res.status(404).json({ success: false, message: 'Checklist step not found in this project.' });
    }
    const step = await db.updateChecklistStep(req.params.stepId, {
      isCompleted,
      notes,
      completedBy: req.user.id
    });
    if (!step) {
      return res.status(404).json({ success: false, message: 'Checklist step not found' });
    }
    res.json({ success: true, message: 'Checklist item updated', data: step });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addChecklistStep = async (req, res) => {
  try {
    const { stage, taskDescription, assignedTo } = req.body;
    if (!taskDescription) {
      return res.status(400).json({ success: false, message: 'Task description is required' });
    }
    const newStep = await db.addChecklistStep(req.params.id, {
      stage,
      taskDescription,
      assignedTo: assignedTo || req.user.id
    });
    res.status(201).json({ success: true, message: 'Checklist step added', data: newStep });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get per-staff progress for dual-progress tracking
exports.getStaffProgress = async (req, res) => {
  try {
    const projectId = req.params.id;
    const project = await db.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    
    // Verify user has access to this project
    if (req.user.role !== 'ADMIN') {
      const isAssigned = (project.assignedStaffIds || []).includes(Number(req.user.id));
      const isPrimary = (project.primaryStaffIds || []).includes(Number(req.user.id));
      if (!isAssigned && !isPrimary) {
        return res.status(403).json({ success: false, message: 'You do not have access to this project.' });
      }
    }
    
    const progress = await db.getStaffProgress(projectId);
    const visibleProgress = req.user.role === 'ADMIN'
      ? progress
      : Object.fromEntries(Object.entries(progress).filter(([staffId]) => Number(staffId) === Number(req.user.id)));
    res.json({ success: true, data: visibleProgress });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update specific staff member's checklist step (dual-progress)
exports.updateStaffChecklistStep = async (req, res) => {
  try {
    const { isCompleted } = req.body;
    const { id: projectId, staffId, stepId } = req.params;
    
    // Verify project exists
    const project = await db.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    
    if (Number(req.user.id) !== Number(staffId)) {
      return res.status(403).json({ success: false, message: 'You can only update your own progress.' });
    }
    if (!getAssignedStaffIds(project).includes(Number(staffId))) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this project.' });
    }
    if (typeof isCompleted !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Checklist completion must be true or false.' });
    }
    if (!(project.checklists || []).some(step => Number(step.id) === Number(stepId))) {
      return res.status(404).json({ success: false, message: 'Checklist step not found in this project.' });
    }
    
    const completedAt = isCompleted ? new Date() : null;
    const result = await db.updateStaffChecklistStep(projectId, Number(staffId), Number(stepId), isCompleted, completedAt);
    
    if (!result) {
      return res.status(404).json({ success: false, message: 'Checklist step not found' });
    }
    
    res.json({ success: true, message: 'Staff progress updated', data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
