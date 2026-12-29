'use strict';

const http = require('node:http');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

process.umask(0o077);
const db = new DatabaseSync(process.env.DCOMS_DB || 'dcops.sqlite');
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS devices (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL,
    location TEXT NOT NULL, status TEXT NOT NULL, details TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
    assignee_id INTEGER REFERENCES users(id), status TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL,
    assignee_id INTEGER REFERENCES users(id), device_id INTEGER REFERENCES devices(id),
    status TEXT NOT NULL, resolution TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS maintenance (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, kind TEXT NOT NULL,
    device_id INTEGER REFERENCES devices(id), assignee_id INTEGER REFERENCES users(id),
    scheduled_at TEXT NOT NULL, status TEXT NOT NULL, details TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS observations (
    id INTEGER PRIMARY KEY, device_id INTEGER NOT NULL REFERENCES devices(id),
    category TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL,
    observed_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY, entity TEXT NOT NULL, entity_id INTEGER NOT NULL,
    action TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL
  );
`);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

if (!db.prepare('SELECT id FROM users LIMIT 1').get()) {
  const password = process.env.DCOMS_ADMIN_PASSWORD;
  if (!password || password.length < 12 || password.length > 256) {
    throw new Error('Set DCOMS_ADMIN_PASSWORD to 12–256 characters to create the initial administrator.');
  }
  db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)')
    .run(process.env.DCOMS_ADMIN_USER || 'admin', hashPassword(password), 'admin');
}

const definitions = {
  devices: {
    label: 'Devices',
    fields: {
      name: { required: true }, type: { required: true }, location: { required: true },
      status: { options: ['Online', 'Offline', 'Maintenance', 'Retired'] },
      details: { long: true }
    }
  },
  tasks: {
    label: 'Tasks',
    fields: {
      title: { required: true }, description: { long: true }, assignee_id: { reference: 'users' },
      status: { options: ['Open', 'In Progress', 'Blocked', 'Completed'] }
    }
  },
  incidents: {
    label: 'Incidents',
    fields: {
      title: { required: true }, description: { long: true }, assignee_id: { reference: 'users' },
      device_id: { reference: 'devices' }, status: { options: ['Open', 'Investigating', 'Resolved', 'Closed'] },
      resolution: { long: true }
    }
  },
  maintenance: {
    label: 'Maintenance & upgrades',
    fields: {
      title: { required: true },
      kind: { options: ['Preventive Maintenance', 'Maintenance', 'Hardware Upgrade', 'Software Upgrade'] },
      device_id: { reference: 'devices' }, assignee_id: { reference: 'users' },
      scheduled_at: { type: 'datetime-local', required: true },
      status: { options: ['Planned', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'] },
      details: { long: true }
    }
  },
  observations: {
    label: 'Monitoring observations',
    fields: {
      device_id: { reference: 'devices', required: true },
      category: { options: ['Device Health', 'Server Status', 'Network'] },
      status: { options: ['Healthy', 'Warning', 'Critical', 'Unknown'] },
      note: { long: true }, observed_at: { type: 'datetime-local', required: true }
    }
  }
};

const sessions = new Map();
const loginAttempts = new Map();
const token = () => crypto.randomBytes(32).toString('hex');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const title = value => value.replace(/_id$/, '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

function newSession(res) {
  for (const [key, value] of sessions) if (value.expires <= Date.now()) sessions.delete(key);
  if (sessions.size >= 10000) sessions.delete(sessions.keys().next().value);
  const id = token();
  const session = { csrf: token(), expires: Date.now() + 8 * 60 * 60 * 1000 };
  sessions.set(id, session);
  res.setHeader('Set-Cookie', `dcops_session=${id}; HttpOnly; SameSite=Strict; Path=/${process.env.DCOMS_SECURE_COOKIE === '1' ? '; Secure' : ''}`);
  return [id, session];
}

function getSession(req, res) {
  const id = (req.headers.cookie || '').split(';').map(x => x.trim())
    .find(x => x.startsWith('dcops_session='))?.slice('dcops_session='.length);
  const session = sessions.get(id);
  if (session && session.expires > Date.now()) return [id, session];
  if (id) sessions.delete(id);
  return newSession(res);
}

function page(res, user, content, status = 200) {
  const nav = user ? `<nav><a href="/">Dashboard</a> ${Object.entries(definitions).map(([key, def]) =>
    `<a href="/${key}">${escape(def.label)}</a>`).join(' ')} ${user.role === 'admin' ? '<a href="/users">Users</a>' : ''}</nav>
    <p>Signed in as ${escape(user.username)} (${escape(user.role)})</p>` : '';
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store'
  });
  res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <title>DCOPS</title><style>body{font:16px system-ui;max-width:1100px;margin:2rem auto;padding:0 1rem}
    nav a{display:inline-block;margin:.3rem .7rem .3rem 0}table{border-collapse:collapse;display:block;overflow:auto}
    th,td{border:1px solid #ccc;padding:.4rem;text-align:left;vertical-align:top}label{display:block;margin:.7rem 0}
    input,select,textarea{display:block;max-width:100%;padding:.3rem}textarea{width:30rem}button{padding:.5rem}
    .notice{color:#8b0000}fieldset{margin:1rem 0}</style></head><body><h1>DCOPS</h1>${nav}${content}</body></html>`);
}

