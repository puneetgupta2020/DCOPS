const { db } = require('../config/db');
const { getVisibleProjects } = require('../middleware/projectRole');

exports.getStats = async (req, res) => {
  try {
    const stats = await db.getStats();
    if (req.user.role !== 'ADMIN') {
      const projects = await getVisibleProjects(req.user);
      const projectIds = new Set(projects.map(project => project.id));
      const countStatuses = statuses => projects.filter(project => statuses.includes(project.status)).length;
      const projectsByCategory = {};
      const projectsByService = {};
      const projectsByType = {};
      projects.forEach(project => {
        const category = String(project.category || '').toUpperCase();
        const service = String(project.domain || '').toUpperCase();
        projectsByCategory[category] = (projectsByCategory[category] || 0) + 1;
        projectsByService[service] = (projectsByService[service] || 0) + 1;
        projectsByType[project.projectType] = (projectsByType[project.projectType] || 0) + 1;
      });

      stats.totalProjects = projects.length;
      stats.inProgressProjects = countStatuses(['IN_PROGRESS', 'INPROCESS']);
      stats.plannedProjects = countStatuses(['PLANNED', 'PLANNING']);
      stats.completedProjects = countStatuses(['COMPLETED']);
      stats.criticalProjects = projects.filter(project => project.priority === 'CRITICAL' && project.status !== 'COMPLETED').length;
      stats.projectsByCategory = projectsByCategory;
      stats.projectsByService = projectsByService;
      stats.projectsByType = projectsByType;
      stats.totalStaff = 1;
      stats.upcomingWindows = (stats.upcomingWindows || [])
        .filter(project => projectIds.has(project.id))
        .map(project => {
          let assignedIds = project.assignedStaffIds || [];
          if (!Array.isArray(assignedIds) && project.assigned_staff_ids) {
            try {
              assignedIds = JSON.parse(project.assigned_staff_ids);
            } catch (_) {
              assignedIds = [];
            }
          }
          return {
            ...project,
            assignedStaffIds: (Array.isArray(assignedIds) ? assignedIds : [])
              .map(Number)
              .filter(id => id === Number(req.user.id))
          };
        });
      stats.recentActivities = (stats.recentActivities || []).filter(activity => projectIds.has(activity.project_id));
    }
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
