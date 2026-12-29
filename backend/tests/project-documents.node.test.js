const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs/promises');
const jwt = require('jsonwebtoken');
const { db } = require('../src/config/db');
const controller = require('../src/controllers/imageController');
const { publicUploadAccess } = require('../src/middleware/publicUploadAccess');
const { UPLOAD_DIR } = require('../src/config/upload');

afterEach(() => mock.restoreAll());

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
    set() { return this; },
    download(filePath, name) { this.filePath = filePath; this.name = name; return this; }
  };
}

const documents = [
  { id: 1, projectId: 7, uploadedBy: 1, filePath: '/uploads/categories/general/first.pdf', fileName: 'first.pdf' },
  { id: 2, projectId: 7, uploadedBy: 2, filePath: '/uploads/projects/second.pdf', fileName: 'second.pdf' },
  { id: 3, projectId: 7, uploadedBy: null, filePath: '/uploads/projects/old.pdf', fileName: 'old.pdf' }
];

test('engineers see only their own documents and admins see all without exposing paths', async () => {
  mock.method(db, 'getProjectImages', async () => documents);
  const engineer = response();
  await controller.getProjectImages({ params: { projectId: 7 }, user: { id: 1, role: 'STAFF' } }, engineer);
  assert.deepEqual(engineer.body.data.map(image => image.id), [1]);
  assert.equal(engineer.body.data[0].filePath, undefined);
  const admin = response();
  await controller.getProjectImages({ params: { projectId: 7 }, user: { id: 9, role: 'ADMIN' } }, admin);
  assert.deepEqual(admin.body.data.map(image => image.id), [1, 2, 3]);
  assert.ok(admin.body.data.every(image => image.filePath === undefined));
});

test('document content is restricted to its project and uploader unless accessed by an admin', async () => {
  mock.method(db, 'getProjectImageById', async () => documents[1]);
  const other = response();
  await controller.getProjectImageContent({ params: { projectId: 7, imageId: 2 }, user: { id: 1, role: 'STAFF' } }, other);
  assert.equal(other.statusCode, 404);
  const wrongProject = response();
  await controller.getProjectImageContent({ params: { projectId: 8, imageId: 2 }, user: { id: 9, role: 'ADMIN' } }, wrongProject);
  assert.equal(wrongProject.statusCode, 404);
  for (const user of [{ id: 2, role: 'STAFF' }, { id: 9, role: 'ADMIN' }]) {
    const allowed = response();
    await controller.getProjectImageContent({ params: { projectId: 7, imageId: 2 }, user }, allowed);
    assert.equal(allowed.name, 'second.pdf');
    assert.equal(path.basename(allowed.filePath), 'second.pdf');
  }
});

test('public uploads serve only known category documents, never project proof', async () => {
  const lookup = mock.method(db, 'isPublicCategoryDocument', async (filePath) =>
    filePath === '/uploads/categories/general/category.pdf');
  let nextCalled = false;
  const allowed = response();
  await publicUploadAccess({ path: '/categories/general/category.pdf' }, allowed, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(lookup.mock.calls[0].arguments[0], '/uploads/categories/general/category.pdf');
  const denied = response();
  await publicUploadAccess({ path: '/categories/general/first.pdf' }, denied, () => assert.fail('project proof must not be public'));
  assert.equal(denied.statusCode, 404);
  const alias = response();
  await publicUploadAccess({ path: '/categories/general/FIRST~1.PDF' }, alias, () => assert.fail('short paths must not be public'));
  assert.equal(alias.statusCode, 404);
});

test('real document upload and download respect uploader visibility', async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-document-session-secret';
  const uploaded = [];
  mock.method(db, 'getUserById', async id => ({
    id, role: id === 9 ? 'ADMIN' : 'STAFF', status: 'ACTIVE'
  }));
  mock.method(db, 'getProjectById', async () => ({
    id: 7, assignedStaffIds: [1, 2], assignedStaffRoles: { 1: 'ENGINEER', 2: 'ENGINEER' }
  }));
  mock.method(db, 'getRoleByKey', async () => ({
    isActive: true, permissions: ['view_assigned_projects', 'upload_project_documents'], categoryKeys: [], serviceKeys: []
  }));
  mock.method(db, 'getProjectImages', async () => uploaded);
  mock.method(db, 'getProjectImageById', async id => uploaded.find(image => image.id === Number(id)));
  mock.method(db, 'isPublicCategoryDocument', async () => false);
  mock.method(db, 'createProjectImage', async image => {
    const saved = { ...image, id: uploaded.length + 1 };
    uploaded.push(saved);
    return saved;
  });
  const app = require('../src/app');
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const headers = id => ({ Authorization: `Bearer ${jwt.sign({ sub: String(id) }, process.env.JWT_SECRET)}` });
  try {
    const form = new FormData();
    form.append('image', new Blob(['test proof'], { type: 'text/plain' }), 'proof.txt');
    const upload = await fetch(`${base}/api/projects/7/images`, { method: 'POST', headers: headers(1), body: form });
    assert.equal(upload.status, 201);
    const result = await upload.json();
    assert.equal(result.data.uploadedBy, 1);
    assert.equal(result.data.filePath, undefined);
    assert.match(uploaded[0].filePath, /^\/uploads\/projects\//);

    const list = await fetch(`${base}/api/projects/7/images`, { headers: headers(2) });
    assert.deepEqual((await list.json()).data, []);
    assert.equal((await fetch(`${base}/api/projects/7/images/1/content`, { headers: headers(2) })).status, 404);
    assert.equal((await fetch(`${base}${uploaded[0].filePath}`)).status, 404);
    const secondForm = new FormData();
    secondForm.append('image', new Blob(['second proof'], { type: 'text/plain' }), 'second.txt');
    const secondUpload = await fetch(`${base}/api/projects/7/images`, { method: 'POST', headers: headers(2), body: secondForm });
    assert.equal(secondUpload.status, 201);
    const ownList = await fetch(`${base}/api/projects/7/images`, { headers: headers(1) });
    assert.deepEqual((await ownList.json()).data.map(image => image.uploadedBy), [1]);
    const adminList = await fetch(`${base}/api/projects/7/images`, { headers: headers(9) });
    assert.deepEqual((await adminList.json()).data.map(image => image.uploadedBy), [1, 2]);
    assert.equal((await fetch(`${base}/api/projects/7/images/2/content`, { headers: headers(1) })).status, 404);
    for (const id of [1, 9]) {
      const content = await fetch(`${base}/api/projects/7/images/1/content`, { headers: headers(id) });
      assert.equal(content.status, 200);
      assert.equal(await content.text(), 'test proof');
    }
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    for (const image of uploaded) await fs.unlink(path.join(UPLOAD_DIR, 'projects', image.fileName));
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