function csrf(session) {
  return `<input type="hidden" name="csrf" value="${session.csrf}">`;
}

function redirect(res, path) {
  res.writeHead(303, { Location: path });
  res.end();
}

function readForm(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 16384) {
        reject(new Error('Request too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(new URLSearchParams(data)));
    req.on('error', reject);
  });
}

function optionsFor(reference) {
  return reference === 'users'
    ? db.prepare('SELECT id, username AS name FROM users WHERE active = 1 ORDER BY username').all()
    : db.prepare('SELECT id, name FROM devices ORDER BY name').all();
}

function formFields(def, record = {}) {
  return Object.entries(def.fields).map(([name, field]) => {
    const value = record[name] ?? '';
    const required = field.required ? ' required' : '';
    let input;
    if (field.reference) {
      const options = optionsFor(field.reference);
      if (value && !options.some(o => o.id === value)) {
        options.push({ id: value, name: `Inactive user #${value}` });
      }
      input = `<select name="${name}"${required}><option value="">-- None --</option>${options.map(o =>
        `<option value="${o.id}"${String(o.id) === String(value) ? ' selected' : ''}>${escape(o.name)}</option>`).join('')}</select>`;
    } else if (field.options) {
      input = `<select name="${name}">${field.options.map(o =>
        `<option${o === value ? ' selected' : ''}>${escape(o)}</option>`).join('')}</select>`;
    } else if (field.long) {
      input = `<textarea name="${name}" maxlength="2000">${escape(value)}</textarea>`;
    } else {
      input = `<input name="${name}" type="${field.type || 'text'}" maxlength="200"${required} value="${escape(value)}">`;
    }
    return `<label>${title(name)} ${input}</label>`;
  }).join('');
}

function validFields(def, form, existing = {}) {
  const result = {};
  for (const [name, field] of Object.entries(def.fields)) {
    const value = (form.get(name) || '').trim();
    if ((field.required && !value) || value.length > (field.long ? 2000 : 200)) throw new Error(`Invalid ${title(name)}.`);
    if (field.options && !field.options.includes(value)) throw new Error(`Invalid ${title(name)}.`);
    if (field.type === 'datetime-local' && value) {
      const match = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(value);
      if (!match) throw new Error(`Invalid ${title(name)}.`);
      const [, year, month, day, hour, minute] = match.map(Number);
      const date = new Date(0);
      date.setUTCFullYear(year, month - 1, day);
      date.setUTCHours(hour, minute, 0, 0);
      if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 ||
          date.getUTCDate() !== day || date.getUTCHours() !== hour || date.getUTCMinutes() !== minute) {
        throw new Error(`Invalid ${title(name)}.`);
      }
    }
    if (field.reference && value && String(existing[name] ?? '') !== value &&
        !optionsFor(field.reference).some(o => String(o.id) === value)) {
      throw new Error(`Invalid ${title(name)}.`);
    }
    result[name] = field.reference ? (value ? Number(value) : null) : value;
  }
  return result;
}

