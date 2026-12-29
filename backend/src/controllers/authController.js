const { db } = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.getUsers = async (req, res) => {
  try {
    const users = await db.getUsers();
    if (req.user.role !== 'ADMIN') {
      const ownUser = users.find(user => Number(user.id) === Number(req.user.id));
      return res.json({ success: true, data: ownUser ? [ownUser] : [] });
    }
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCurrentUser = async (req, res) => {
  try {
    const { passwordHash, ...safeUser } = req.user;
    res.json({ success: true, data: safeUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Username and password are required.' });
    }

    const normalizedRole = String(role || '').toUpperCase();
    const user = await db.getUserByUsername(username);
    if (
      !user
      || (normalizedRole && String(user.role).toUpperCase() !== normalizedRole)
      || !user.passwordHash
      || !(await bcrypt.compare(password, user.passwordHash))
    ) {
      return res.status(401).json({ success: false, message: 'Invalid username, password, or selected role.' });
    }

    const { passwordHash, ...safeUser } = user;
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }
    res.json({
      success: true,
      message: `Logged in as ${safeUser.fullName} (${safeUser.role})`,
      token: jwt.sign({}, process.env.JWT_SECRET, { subject: String(safeUser.id), expiresIn: '12h' }),
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createStaff = async (req, res) => {
  try {
    const { username, password, fullName, email, role, title, phone } = req.body;
    if (!username || !fullName || !email || !password) {
      return res.status(400).json({ success: false, message: 'Username, password, Full Name, and Email are required' });
    }
    if (role && !['ADMIN', 'STAFF'].includes(String(role).toUpperCase())) {
      return res.status(400).json({ success: false, message: 'Account role must be Admin or Engineering Staff.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    const defaultProjectRole = await resolveDefaultProjectRole(req.body.defaultProjectRole);
    const newUser = await db.createUser({ username, password, fullName, email, role, title, phone, defaultProjectRole });
    res.status(201).json({ success: true, data: newUser });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

exports.updateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, password, fullName, email, role, title, phone } = req.body;
    if (password && password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    if (role && !['ADMIN', 'STAFF'].includes(String(role).toUpperCase())) {
      return res.status(400).json({ success: false, message: 'Account role must be Admin or Engineering Staff.' });
    }

    const existing = await db.getUserById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    const updated = await db.updateUser(Number(id), {
      username: username || existing.username,
      fullName: fullName || existing.fullName,
      email: email || existing.email,
      role: role || existing.role,
      title: title || existing.title,
      phone: phone || existing.phone,
      ...(Object.prototype.hasOwnProperty.call(req.body, 'defaultProjectRole')
        ? { defaultProjectRole: await resolveDefaultProjectRole(req.body.defaultProjectRole) }
        : {}),
      ...(password ? { password } : {})
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

async function resolveDefaultProjectRole(roleKey) {
  if (!roleKey) return null;
  const role = await db.getRoleByKey(String(roleKey));
  if (!role || !role.isActive) {
    const error = new Error('Selected default project role is unavailable.');
    error.statusCode = 400;
    throw error;
  }
  return role.roleKey;
}

exports.deleteStaff = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db.getUserById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    await db.deleteUser(Number(id));

    res.json({ success: true, message: 'Staff member deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
