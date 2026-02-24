import Paste from '../models/Paste.js';
import bcrypt from 'bcryptjs';
import validator from 'validator';

const ALLOWED_EXPIRY = ['1h', '1d', '7d', '30d', 'never'];
const MAX_CONTENT_LENGTH = 500000;
const SLUG_REGEX = /^[a-z0-9_-]{3,30}$/;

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
 * POST /api/paste
 * Create a new paste with a user-chosen username (slug).
 * Does NOT require content yet — content can be added via PUT.
 */
export const createPaste = async (req, res) => {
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
    const existing = await Paste.findOne({ slug });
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

    // Create paste (content starts empty, user will fill it in the editor)
    const paste = await Paste.create({
      slug,
      content: '',
      language: 'plaintext',
      expiresAt,
      burnAfterRead: burnAfterRead || false,
      password: hashedPassword,
    });

    return res.status(201).json({
      slug: paste.slug,
      message: 'Paste created. You can now add content.',
    });
  } catch (error) {
    console.error('Create paste error:', error.message);
    return res.status(500).json({ error: 'Failed to create paste.' });
  }
};

/**
 * PUT /api/paste/:slug
 * Update paste content (used by the creator to save text).
 */
export const updatePaste = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ error: 'Invalid slug format.' });
    }

    const { content, language } = req.body;

    if (content === undefined || content === null) {
      return res.status(400).json({ error: 'Content is required.' });
    }

    if (typeof content !== 'string') {
      return res.status(400).json({ error: 'Content must be a string.' });
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      return res.status(400).json({ error: `Content exceeds maximum length of ${MAX_CONTENT_LENGTH.toLocaleString()} characters.` });
    }

    if (content.trim().length === 0) {
      return res.status(400).json({ error: 'Content cannot be empty.' });
    }

    const paste = await Paste.findOne({ slug });

    if (!paste) {
      return res.status(404).json({ error: 'Paste not found.' });
    }

    if (paste.burned) {
      return res.status(410).json({ error: 'This paste has been burned.' });
    }

    paste.content = content;
    if (language) paste.language = language;
    await paste.save();

    return res.status(200).json({
      slug: paste.slug,
      message: 'Paste updated successfully.',
    });
  } catch (error) {
    console.error('Update paste error:', error.message);
    return res.status(500).json({ error: 'Failed to update paste.' });
  }
};

/**
 * GET /api/paste/:slug
 * Retrieve a paste by slug.
 */
export const getPaste = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ error: 'Invalid slug format.' });
    }

    const paste = await Paste.findOne({ slug });

    // Not found
    if (!paste) {
      return res.status(404).json({ error: 'Paste not found.' });
    }

    // Already burned
    if (paste.burned) {
      return res.status(410).json({ error: 'This paste has been burned after reading.' });
    }

    // Expired
    if (paste.expiresAt && paste.expiresAt < new Date()) {
      await Paste.deleteOne({ slug });
      return res.status(410).json({ error: 'This paste has expired.' });
    }

    // Password protected
    if (paste.password) {
      const providedPassword = req.headers['x-paste-password'];

      if (!providedPassword) {
        return res.status(401).json({ passwordRequired: true });
      }

      const isMatch = await bcrypt.compare(providedPassword, paste.password);
      if (!isMatch) {
        return res.status(403).json({ error: 'Incorrect password.' });
      }
    }

    // Increment view count
    paste.viewCount += 1;

    // Handle burn after read
    let burned = false;
    if (paste.burnAfterRead) {
      paste.burned = true;
      burned = true;
    }

    await paste.save();

    // Return paste data (never include the hashed password)
    return res.status(200).json({
      slug: paste.slug,
      content: paste.content,
      language: paste.language,
      createdAt: paste.createdAt,
      expiresAt: paste.expiresAt,
      burnAfterRead: paste.burnAfterRead,
      burned,
      viewCount: paste.viewCount,
    });
  } catch (error) {
    console.error('Get paste error:', error.message);
    return res.status(500).json({ error: 'Failed to retrieve paste.' });
  }
};

/**
 * DELETE /api/paste/:slug
 * Delete a paste by slug.
 */
export const deletePaste = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).json({ error: 'Invalid slug format.' });
    }

    const result = await Paste.findOneAndDelete({ slug });

    if (!result) {
      return res.status(404).json({ error: 'Paste not found.' });
    }

    return res.status(200).json({ message: 'Paste deleted successfully.' });
  } catch (error) {
    console.error('Delete paste error:', error.message);
    return res.status(500).json({ error: 'Failed to delete paste.' });
  }
};

/**
 * GET /api/paste/:slug/raw
 * Return paste content as plain text.
 */
export const getRawPaste = async (req, res) => {
  try {
    const slug = sanitizeSlug(req.params.slug);
    if (!slug) {
      return res.status(400).send('Invalid slug format.');
    }

    const paste = await Paste.findOne({ slug });

    if (!paste) {
      return res.status(404).send('Paste not found.');
    }

    if (paste.burned) {
      return res.status(410).send('This paste has been burned after reading.');
    }

    if (paste.expiresAt && paste.expiresAt < new Date()) {
      await Paste.deleteOne({ slug });
      return res.status(410).send('This paste has expired.');
    }

    // Password-protected pastes cannot be viewed raw
    if (paste.password) {
      return res.status(401).send('This paste is password protected. Use the web UI to view it.');
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.send(paste.content || '');
  } catch (error) {
    console.error('Get raw paste error:', error.message);
    return res.status(500).send('Failed to retrieve paste.');
  }
};
