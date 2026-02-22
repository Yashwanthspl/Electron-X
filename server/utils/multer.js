import multer from 'multer';
import path from 'path';

// Dangerous file extensions to block
const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.sh', '.cmd', '.msi', '.ps1', '.php'];

// File filter to reject dangerous extensions
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (BLOCKED_EXTENSIONS.includes(ext)) {
    return cb(new Error(`File type "${ext}" is not allowed.`), false);
  }
  cb(null, true);
};

// Configure multer with memory storage (no disk writes)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB
  },
  fileFilter,
});

export default upload;
