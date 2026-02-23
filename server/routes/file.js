import express from 'express';
import upload from '../utils/multer.js';
import { createFileEntry, uploadFile, getFile, downloadFile } from '../controllers/fileController.js';

const router = express.Router();

// POST /api/file — Create a file entry with username (slug)
router.post('/', createFileEntry);

// PUT /api/file/:slug/upload — Upload actual file for an existing slug
router.put('/:slug/upload', upload.single('file'), uploadFile);

// GET /api/file/download/:slug — Download a file (must be before /:slug)
router.get('/download/:slug', downloadFile);

// GET /api/file/:slug — Get file metadata
router.get('/:slug', getFile);

export default router;
