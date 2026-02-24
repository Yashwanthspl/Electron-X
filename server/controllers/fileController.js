import File from '../models/File.js';
import bcrypt from 'bcryptjs';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';

const ALLOWED_EXPIRY = ['1h', '1d', '7d', '30d', 'never'];
const SLUG_REGEX = /^[a-z0-9_-]{3,30}$/;
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
const BLOCKED_EXTENSIONS = ['.exe', '.bat', '.sh', '.cmd', '.msi', '.ps1', '.php'];

/**
 * Sanitize and validate slug from params.
 */
const sanitizeSlug = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const slug = raw.trim().toLowerCase();
  return SLUG_REGEX.test(slug) ? slug : null;
};

/**
 * Calculate expiresAt date from expiry string.
 */
const getExpiresAt = (expiry) => {
  const now = new Date();
  switch (expiry) {
    case '1h':
      return new Date(now.getTime() + 60 * 60 * 1000);
    case '1d':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case '7d':
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case '30d':
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    case 'never':
    default:
      return null;
  }
};

/**
 * POST /api/file
 * Create a file entry with a user-chosen username (slug).
 * File is NOT uploaded yet — just reserves the username.
 */
export const createFileEntry = async (req, res) => {
  try {
    const { username, password, expiry, burnAfterRead } = req.body;

    // Validate username
    if (!username || !username.trim()) {
      return res.status(400).json({ error: 'Username is required.' });
    }

    const slug = sanitizeSlug(username);
    if (!slug) {
      return res.status(400).json({
        error: 'Username must be 3-30 characters and can only contain letters, numbers, hyphens, and underscores.',
      });
    }

    // Validate expiry value
    if (expiry && !ALLOWED_EXPIRY.includes(expiry)) {
      return res.status(400).json({ error: 'Invalid expiry value.' });
    }

    // Check if username is already taken
    const existing = await File.findOne({ slug });
    if (existing) {
      return res.status(409).json({ error: 'Username is already taken. Choose a different one.' });
    }

    // Calculate expiry
    const expiresAt = getExpiresAt(expiry || 'never');
    // Hash password if provided
    let hashedPassword = null;
    if (password && password.trim()) {
      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
      hashedPassword = await bcrypt.hash(password, saltRounds);
    }

    // Create file entry without actual file yet
    const file = await File.create({
      slug,
      cloudinaryUrl: '',
      publicId: '',
      originalName: '',
      mimeType: '',
      fileSize: 0,
      expiresAt,
      burnAfterRead: burnAfterRead || false,
      password: hashedPassword,
    });

    return res.status(201).json({
      slug: file.slug,
      message: 'File entry created. You can now upload a file.',
    });
  } catch (error) {
    console.error('Create file entry error:', error.message);
    return res.status(500).json({ error: 'Failed to create file entry.' });
  }
};

/**
 * PUT /api/file/:slug/upload
 * Upload the actual file for an existing slug.
 */
export const uploadFile = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ error: 'Invalid slug format.' });
    }

    // Validate file exists in request
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    // Server-side file size check
    if (req.file.size > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'File exceeds maximum size of 25 MB.' });
    }

    // Block dangerous file extensions
    const ext = '.' + (req.file.originalname.split('.').pop()?.toLowerCase() || '');
    if (BLOCKED_EXTENSIONS.includes(ext)) {
      return res.status(400).json({ error: `File type "${ext}" is not allowed for security reasons.` });
    }

    const file = await File.findOne({ slug });
    if (!file) {
      return res.status(404).json({ error: 'File entry not found.' });
    }

    // Upload to Cloudinary
    const { url, public_id } = await uploadToCloudinary(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    // Update file record with actual file data
    file.cloudinaryUrl = url;
    file.publicId = public_id;
    file.originalName = req.file.originalname;
    file.mimeType = req.file.mimetype;
    file.fileSize = req.file.size;
    await file.save();

    return res.status(200).json({
      slug: file.slug,
      originalName: file.originalName,
      fileSize: file.fileSize,
      message: 'File uploaded successfully.',
    });
  } catch (error) {
    console.error('Upload file error:', error.message);
    return res.status(500).json({ error: 'Failed to upload file.' });
  }
};

/**
 * GET /api/file/:slug
 * Retrieve file metadata by slug. Requires password if set.
 */
export const getFile = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ error: 'Invalid slug format.' });
    }

    const file = await File.findOne({ slug });

    // Not found
    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    // Already burned
    if (file.burned) {
      return res.status(410).json({ error: 'This file has been burned after download.' });
    }

    // Expired
    if (file.expiresAt && file.expiresAt < new Date()) {
      await File.deleteOne({ slug });
      return res.status(410).json({ error: 'This file has expired.' });
    }

    // Password check
    if (file.password) {
      const providedPassword = req.headers['x-file-password'];
      if (!providedPassword) {
        return res.status(401).json({ passwordRequired: true });
      }
      const isMatch = await bcrypt.compare(providedPassword, file.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }
    }

    // Never return password hash
    return res.status(200).json({
      originalName: file.originalName,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      cloudinaryUrl: file.cloudinaryUrl,
      downloadCount: file.downloadCount,
      createdAt: file.createdAt,
      expiresAt: file.expiresAt,
      burnAfterRead: file.burnAfterRead,
      hasPassword: !!file.password,
    });
  } catch (error) {
    console.error('Get file error:', error.message);
    return res.status(500).json({ error: 'Failed to retrieve file.' });
  }
};

/**
 * GET /api/file/download/:slug
 * Download a file — streams it with correct filename & content-type.
 * Requires password via x-file-password header if protected.
 */
export const downloadFile = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ error: 'Invalid slug format.' });
    }

    const file = await File.findOne({ slug });

    // Not found
    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }

    // Already burned
    if (file.burned) {
      return res.status(410).json({ error: 'This file has been burned after download.' });
    }

    // Expired
    if (file.expiresAt && file.expiresAt < new Date()) {
      await File.deleteOne({ slug });
      return res.status(410).json({ error: 'This file has expired.' });
    }

    // Password check
    if (file.password) {
      const providedPassword = req.headers['x-file-password'];
      if (!providedPassword) {
        return res.status(401).json({ passwordRequired: true });
      }
      const isMatch = await bcrypt.compare(providedPassword, file.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }
    }

    // Increment download count
    file.downloadCount += 1;

    // Handle burn after read
    if (file.burnAfterRead) {
      await deleteFromCloudinary(file.publicId);
      file.burned = true;
    }

    await file.save();

    // Fetch the file from Cloudinary and stream it with proper headers
    const response = await fetch(file.cloudinaryUrl);
    if (!response.ok) {
      return res.status(500).json({ error: 'Failed to fetch file from storage.' });
    }

    // Set proper headers for download with original filename
    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);
    if (file.fileSize) {
      res.setHeader('Content-Length', file.fileSize);
    }

    // Pipe the response body to client
    const reader = response.body.getReader();
    const pump = async () => {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    };
    await pump();
  } catch (error) {
    console.error('Download file error:', error.message);
    return res.status(500).json({ error: 'Failed to download file.' });
  }
};
