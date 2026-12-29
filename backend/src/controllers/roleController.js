const { db } = require('../config/db');
const { ROLE_PERMISSIONS, createRoleKey, roleMatchesProject } = require('../utils/projectRoles');

function validationError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

async function normalizeRole(body = {}) {
  const name = String(body.name || '').trim();
  if (!name) {
    throw validationError('Role name is required.');
  }
  if (name.length > 100) {
    throw validationError('Role name must be 100 characters or fewer.');
  }

  const permissions = Array.isArray(body.permissions) ? [...new Set(body.permissions)] : [];
  if (permissions.some(permission => !ROLE_PERMISSIONS.includes(permission))) {
    throw validationError('One or more selected permissions are not supported.');
  }
  if (!permissions.includes('view_assigned_projects')) {
    throw validationError('Every project role must include permission to view assigned projects.');
  }

  const categoryKeys = Array.isArray(body.categoryKeys)
    ? [...new Set(body.categoryKeys.map(key => String(key).toUpperCase()))]
    : [];
  const serviceKeys = Array.isArray(body.serviceKeys)
    ? [...new Set(body.serviceKeys.map(key => String(key).toUpperCase()))]
    : [];
  const [categories, services] = await Promise.all([db.getCategories(), db.getServices()]);
  const validCategories = new Set(categories.map(category => category.categoryKey.toUpperCase()));
  const validServices = new Set(services.map(service => service.serviceKey.toUpperCase()));
  if (categoryKeys.some(key => !validCategories.has(key))) {
    throw validationError('Role scope contains an unknown project category.');
  }
  if (serviceKeys.some(key => !validServices.has(key))) {
    throw validationError('Role scope contains an unknown service.');
  }

  return {
    name,
    description: String(body.description || '').trim(),
    permissions,
    categoryKeys,
    serviceKeys
  };
}

function isDuplicateName(roles, name, exceptId) {
  return roles.some(role =>
    role.id !== exceptId && role.name.toLowerCase() === name.toLowerCase()
  );
}

exports.getRoles = async (req, res) => {
  try {
    const roles = await db.getRoles(req.user.role === 'ADMIN' && req.query.includeInactive === 'true');
    res.json({ success: true, data: roles });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createRole = async (req, res) => {
  try {
    const role = await normalizeRole(req.body);
    const roles = await db.getRoles(true);
    if (isDuplicateName(roles, role.name)) {
      return res.status(409).json({ success: false, message: 'A role with this name already exists.' });
    }

    let roleKey = createRoleKey(role.name);
    if (!roleKey) {
      return res.status(400).json({ success: false, message: 'Role name must contain letters or numbers.' });
    }
    if (await db.getRoleByKey(roleKey)) {
      roleKey = `${roleKey}_${Date.now().toString(36).toUpperCase()}`;
    }

    const created = await db.createRole({ ...role, roleKey }, req.user.id);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Failed to create role.' });
  }
};

exports.updateRole = async (req, res) => {
  try {
    const existing = await db.getRoleById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Role not found.' });
    }
    const role = await normalizeRole(req.body);
    const roles = await db.getRoles(true);
    if (isDuplicateName(roles, role.name, existing.id)) {
      return res.status(409).json({ success: false, message: 'A role with this name already exists.' });
    }

    const projects = await db.getProjects();
    const wouldRestrictAssignments = projects.some(project =>
      Object.values(project.assignedStaffRoles || {}).includes(existing.roleKey)
      && !roleMatchesProject(role, project)
    );
    if (wouldRestrictAssignments) {
      return res.status(409).json({
        success: false,
        message: 'The new category or service scope excludes projects using this role. Reassign those projects first.'
      });
    }

    const updated = await db.updateRole(existing.id, role);
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Failed to update role.' });
  }
};

exports.deactivateRole = async (req, res) => {
  try {
    const role = await db.getRoleById(req.params.id);
    if (!role || !role.isActive) {
      return res.status(404).json({ success: false, message: 'Active role not found.' });
    }

    const projects = await db.getProjects();
    const isAssigned = projects.some(project =>
      Object.values(project.assignedStaffRoles || {}).includes(role.roleKey)
    );
    if (isAssigned) {
      return res.status(409).json({
        success: false,
        message: 'This role is assigned to project members. Reassign them before deactivating it.'
      });
    }

    await db.deactivateRole(role.id);
    res.json({ success: true, message: 'Role deactivated successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
