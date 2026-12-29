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

const user = { id: 9, role: 'ADMIN' };
const base = {
  title: 'Test', projectType: 'IMPLEMENTATION_SERVER',
  assignedStaffIds: [1, 2], primaryStaffIds: [1, 2],
  assignedStaffRoles: { 1: 'ENGINEER', 2: 'ENGINEER' }
};

test('creation rejects invalid or incomplete windows and accepts a later end across midnight', async () => {
  mock.method(db, 'getRoleByKey', async () => ({
    isActive: true, categoryKeys: [], serviceKeys: []
  }));
  const create = mock.method(db, 'createProject', async data => data);
  for (const [start, end] of [
    ['2027-01-01T10:00', '2027-01-01T09:59'],
    ['2027-01-01T10:00', '2027-01-01T10:00'],
    ['2027-01-01T10:00', 'invalid'],
    ['2027-01-01T10:00', null]
  ]) {
    const res = response();
    await controller.createProject({ user, body: { ...base, maintenanceWindowStart: start, maintenanceWindowEnd: end } }, res);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /maintenance window/i);
  }
  assert.equal(create.mock.callCount(), 0);
  const res = response();
  await controller.createProject({
    user, body: { ...base, maintenanceWindowStart: '2027-01-01T23:00', maintenanceWindowEnd: '2027-01-02T00:00' }
  }, res);
  assert.equal(res.statusCode, 201);
  assert.equal(create.mock.callCount(), 1);
});

test('updates validate partial changes against stored values without blocking unrelated edits', async () => {
  const project = {
    id: 1, maintenanceWindowStart: new Date('2027-01-01T10:00:00Z'),
    maintenanceWindowEnd: new Date('2027-01-01T11:00:00Z')
  };
  const update = mock.method(db, 'updateProject', async (id, data) => data);
  for (const body of [
    { maintenanceWindowEnd: '2027-01-01T09:00:00Z' },
    { maintenanceWindowStart: '2027-01-01T11:00:00Z' },
    { maintenanceWindowEnd: null },
    { maintenanceWindowEnd: {} }
  ]) {
    const res = response();
    await controller.updateProject({ params: { id: 1 }, user, project, body }, res);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(update.mock.callCount(), 0);
  for (const body of [
    { maintenanceWindowEnd: '2027-01-02T00:00:00Z' },
    { maintenanceWindowStart: null, maintenanceWindowEnd: null },
    { title: 'Changed' }
  ]) {
    const res = response();
    await controller.updateProject({ params: { id: 1 }, user, project, body }, res);
    assert.equal(res.statusCode, 200);
  }
  assert.equal(update.mock.callCount(), 3);
});
