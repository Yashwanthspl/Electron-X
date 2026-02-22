import File from '../models/File.js';
import { nanoid } from 'nanoid';
import { uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';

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
 * POST /api/file/upload
 * Upload a file to Cloudinary and save metadata to MongoDB.
 */
export const uploadFile = async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const { expiry, burnAfterRead } = req.body;

    // Upload to Cloudinary
    const { url, public_id } = await uploadToCloudinary(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    // Generate unique 8-character slug
    const slug = nanoid(8);

    // Calculate expiry
    const expiresAt = getExpiresAt(expiry);

    // Save file metadata to MongoDB
    const file = await File.create({
      slug,
      cloudinaryUrl: url,
      publicId: public_id,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      expiresAt,
      burnAfterRead: burnAfterRead === 'true' || burnAfterRead === true,
    });

    return res.status(201).json({
      slug: file.slug,
      shareUrl: `/file/${file.slug}`,
      fileUrl: file.cloudinaryUrl,
    });
  } catch (error) {
    console.error('Upload file error:', error.message);
    return res.status(500).json({ error: 'Failed to upload file.' });
  }
};

/**
 * GET /api/file/:slug
 * Retrieve file metadata by slug.
 */
export const getFile = async (req, res) => {
  try {
    const { slug } = req.params;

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

    return res.status(200).json({
      originalName: file.originalName,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      cloudinaryUrl: file.cloudinaryUrl,
      downloadCount: file.downloadCount,
      createdAt: file.createdAt,
      expiresAt: file.expiresAt,
      burnAfterRead: file.burnAfterRead,
    });
  } catch (error) {
    console.error('Get file error:', error.message);
    return res.status(500).json({ error: 'Failed to retrieve file.' });
  }
};

/**
 * GET /api/file/download/:slug
 * Download a file — increments count, handles burn-after-read, redirects to Cloudinary URL.
 */
export const downloadFile = async (req, res) => {
  try {
    const { slug } = req.params;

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

    // Increment download count
    file.downloadCount += 1;

    // Handle burn after read
    if (file.burnAfterRead) {
      // Delete from Cloudinary
      await deleteFromCloudinary(file.publicId);
      file.burned = true;
    }

    await file.save();

    // Redirect to Cloudinary URL
    return res.redirect(file.cloudinaryUrl);
  } catch (error) {
    console.error('Download file error:', error.message);
    return res.status(500).json({ error: 'Failed to download file.' });
  }
};
