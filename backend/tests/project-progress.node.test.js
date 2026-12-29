const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { db } = require('../src/config/db');
const controller = require('../src/controllers/projectController');

afterEach(() => mock.restoreAll());

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

const project = {
  id: 1,
  title: 'Test',
  projectCode: 'TEST-1',
  status: 'INPROCESS',
  primaryStaffIds: [1, 2],
  assignedStaffIds: [1, 2],
  assignedStaffRoles: { 1: 'ENGINEER', 2: 'ENGINEER' },
  assignedStaff: [{ id: 1, role: 'STAFF' }, { id: 2, role: 'STAFF' }],
  totalSteps: 1,
  checklists: [{ id: 10, isCompleted: true, completedBy: 1 }]
};
const progress = {
  1: { checklistSteps: { 10: { isCompleted: true } } },
  2: { checklistSteps: { 10: { isCompleted: false } } }
};

test('engineer progress remains separate from project approval and admin sees both engineers', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone(project));
  mock.method(db, 'getStaffProgress', async () => progress);
  const res = response();
  await controller.getStaffProgress({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' } }, res);
  assert.deepEqual(res.body.data, progress);

  const detail = response();
  await controller.getProjectById({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' } }, detail);
  assert.equal(detail.body.data.status, 'INPROCESS');
  assert.equal(detail.body.data.isDualProgress, true);

  const update = mock.method(db, 'updateProject', async () => ({}));
  const approval = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, approval);
  assert.equal(approval.statusCode, 400);
  assert.equal(update.mock.callCount(), 0);
});

test('staff receives only their progress and dual-progress mode remains enabled', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone(project));
  mock.method(db, 'getStaffProgress', async () => progress);
  mock.method(db, 'getRoleByKey', async () => ({
    isActive: true, permissions: ['view_assigned_projects'], categoryKeys: [], serviceKeys: []
  }));
  const req = { params: { id: 1 }, user: { id: 1, role: 'STAFF' } };
  const res = response();
  await controller.getStaffProgress(req, res);
  assert.deepEqual(res.body.data, { 1: progress[1] });
  const detail = response();
  await controller.getProjectById(req, detail);
  assert.equal(detail.body.data.isDualProgress, true);
  assert.deepEqual(detail.body.data.primaryStaffIds, [1]);
});

test('project list counts engineer completions without marking the project completed', async () => {
  mock.method(db, 'getProjects', async () => [structuredClone(project)]);
  mock.method(db, 'getProjectImagesAll', async () => []);
  mock.method(db, 'getStaffProgressSummaries', async () => [
    { project_id: 1, staff_id: 1, total_steps: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 2, total_steps: 1, completed_steps: 0 }
  ]);
  const res = response();
  await controller.getProjects({ query: {}, user: { id: 9, role: 'ADMIN' } }, res);
  assert.equal(res.body.data[0].status, 'INPROCESS');
  assert.equal(res.body.data[0].completedSteps, 1);
  assert.equal(res.body.data[0].totalSteps, 2);
  assert.equal(res.body.data[0].progressPercentage, 50);
});

test('project list counts assigned admins and ignores unassigned admin sign-offs', async () => {
  const withAdmin = {
    ...project,
    assignedStaffIds: [1, 2, 10],
    assignedStaff: [...project.assignedStaff, { id: 10, role: 'ADMIN' }]
  };
  mock.method(db, 'getProjects', async () => [structuredClone(withAdmin)]);
  mock.method(db, 'getProjectImagesAll', async () => []);
  mock.method(db, 'getStaffProgressSummaries', async () => [
    { project_id: 1, staff_id: 1, user_role: 'STAFF', total_steps: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 2, user_role: 'STAFF', total_steps: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 10, user_role: 'ADMIN', total_steps: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 9, user_role: 'ADMIN', total_steps: 1, completed_steps: 1 }
  ]);
  const res = response();
  await controller.getProjects({ query: {}, user: { id: 9, role: 'ADMIN' } }, res);
  assert.equal(res.body.data[0].completedSteps, 3);
  assert.equal(res.body.data[0].totalSteps, 3);
});