function logChange(entity, id, action, actor) {
  db.prepare('INSERT INTO history (entity, entity_id, action, actor, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(entity, id, action, actor, new Date().toISOString());
}

function saveRecord(entity, id, values, user) {
  const fields = Object.keys(values);
  const action = id ? 'Updated' : 'Created';
  db.exec('BEGIN');
  try {
    if (id) {
      if (!db.prepare(`SELECT id FROM ${entity} WHERE id = ?`).get(id)) throw new Error('Record not found.');
      db.prepare(`UPDATE ${entity} SET ${fields.map(f => `${f} = ?`).join(', ')} WHERE id = ?`)
        .run(...Object.values(values), id);
    } else {
      id = Number(db.prepare(`INSERT INTO ${entity} (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`)
        .run(...Object.values(values)).lastInsertRowid);
    }
    logChange(entity, id, `${action}: ${JSON.stringify(values)}`, user.username);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function displayValue(name, value) {
  if (name.endsWith('_id') && value) {
    const table = name === 'assignee_id' ? 'users' : 'devices';
    const column = table === 'users' ? 'username' : 'name';
    return db.prepare(`SELECT ${column} AS name FROM ${table} WHERE id = ?`).get(value)?.name || `#${value}`;
  }
  return value ?? '';
}

function recordsPage(entity, user, session) {
  const def = definitions[entity];
  const rows = db.prepare(`SELECT * FROM ${entity} ORDER BY id DESC`).all();
  const headers = Object.keys(def.fields);
  const table = `<table><thead><tr><th>ID</th>${headers.map(h => `<th>${title(h)}</th>`).join('')}<th>History</th>${user.role !== 'viewer' ? '<th>Edit</th>' : ''}</tr></thead><tbody>${rows.map(row =>
    `<tr><td>${row.id}</td>${headers.map(h => `<td>${escape(displayValue(h, row[h]))}</td>`).join('')}<td><a href="/history?entity=${entity}&amp;id=${row.id}">History</a></td>${user.role !== 'viewer' ? `<td><a href="/${entity}?edit=${row.id}">Edit</a></td>` : ''}</tr>`).join('')}</tbody></table>`;
  return `<h2>${escape(def.label)}</h2>${entity === 'observations' ? '<p>Observations are manually recorded; no automatic device or network polling is configured.</p>' : ''}
    ${table}${user.role !== 'viewer' ? `<h3>Add record</h3><form method="post" action="/${entity}">${csrf(session)}${formFields(def)}<button>Save</button></form>` : ''}`;
}

function dashboard(user, session) {
  const counts = Object.entries(definitions).map(([key, def]) =>
    `<li><a href="/${key}">${escape(def.label)}</a>: ${db.prepare(`SELECT COUNT(*) AS count FROM ${key}`).get().count}</li>`).join('');
  const deviceStatus = db.prepare('SELECT status, COUNT(*) AS count FROM devices GROUP BY status ORDER BY status').all();
  const incidentStatus = db.prepare('SELECT status, COUNT(*) AS count FROM incidents GROUP BY status ORDER BY status').all();
  const latest = db.prepare(`SELECT o.*, d.name AS device FROM observations o JOIN devices d ON d.id = o.device_id
    WHERE o.id = (SELECT o2.id FROM observations o2 WHERE o2.device_id = o.device_id AND o2.category = o.category ORDER BY o2.observed_at DESC, o2.id DESC LIMIT 1)
    ORDER BY o.observed_at DESC, o.id DESC`).all();
  const summary = rows => rows.length ? rows.map(r => `${escape(r.status)}: ${r.count}`).join(', ') : 'None';
  return `<h2>Operational report</h2><ul>${counts}</ul><p>Devices: ${summary(deviceStatus)}</p><p>Incidents: ${summary(incidentStatus)}</p>
    <h3>Latest monitoring observations</h3><table><tr><th>Device</th><th>Category</th><th>Status</th><th>Observed at</th><th>Note</th></tr>${latest.map(r =>
    `<tr><td>${escape(r.device)}</td><td>${escape(r.category)}</td><td>${escape(r.status)}</td><td>${escape(r.observed_at)}</td><td>${escape(r.note)}</td></tr>`).join('')}</table>
    <form method="post" action="/logout">${csrf(session)}<button>Log out</button></form>`;
}

function usersPage(session) {
  const users = db.prepare('SELECT id, username, role, active FROM users ORDER BY username').all();
  return `<h2>Users and access</h2><p>Administrators manage users; operators manage operational records; viewers have read-only access.</p>
    <table><tr><th>Username</th><th>Role</th><th>Active</th><th>Manage</th></tr>${users.map(u =>
    `<tr><td>${escape(u.username)}</td><td>${escape(u.role)}</td><td>${u.active ? 'Yes' : 'No'}</td><td><form method="post" action="/users">${csrf(session)}
    <input type="hidden" name="id" value="${u.id}"><select name="role">${['admin', 'operator', 'viewer'].map(r => `<option${u.role === r ? ' selected' : ''}>${r}</option>`).join('')}</select>
    <select name="active"><option value="1"${u.active ? ' selected' : ''}>Active</option><option value="0"${!u.active ? ' selected' : ''}>Disabled</option></select>
    <label>New password (optional)<input type="password" name="password" minlength="12" maxlength="256"></label><button>Update</button></form></td></tr>`).join('')}</table>
    <h3>Add user</h3><form method="post" action="/users">${csrf(session)}
    <label>Username<input name="username" required maxlength="100"></label>
    <label>Password<input type="password" name="password" required minlength="12" maxlength="256"></label>
    <label>Role<select name="role"><option>viewer</option><option>operator</option><option>admin</option></select></label><button>Add user</button></form>`;
}

async function handle(req, res) {
  const [sessionId, session] = getSession(req, res);
  const url = new URL(req.url, 'http://localhost');
  const user = session.userId ? db.prepare('SELECT id, username, role, active FROM users WHERE id = ?').get(session.userId) : null;
  if (session.userId && (!user || !user.active)) {
    sessions.delete(sessionId);
    return redirect(res, '/');
  }
  let form;
  if (req.method === 'POST') {
    form = await readForm(req);
    if (form.get('csrf') !== session.csrf) return page(res, user, '<p>Invalid request.</p>', 403);
  } else if (req.method !== 'GET') {
    return page(res, user, '<p>Method not allowed.</p>', 405);
  }
  if (!user) {
    if (req.method === 'POST' && url.pathname === '/login') {
      const ip = req.socket.remoteAddress;
      const attempt = loginAttempts.get(ip);
      if (attempt && attempt.until > Date.now() && attempt.count >= 10) return page(res, null, '<p>Too many attempts. Try again later.</p>', 429);
      const username = (form.get('username') || '').slice(0, 100);
      const password = (form.get('password') || '').slice(0, 256);
      const account = db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(username);
      if (account && verifyPassword(password, account.password)) {
        loginAttempts.delete(ip);
        sessions.delete(sessionId);
        const [, next] = newSession(res);
        next.userId = account.id;
        return redirect(res, '/');
      }
      const count = attempt && attempt.until > Date.now() ? attempt.count + 1 : 1;
      for (const [key, value] of loginAttempts) if (value.until <= Date.now()) loginAttempts.delete(key);
      if (!loginAttempts.has(ip) && loginAttempts.size >= 10000) loginAttempts.delete(loginAttempts.keys().next().value);
      loginAttempts.set(ip, { count, until: Date.now() + 15 * 60 * 1000 });
      return page(res, null, '<p class="notice">Invalid username or password.</p><p><a href="/">Try again</a></p>', 401);
    }
    return page(res, null, `<h2>Sign in</h2><form method="post" action="/login">${csrf(session)}
      <label>Username<input name="username" required maxlength="100"></label><label>Password<input type="password" name="password" required maxlength="256"></label><button>Sign in</button></form>`);
  }
  if (req.method === 'POST' && url.pathname === '/logout') {
    sessions.delete(sessionId);
    return redirect(res, '/');
  }
  if (url.pathname === '/' && req.method === 'GET') return page(res, user, dashboard(user, session));
  if (url.pathname === '/users') {
    if (user.role !== 'admin') return page(res, user, '<p>Forbidden.</p>', 403);
    if (req.method === 'GET') return page(res, user, usersPage(session));
    const id = form.get('id');
    const role = form.get('role');
    const password = form.get('password') || '';
    if (!['admin', 'operator', 'viewer'].includes(role) || (password && (password.length < 12 || password.length > 256))) throw new Error('Invalid role or password.');
    if (id) {
      if (!/^[1-9]\d*$/.test(id) || !['0', '1'].includes(form.get('active'))) throw new Error('Invalid user.');
      if (Number(id) === user.id && (role !== 'admin' || form.get('active') !== '1')) throw new Error('You cannot disable or demote your own account.');
      if (!db.prepare('SELECT id FROM users WHERE id = ?').get(id)) throw new Error('User not found.');
      db.exec('BEGIN');
      try {
        db.prepare('UPDATE users SET role = ?, active = ? WHERE id = ?').run(role, Number(form.get('active')), id);
        if (password) db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(password), id);
        logChange('users', Number(id), `Updated role to ${role}, active=${form.get('active')}${password ? ', password changed' : ''}`, user.username);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      if (password || form.get('active') === '0') for (const [key, s] of sessions) if (s.userId === Number(id)) sessions.delete(key);
    } else {
      const username = (form.get('username') || '').trim();
      if (!username || username.length > 100 || password.length < 12) throw new Error('A username and password of 12–256 characters are required.');
      db.exec('BEGIN');
      try {
        const result = db.prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)').run(username, hashPassword(password), role);
        logChange('users', Number(result.lastInsertRowid), `Created with role ${role}`, user.username);
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
    return redirect(res, '/users');
  }
  if (url.pathname === '/history' && req.method === 'GET') {
    const entity = url.searchParams.get('entity');
    const id = url.searchParams.get('id');
    if (!Object.hasOwn(definitions, entity) || !/^[1-9]\d*$/.test(id || '')) return page(res, user, '<p>Not found.</p>', 404);
    const rows = db.prepare('SELECT * FROM history WHERE entity = ? AND entity_id = ? ORDER BY id DESC').all(entity, id);
    return page(res, user, `<h2>History: ${escape(definitions[entity].label)} #${escape(id)}</h2><table><tr><th>Time (UTC)</th><th>Actor</th><th>Change</th></tr>${rows.map(r => `<tr><td>${escape(r.created_at)}</td><td>${escape(r.actor)}</td><td>${escape(r.action)}</td></tr>`).join('')}</table>`);
  }
  const entity = url.pathname.slice(1);
  if (!Object.hasOwn(definitions, entity)) return page(res, user, '<p>Not found.</p>', 404);
  if (req.method === 'POST') {
    if (user.role === 'viewer') return page(res, user, '<p>Forbidden.</p>', 403);
    const id = form.get('id');
    if (id && !/^[1-9]\d*$/.test(id)) throw new Error('Invalid record ID.');
    const existing = id ? db.prepare(`SELECT * FROM ${entity} WHERE id = ?`).get(id) : undefined;
    if (id && !existing) throw new Error('Record not found.');
    const values = validFields(definitions[entity], form, existing);
    if (entity === 'incidents' && ['Resolved', 'Closed'].includes(values.status) && !values.resolution) throw new Error('A resolution is required to resolve or close an incident.');
    saveRecord(entity, id ? Number(id) : null, values, user);
    return redirect(res, `/${entity}`);
  }
  const edit = url.searchParams.get('edit');
  if (edit && user.role !== 'viewer') {
    if (!/^[1-9]\d*$/.test(edit)) return page(res, user, '<p>Not found.</p>', 404);
    const record = db.prepare(`SELECT * FROM ${entity} WHERE id = ?`).get(edit);
    if (!record) return page(res, user, '<p>Not found.</p>', 404);
    return page(res, user, `<h2>Edit ${escape(definitions[entity].label)} #${escape(edit)}</h2><form method="post" action="/${entity}">${csrf(session)}<input type="hidden" name="id" value="${escape(edit)}">${formFields(definitions[entity], record)}<button>Save</button></form>`);
  }
  return page(res, user, recordsPage(entity, user, session));
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(error => {
    if (!res.headersSent && !res.destroyed) page(res, null, `<p class="notice">${escape(error.message.startsWith('UNIQUE constraint') ? 'Username already exists.' : error.message)}</p><p><a href="/">Return to dashboard</a></p>`, 400);
  });
});
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () =>
  console.log(`DCOPS listening on http://${process.env.HOST || '127.0.0.1'}:${server.address().port}`));
