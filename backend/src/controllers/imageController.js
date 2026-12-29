const { db } = require('../config/db');
const path = require('path');
const fs = require('fs/promises');
const { UPLOAD_DIR } = require('../config/upload');

function withoutFilePath(image) {
  const { filePath, ...metadata } = image;
  return metadata;
}

function resolveImagePath(image) {
  if (!image.filePath?.startsWith('/uploads/')) throw new Error('Invalid document path');
  const fullPath = path.resolve(UPLOAD_DIR, image.filePath.slice('/uploads/'.length));
  const relative = path.relative(UPLOAD_DIR, fullPath);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Invalid document path');
  return fullPath;
}

exports.getProjectImages = async (req, res) => {
  try {
    const images = await db.getProjectImages(req.params.projectId);
    const visible = req.user.role === 'ADMIN'
      ? images
      : images.filter(image => Number(image.uploadedBy) === Number(req.user.id));
    res.json({ success: true, data: visible.map(withoutFilePath) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getProjectImageContent = async (req, res) => {
  try {
    const image = await db.getProjectImageById(req.params.imageId);
    if (!image || Number(image.projectId) !== Number(req.params.projectId)
      || (req.user.role !== 'ADMIN' && Number(image.uploadedBy) !== Number(req.user.id))) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    const fullPath = resolveImagePath(image);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Security-Policy', "default-src 'none'; sandbox");
    return res.download(fullPath, image.caption || image.fileName, error => {
      if (error && !res.headersSent) {
        res.status(error.code === 'ENOENT' ? 404 : 500).json({ success: false, message: 'Unable to retrieve document' });
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.addProjectImage = async (req, res) => {
  try {
    const { caption } = req.body;
    const file = req.file;
    if (!file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }

    const image = await db.createProjectImage({
      projectId: req.params.projectId,
      fileName: file.filename,
      filePath: `/uploads/${path.relative(UPLOAD_DIR, file.path).split(path.sep).join('/')}`,
      mimeType: file.mimetype,
      fileSize: file.size,
      caption: caption || '',
      uploadedBy: req.user.id
    });

    res.status(201).json({ success: true, message: 'Image uploaded successfully', data: withoutFilePath(image) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteProjectImage = async (req, res) => {
  try {
    const image = await db.getProjectImageById(req.params.imageId);
    if (!image || Number(image.projectId) !== Number(req.params.projectId)) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    try {
      await fs.unlink(resolveImagePath(image));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    const deleted = await db.deleteProjectImage(req.params.imageId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Image not found' });
    }

    res.json({ success: true, message: 'Image deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};