test('only admin can approve after all assigned users finish and proof is attached', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone(project));
  const getProgress = mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1], 2: progress[2]
  }));
  mock.method(db, 'getProjectImages', async () => [{ id: 1, uploadedBy: 1 }, { id: 2, uploadedBy: 2 }]);
  const update = mock.method(db, 'updateProject', async () => ({ status: 'COMPLETED' }));
  const staff = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 1, role: 'STAFF' }, body: { status: 'completed' } }, staff);
  assert.equal(staff.statusCode, 403);
  const reopen = response();
  await controller.updateProject({
    params: { id: 1 }, user: { id: 1, role: 'STAFF' },
    project: { ...project, status: 'COMPLETED' }, body: { status: 'INPROCESS' }
  }, reopen);
  assert.equal(reopen.statusCode, 403);
  const pendingEngineer = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, pendingEngineer);
  assert.equal(pendingEngineer.statusCode, 400);
  getProgress.mock.mockImplementation(async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } }
  }));
  const admin = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, admin);
  assert.equal(admin.statusCode, 200);
  assert.equal(update.mock.callCount(), 1);
});

test('approval still requires document proof when all assigned users have finished', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone(project));
  mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } }
  }));
  mock.method(db, 'getProjectImages', async () => []);
  const update = mock.method(db, 'updateProject', async () => ({}));
  const res = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, res);
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /own document proof/);
  assert.equal(update.mock.callCount(), 0);
});

test('each assigned person must upload their own proof, including an assigned administrator', async () => {
  const withAdmin = { ...project, assignedStaffIds: [1, 2, 10] };
  mock.method(db, 'getProjectById', async () => structuredClone(withAdmin));
  mock.method(db, 'getStaffProgress', async () => Object.fromEntries([1, 2, 10].map(id => [
    id, { checklistSteps: { 10: { isCompleted: true } } }
  ])));
  const getImages = mock.method(db, 'getProjectImages', async () => [
    { uploadedBy: 1 }, { uploadedBy: 1 }, { uploadedBy: 2 }, { uploadedBy: 9 }
  ]);
  const update = mock.method(db, 'updateProject', async () => ({}));
  const pending = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, pending);
  assert.equal(pending.statusCode, 400);
  assert.equal(update.mock.callCount(), 0);
  getImages.mock.mockImplementation(async () => [{ uploadedBy: 1 }, { uploadedBy: 2 }, { uploadedBy: 10 }]);
  const completed = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, completed);
  assert.equal(completed.statusCode, 200);
});

test('all assigned engineers, not just primary engineers, must finish', async () => {
  const withThird = {
    ...project,
    assignedStaffIds: [1, 2, 3],
    assignedStaff: [...project.assignedStaff, { id: 3, role: 'STAFF' }]
  };
  mock.method(db, 'getProjectById', async () => structuredClone(withThird));
  mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } },
    3: { checklistSteps: { 10: { isCompleted: false } } },
    9: { role: 'ADMIN', checklistSteps: { 10: { isCompleted: true } } }
  }));
  mock.method(db, 'getProjectImages', async () => []);
  const update = mock.method(db, 'updateProject', async () => ({}));
  const res = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(update.mock.callCount(), 0);
});

test('only the logged-in user can change their own progress', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone({
    ...project, assignedStaffIds: [1, 2, 3, 9], assignedStaff: [...project.assignedStaff, { id: 3, role: 'STAFF' }, { id: 9, role: 'ADMIN' }]
  }));
  const update = mock.method(db, 'updateStaffChecklistStep', async () => ({}));
  const other = response();
  await controller.updateStaffChecklistStep({
    params: { id: 1, staffId: 1, stepId: 10 }, user: { id: 9, role: 'ADMIN' }, body: { isCompleted: true }
  }, other);
  assert.equal(other.statusCode, 403);
  const nonPrimary = response();
  await controller.updateStaffChecklistStep({
    params: { id: 1, staffId: 3, stepId: 10 }, user: { id: 3, role: 'STAFF' }, body: { isCompleted: true }
  }, nonPrimary);
  assert.equal(nonPrimary.statusCode, 200);
  const admin = response();
  await controller.updateStaffChecklistStep({
    params: { id: 1, staffId: 9, stepId: 10 }, user: { id: 9, role: 'ADMIN' }, body: { isCompleted: true }
  }, admin);
  assert.equal(admin.statusCode, 200);
  const unassignedAdmin = response();
  await controller.updateStaffChecklistStep({
    params: { id: 1, staffId: 10, stepId: 10 }, user: { id: 10, role: 'ADMIN' }, body: { isCompleted: true }
  }, unassignedAdmin);
  assert.equal(unassignedAdmin.statusCode, 403);
  assert.equal(update.mock.callCount(), 2);
});

