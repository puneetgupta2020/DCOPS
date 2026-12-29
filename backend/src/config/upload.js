const path = require('path');
const fs = require('fs');
const multer = require('multer');

const BASE_UPLOAD_DIR = path.join(__dirname, '../../uploads');
if (!fs.existsSync(BASE_UPLOAD_DIR)) {
  fs.mkdirSync(BASE_UPLOAD_DIR, { recursive: true });
}

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv'
];

const ALLOWED_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv'
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Dynamic folder: uploads/{uploadPath}/{categoryKey}/
    const uploadPath = req.body.uploadPath || 'categories';
    const categoryKey = req.body.categoryKey || req.body.category || 'general';
    const uploadDir = path.join(BASE_UPLOAD_DIR, String(uploadPath), String(categoryKey));
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const baseName = path.basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .slice(0, 60) || 'document';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${baseName}-${unique}${ext}`);
  }
});

const projectStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(BASE_UPLOAD_DIR, 'projects');
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: storage.getFilename
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.includes(file.mimetype) && ALLOWED_EXTENSIONS.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only document files (jpg, png, pdf, doc, docx, xls, xlsx, txt, csv) are allowed'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 } // 20 MB
});

const uploadProject = multer({
  storage: projectStorage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }
});

module.exports = { upload, uploadProject, UPLOAD_DIR: BASE_UPLOAD_DIR };