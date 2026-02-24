import express from 'express';
import { createPaste, getPaste, updatePaste, deletePaste, getRawPaste } from '../controllers/pasteController.js';

const router = express.Router();

// POST /api/paste — Create a new paste (username + optional password)
router.post('/', createPaste);

// PUT /api/paste/:slug — Update paste content
router.put('/:slug', updatePaste);

// GET /api/paste/:slug/raw — Get raw paste content as plain text
router.get('/:slug/raw', getRawPaste);

// GET /api/paste/:slug — Retrieve a paste
router.get('/:slug', getPaste);

// DELETE /api/paste/:slug — Delete a paste
router.delete('/:slug', deletePaste);

export default router;
