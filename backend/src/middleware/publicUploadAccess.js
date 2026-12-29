const path = require('path');
const { db } = require('../config/db');

async function publicUploadAccess(req, res, next) {
  let decoded;
  try {
    decoded = decodeURIComponent(req.path);
  } catch {
    return res.status(400).send('Invalid upload path');
  }

  const segments = decoded.split('/');
  if (decoded.includes('\\') || decoded.includes(':')
    || segments.some(segment => /[. ]$/.test(segment) || /~\d/i.test(segment))) {
    return res.status(404).send('Not found');
  }

  const filePath = path.posix.normalize(`/uploads/${decoded}`);
  try {
    if (!await db.isPublicCategoryDocument(filePath, path.posix.basename(filePath))) {
      return res.status(404).send('Not found');
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = { publicUploadAccess };