test('completed legacy records require review without changing their saved status', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone({ ...project, status: 'COMPLETED' }));
  mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } },
    9: { role: 'ADMIN', checklistSteps: { 10: { isCompleted: true } } }
  }));
  mock.method(db, 'getProjectImages', async () => []);
  const update = mock.method(db, 'updateProject', async () => ({}));
  const res = response();
  await controller.getProjectById({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' } }, res);
  assert.equal(res.body.data.status, 'COMPLETED');
  assert.equal(res.body.data.requiresReview, true);
  assert.equal(update.mock.callCount(), 0);
});

test('completed project does not require the unassigned approving admin to have sign-offs', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone({
    ...project, status: 'COMPLETED', checklistApprovedBy: 9
  }));
  mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } }
  }));
  mock.method(db, 'getProjectImages', async () => [{ uploadedBy: 1 }, { uploadedBy: 2 }]);
  const res = response();
  await controller.getProjectById({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' } }, res);
  assert.equal(res.body.data.requiresReview, false);
});

test('project list recognizes approval without a checklist for an unassigned admin', async () => {
  mock.method(db, 'getProjects', async () => [structuredClone({
    ...project, status: 'COMPLETED', checklistApprovedBy: 9
  })]);
  mock.method(db, 'getStaffProgressSummaries', async () => [
    { project_id: 1, staff_id: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 2, completed_steps: 1 }
  ]);
  mock.method(db, 'getProjectImagesAll', async () => [
    { projectId: 1, uploadedBy: 1 }, { projectId: 1, uploadedBy: 2 }
  ]);
  const res = response();
  await controller.getProjects({ query: {}, user: { id: 9, role: 'ADMIN' } }, res);
  assert.equal(res.body.data[0].requiresReview, false);
  assert.equal(res.body.data[0].progressPercentage, 100);
  assert.equal(res.body.data[0].readyForApproval, false);
});

test('admin review queue includes only fully signed and documented projects needing approval', async () => {
  const projects = [
    { ...project, id: 1 },
    { ...project, id: 2 },
    { ...project, id: 3 },
    { ...project, id: 4, status: 'CANCELLED' },
    { ...project, id: 5, status: 'COMPLETED', checklistApprovedBy: null },
    { ...project, id: 6, status: 'COMPLETED', checklistApprovedBy: 9 },
    { ...project, id: 7, assignedStaffIds: [], assignedStaff: [] },
    { ...project, id: 8, totalSteps: 0 }
  ];
  mock.method(db, 'getProjects', async () => structuredClone(projects));
  mock.method(db, 'getStaffProgressSummaries', async () => projects.flatMap(item => [
    { project_id: item.id, staff_id: 1, completed_steps: 1 },
    { project_id: item.id, staff_id: 2, completed_steps: item.id === 2 ? 0 : 1 }
  ]));
  mock.method(db, 'getProjectImagesAll', async () => projects.flatMap(item => [
    { projectId: item.id, uploadedBy: 1 },
    ...(item.id === 3 ? [] : [{ projectId: item.id, uploadedBy: 2 }])
  ]));
  const res = response();
  await controller.getProjects({ query: {}, user: { id: 9, role: 'ADMIN' } }, res);
  assert.deepEqual(res.body.data.filter(item => item.readyForApproval).map(item => item.id), [1, 5]);
  assert.equal(res.body.data[0].status, 'INPROCESS');
});

