const ROLE_PERMISSIONS = [
  'view_assigned_projects',
  'complete_checklist_and_notes',
  'add_checklist_steps',
  'change_project_status',
  'upload_project_documents'
];

const DEFAULT_ROLE_SEEDS = [
  {
    roleKey: 'PROJECT_LEAD',
    name: 'Project Lead',
    permissions: ROLE_PERMISSIONS
  },
  {
    roleKey: 'TECHNICAL_LEAD',
    name: 'Technical Lead',
    permissions: ROLE_PERMISSIONS
  },
  {
    roleKey: 'ENGINEER',
    name: 'Engineer',
    permissions: ['view_assigned_projects', 'complete_checklist_and_notes', 'upload_project_documents']
  },
  {
    roleKey: 'REVIEWER',
    name: 'Reviewer',
    permissions: ['view_assigned_projects']
  },
  {
    roleKey: 'OBSERVER',
    name: 'Observer',
    permissions: ['view_assigned_projects']
  }
].map(role => ({ ...role, description: 'Built-in project role', categoryKeys: [], serviceKeys: [] }));

function roleMatchesProject(role, project) {
  const categoryKeys = role.categoryKeys || [];
  const serviceKeys = role.serviceKeys || [];
  const categoryMatches = categoryKeys.length === 0
    || categoryKeys.some(key => (
      key.toUpperCase() === String(project.categoryKey || '').toUpperCase()
      || key.toUpperCase() === String(project.category || '').toUpperCase()
    ));
  const serviceMatches = serviceKeys.length === 0
    || serviceKeys.some(key => key.toUpperCase() === String(project.domain || project.service || '').toUpperCase());
  return categoryMatches && serviceMatches;
}

function roleHasPermission(role, permission) {
  return Boolean(role && role.isActive && (role.permissions || []).includes(permission));
}

function createRoleKey(name) {
  const key = String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return key.slice(0, 90);
}

module.exports = {
  ROLE_PERMISSIONS,
  DEFAULT_ROLE_SEEDS,
  roleMatchesProject,
  roleHasPermission,
  createRoleKey
};
