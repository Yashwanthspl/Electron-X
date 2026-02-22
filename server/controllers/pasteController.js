import Paste from '../models/Paste.js';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import validator from 'validator';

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
 * Create a new text paste.
 */
export const createPaste = async (req, res) => {
  try {
    const { content, language, expiry, burnAfterRead, password } = req.body;

    // Validate content
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required and must not be empty.' });
    }

    if (content.length > 500000) {
      return res.status(400).json({ error: 'Content exceeds maximum length of 500,000 characters.' });
    }

    // Generate unique 8-character slug
    const slug = nanoid(8);

    // Calculate expiry
    const expiresAt = getExpiresAt(expiry);

    // Hash password if provided
    let hashedPassword = null;
    if (password && password.trim()) {
      const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 10;
      hashedPassword = await bcrypt.hash(password, saltRounds);
    }

    // Save to MongoDB
    const paste = await Paste.create({
      slug,
      content,
      language: language || 'plaintext',
      expiresAt,
      burnAfterRead: burnAfterRead || false,
      password: hashedPassword,
    });

    return res.status(201).json({
      slug: paste.slug,
      shareUrl: `/paste/${paste.slug}`,
    });
  } catch (error) {
    console.error('Create paste error:', error.message);
    return res.status(500).json({ error: 'Failed to create paste.' });
  }
};

/**
 * GET /api/paste/:slug
 * Retrieve a paste by slug.
 */
export const getPaste = async (req, res) => {
  try {
    const { slug } = req.params;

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
    const { slug } = req.params;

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