test('review readiness is not exposed to engineers', async () => {
  mock.method(db, 'getProjects', async () => [structuredClone(project)]);
  mock.method(db, 'getRoles', async () => [{
    roleKey: 'ENGINEER', isActive: true, permissions: ['view_assigned_projects'], categoryKeys: [], serviceKeys: []
  }]);
  mock.method(db, 'getStaffProgressSummaries', async () => [
    { project_id: 1, staff_id: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 2, completed_steps: 1 }
  ]);
  const res = response();
  await controller.getProjects({ query: {}, user: { id: 1, role: 'STAFF' } }, res);
  assert.equal(res.body.data[0].readyForApproval, undefined);
  assert.deepEqual(res.body.data[0].assignedStaffIds, [1]);
});

test('completed projects missing an assigned person’s proof require review without changing saved status', async () => {
  const completedProject = { ...project, status: 'COMPLETED', checklistApprovedBy: 9 };
  mock.method(db, 'getProjectById', async () => structuredClone(completedProject));
  mock.method(db, 'getProjects', async () => [structuredClone(completedProject)]);
  mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1], 2: { checklistSteps: { 10: { isCompleted: true } } }
  }));
  mock.method(db, 'getStaffProgressSummaries', async () => [
    { project_id: 1, staff_id: 1, completed_steps: 1 },
    { project_id: 1, staff_id: 2, completed_steps: 1 }
  ]);
  mock.method(db, 'getProjectImages', async () => [{ uploadedBy: 1 }, { uploadedBy: 9 }]);
  mock.method(db, 'getProjectImagesAll', async () => [{ projectId: 1, uploadedBy: 1 }, { projectId: 1, uploadedBy: 9 }]);
  const detail = response();
  await controller.getProjectById({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' } }, detail);
  assert.equal(detail.body.data.status, 'COMPLETED');
  assert.equal(detail.body.data.requiresReview, true);
  const list = response();
  await controller.getProjects({ query: {}, user: { id: 9, role: 'ADMIN' } }, list);
  assert.equal(list.body.data[0].requiresReview, true);
});

test('an assigned admin must finish before another admin can approve', async () => {
  const withAdmin = {
    ...project,
    assignedStaffIds: [1, 2, 10],
    assignedStaff: [...project.assignedStaff, { id: 10, role: 'ADMIN' }]
  };
  mock.method(db, 'getProjectById', async () => structuredClone(withAdmin));
  const getProgress = mock.method(db, 'getStaffProgress', async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } },
    10: { role: 'ADMIN', checklistSteps: { 10: { isCompleted: false } } }
  }));
  mock.method(db, 'getProjectImages', async () => [{ uploadedBy: 1 }, { uploadedBy: 2 }, { uploadedBy: 10 }]);
  const update = mock.method(db, 'updateProject', async () => ({}));
  const res = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(update.mock.callCount(), 0);
  getProgress.mock.mockImplementation(async () => ({
    1: progress[1],
    2: { checklistSteps: { 10: { isCompleted: true } } },
    10: { role: 'ADMIN', checklistSteps: { 10: { isCompleted: true } } }
  }));
  const approved = response();
  await controller.updateProject({ params: { id: 1 }, user: { id: 9, role: 'ADMIN' }, body: { status: 'COMPLETED' } }, approved);
  assert.equal(approved.statusCode, 200);
  assert.equal(update.mock.callCount(), 1);
});

test('rejects shared checklist completion and invalid per-user updates', async () => {
  mock.method(db, 'getProjectById', async () => structuredClone(project));
  const update = mock.method(db, 'updateStaffChecklistStep', async () => ({}));
  const shared = response();
  await controller.updateChecklistStep({
    params: { id: 1, stepId: 10 }, user: { id: 1, role: 'STAFF' },
    project, body: { isCompleted: true }
  }, shared);
  assert.equal(shared.statusCode, 400);
  const invalid = response();
  await controller.updateStaffChecklistStep({
    params: { id: 1, staffId: 1, stepId: 10 }, user: { id: 1, role: 'STAFF' }, body: { isCompleted: 'true' }
  }, invalid);
  assert.equal(invalid.statusCode, 400);
  assert.equal(update.mock.callCount(), 0);
});
