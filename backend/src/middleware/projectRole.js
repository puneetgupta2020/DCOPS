const { db } = require('../config/db');
const { roleMatchesProject, roleHasPermission } = require('../utils/projectRoles');

async function getVisibleProjects(user) {
  const projects = await db.getProjects();
  if (user.role === 'ADMIN') return projects;

  const roles = await db.getRoles();
  const roleByKey = new Map(roles.map(role => [role.roleKey, role]));
  return projects.filter(project => {
    const roleKey = project.assignedStaffRoles?.[String(user.id)];
    const role = roleByKey.get(roleKey);
    return (project.assignedStaffIds || []).includes(Number(user.id))
      && roleHasPermission(role, 'view_assigned_projects')
      && roleMatchesProject(role, project);
  });
}

async function loadProjectAccess(req, res, next, permission) {
  try {
    const projectId = req.params.projectId || req.params.id;
    const project = await db.getProjectById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    req.project = project;

    if (req.user.role === 'ADMIN') return next();

    const assignedRoleKey = project.assignedStaffRoles?.[String(req.user.id)];
    if (!assignedRoleKey || !(project.assignedStaffIds || []).includes(Number(req.user.id))) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this project.' });
    }
    const role = await db.getRoleByKey(assignedRoleKey);
    if (!role || !role.isActive || !roleMatchesProject(role, project)) {
      return res.status(403).json({ success: false, message: 'Your project role is inactive or outside its configured scope.' });
    }
    if (permission && !roleHasPermission(role, permission)) {
      return res.status(403).json({ success: false, message: 'Your project role does not allow this action.' });
    }
    if (project.status === 'COMPLETED' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      return res.status(403).json({
        success: false,
        message: 'Completed projects are read-only. Ask an administrator to reopen this project before making changes.'
      });
    }

    req.projectRole = role;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireProjectPermission(permission) {
  return (req, res, next) => loadProjectAccess(req, res, next, permission);
}

module.exports = {
  requireProjectPermission,
  getVisibleProjects
};
