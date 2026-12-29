const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs/promises');
const { db } = require('../src/config/db');
const { UPLOAD_DIR } = require('../src/config/upload');

afterEach(() => mock.restoreAll());

test('completed projects are read-only for engineers until an admin reopens them', async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-completed-project-secret';
  let projectStatus = 'COMPLETED';
  const uploaded = [];
  mock.method(db, 'getUserById', async id => ({
    id, role: id === 9 ? 'ADMIN' : 'STAFF', status: 'ACTIVE'
  }));
  mock.method(db, 'getProjectById', async () => ({
    id: 7, status: projectStatus, assignedStaffIds: [1], primaryStaffIds: [],
    assignedStaffRoles: { 1: 'ENGINEER' }, checklists: [{ id: 10 }]
  }));
  mock.method(db, 'getRoleByKey', async () => ({
    isActive: true,
    permissions: ['view_assigned_projects', 'change_project_status', 'complete_checklist_and_notes', 'add_checklist_steps', 'upload_project_documents'],
    categoryKeys: [], serviceKeys: []
  }));
  mock.method(db, 'getStaffProgress', async () => ({}));
  const updateProject = mock.method(db, 'updateProject', async (id, data) => {
    projectStatus = data.status;
    return { id, status: data.status };
  });
  const updateNote = mock.method(db, 'updateChecklistStep', async () => ({ id: 10 }));
  const updateProgress = mock.method(db, 'updateStaffChecklistStep', async () => ({ id: 10 }));
  const addStep = mock.method(db, 'addChecklistStep', async () => ({ id: 11 }));
  const upload = mock.method(db, 'createProjectImage', async image => {
    uploaded.push(image);
    return { ...image, id: 1 };
  });

  const app = require('../src/app');
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  const base = `http://127.0.0.1:${server.address().port}/api/projects/7`;
  const headers = id => ({ Authorization: `Bearer ${jwt.sign({ sub: String(id) }, process.env.JWT_SECRET)}` });
  const jsonRequest = (url, method, body, id = 1) => fetch(`${base}${url}`, {
    method, headers: { ...headers(id), 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const uploadRequest = () => {
    const data = new FormData();
    data.append('image', new Blob(['proof'], { type: 'text/plain' }), 'proof.txt');
    return fetch(`${base}/images`, { method: 'POST', headers: headers(1), body: data });
  };
  try {
    assert.equal((await fetch(`${base}/staff-progress`, { headers: headers(1) })).status, 200);
    const changes = [
      () => jsonRequest('', 'PUT', { status: 'INPROCESS' }),
      () => jsonRequest('/checklist/10', 'PUT', { notes: 'changed' }),
      () => jsonRequest('/checklist', 'POST', { taskDescription: 'New task' }),
      () => jsonRequest('/staff-progress/1/checklist/10', 'PUT', { isCompleted: false }),
      uploadRequest
    ];
    for (const change of changes) {
      const result = await change();
      assert.equal(result.status, 403);
      assert.match((await result.json()).message, /read-only/);
    }
    for (const mutation of [updateProject, updateNote, addStep, updateProgress, upload]) {
      assert.equal(mutation.mock.callCount(), 0);
    }
    assert.equal((await jsonRequest('', 'PUT', { status: 'INPROCESS' }, 9)).status, 200);
    assert.equal(projectStatus, 'INPROCESS');
    assert.equal((await jsonRequest('/checklist/10', 'PUT', { notes: 'changed' })).status, 200);
    assert.equal((await jsonRequest('/checklist', 'POST', { taskDescription: 'New task' })).status, 201);
    assert.equal((await jsonRequest('/staff-progress/1/checklist/10', 'PUT', { isCompleted: false })).status, 200);
    assert.equal((await uploadRequest()).status, 201);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    for (const image of uploaded) await fs.unlink(path.join(UPLOAD_DIR, 'projects', image.fileName));
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
