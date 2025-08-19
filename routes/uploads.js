// routes/uploads.js
const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const { v4: uuid } = require('uuid');
const mime = require('mime-types');

const router = express.Router();

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = mime.extension(file.mimetype) || 'bin';
    cb(null, `${uuid()}.${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// Fichier générique (images, pdf, zip, ...):
router.post('/file', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ url, mime: req.file.mimetype, size: req.file.size });
});

// Message audio (enregistré côté mobile)
router.post('/voice', upload.single('voice'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier vocal' });
  // Option: valider mimetype audio/*
  if (!req.file.mimetype.startsWith('audio/')) {
    return res.status(415).json({ error: 'Type non audio' });
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ url, mime: req.file.mimetype, size: req.file.size });
});

module.exports = router;
