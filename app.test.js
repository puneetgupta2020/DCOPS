'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { once } = require('node:events');

test('authenticated operational workflows and access control', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'dcops-test-'));
  const password = 'test-password-not-a-secret';
  const child = spawn(process.execPath, [join(__dirname, 'app.js')], {
    env: { ...process.env, DCOMS_DB: join(directory, 'test.sqlite'), DCOMS_ADMIN_PASSWORD: password, PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  t.after(async () => {
    child.kill();
    await once(child, 'exit');
    rmSync(directory, { recursive: true, force: true });
  });
  const [output] = await once(child.stdout, 'data');
  const port = String(output).match(/:(\d+)/)[1];
  const base = `http://127.0.0.1:${port}`;

  function client() {
    let cookie = '';
    let csrf = '';
    return {
      async request(path, fields) {
        const response = await fetch(base + path, {
          method: fields ? 'POST' : 'GET',
          headers: { cookie, ...(fields ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
          body: fields ? new URLSearchParams({ csrf, ...fields }) : undefined,
          redirect: 'manual'
        });
        const setCookie = response.headers.get('set-cookie');
        if (setCookie) cookie = setCookie.split(';')[0];
        const body = await response.text();
        const match = body.match(/name="csrf" value="([^"]+)"/);
        if (match) csrf = match[1];
        return { status: response.status, body, location: response.headers.get('location') };
      },
      async login(username) {
        await this.request('/');
        assert.equal((await this.request('/login', { username, password })).status, 303);
        await this.request('/');
      }
    };
  }

  const admin = client();
  await admin.login('admin');
  assert.equal((await admin.request('/devices', {
    name: '<server>', type: 'Server', location: 'Rack 1', status: 'Online', details: 'Production'
  })).status, 303);
  const inventory = await admin.request('/devices');
  assert.match(inventory.body, /&lt;server&gt;/);
  assert.doesNotMatch(inventory.body, /<server>/);
  assert.equal((await admin.request('/tasks', {
    title: 'Inspect rack', description: 'Check cables', assignee_id: '1', status: 'Open'
  })).status, 303);
  assert.equal((await admin.request('/tasks', {
    id: '1', title: 'Inspect rack', description: 'Checked cables', assignee_id: '1', status: 'Completed'
  })).status, 303);
  const history = await admin.request('/history?entity=tasks&id=1');
  assert.match(history.body, /Created/);
  assert.match(history.body, /Updated/);
  assert.match(history.body, /Completed/);

  assert.equal((await admin.request('/incidents', {
    title: 'Link down', description: 'No connectivity', assignee_id: '1', device_id: '1', status: 'Resolved', resolution: ''
  })).status, 400);
  assert.equal((await admin.request('/incidents', {
    title: 'Link down', description: 'No connectivity', assignee_id: '1', device_id: '1', status: 'Resolved', resolution: 'Replaced cable'
  })).status, 303);
  assert.equal((await admin.request('/maintenance', {
    title: 'Patch server', kind: 'Software Upgrade', device_id: '1', assignee_id: '1',
    scheduled_at: '2026-02-30T12:00', status: 'Scheduled', details: 'Apply updates'
  })).status, 400);
  assert.equal((await admin.request('/maintenance', {
    title: 'Patch server', kind: 'Software Upgrade', device_id: '1', assignee_id: '1',
    scheduled_at: '2026-12-30T12:00', status: 'Scheduled', details: 'Apply updates'
  })).status, 303);
  assert.equal((await admin.request('/observations', {
    device_id: '1', category: 'Network', status: 'Warning', note: 'Packet loss', observed_at: '2026-12-29T12:00'
  })).status, 303);
  const report = await admin.request('/');
  assert.match(report.body, /Packet loss/);
  assert.match(report.body, /Resolved: 1/);
  assert.equal((await admin.request('/devices', {
    name: 'Invalid', type: 'Server', location: 'Rack 1', status: 'invalid', details: ''
  })).status, 400);
  assert.equal((await admin.request('/devices', {
    csrf: 'invalid', name: 'Invalid', type: 'Server', location: 'Rack 1', status: 'Online', details: ''
  })).status, 403);

  assert.equal((await admin.request('/users', { username: 'reader', password, role: 'viewer' })).status, 303);
  const viewer = client();
  await viewer.login('reader');
  assert.equal((await viewer.request('/devices')).status, 200);
  assert.equal((await viewer.request('/users')).status, 403);
  assert.equal((await viewer.request('/devices', {
    name: 'Unauthorized', type: 'Server', location: 'Rack 1', status: 'Online', details: ''
  })).status, 403);
  assert.equal((await admin.request('/users', { id: '2', role: 'operator', active: '1', password: '' })).status, 303);
  assert.equal((await viewer.request('/tasks', {
    title: 'Operator task', description: '', assignee_id: '2', status: 'Open'
  })).status, 303);
  assert.equal((await admin.request('/users', { id: '2', role: 'operator', active: '0', password: '' })).status, 303);
  assert.equal((await viewer.request('/')).status, 200);
  assert.match((await viewer.request('/')).body, /Sign in/);
  assert.equal((await admin.request('/tasks', {
    id: '2', title: 'Operator task', description: 'Updated', assignee_id: '2', status: 'Completed'
  })).status, 303);
});
