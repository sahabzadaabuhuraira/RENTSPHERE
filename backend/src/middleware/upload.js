const multer = require('multer');
const path = require('path');
const fs = require('fs');

const dir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, dir),
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
});

const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);

const photos = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!allowed.has(file.mimetype)) {
      return cb(Object.assign(new Error('Only JPEG, PNG, and WEBP images are allowed'), { status: 400 }));
    }
    cb(null, true);
  },
});

module.exports = { photos };
