const multer = require('multer');
const sharp  = require('sharp');
const path   = require('path');
const fs     = require('fs');
const { v4: uuidv4 } = require('uuid');

const UPLOAD_DIR = path.join(__dirname, '../../public/uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Use memoryStorage so we can process with sharp before writing
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Only JPG, PNG, and WebP images are allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// Middleware: resize + save after multer
async function processImage(req, res, next) {
  if (!req.file) return next();
  try {
    const filename = `${uuidv4()}.webp`;
    const outPath  = path.join(UPLOAD_DIR, filename);

    await sharp(req.file.buffer)
      .resize(1200, 630, { fit: 'cover', position: 'attention' })
      .webp({ quality: 82 })
      .toFile(outPath);

    req.file.savedPath = `/uploads/${filename}`;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { upload, processImage };