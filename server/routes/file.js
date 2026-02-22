import express from 'express';
import upload from '../utils/multer.js';
import { uploadFile, getFile, downloadFile } from '../controllers/fileController.js';

const router = express.Router();

// POST /api/file/upload — Upload a file
router.post('/upload', upload.single('file'), uploadFile);

// GET /api/file/download/:slug — Download a file (must be before /:slug)
router.get('/download/:slug', downloadFile);

// GET /api/file/:slug — Get file metadata
router.get('/:slug', getFile);

export default router;
