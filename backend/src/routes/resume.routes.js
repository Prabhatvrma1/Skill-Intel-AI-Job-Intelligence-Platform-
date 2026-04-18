const express = require('express');
const multer = require('multer');
const { uploadResume, getResumeAnalysis } = require('../controllers/resume.controller');
const authMiddleware = require('../middleware/auth');

// Store uploaded files in /uploads temporarily
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF, DOCX, and TXT files are allowed'), false);
  },
});

const router = express.Router();

// POST /api/resume/upload
router.post('/upload', authMiddleware, upload.single('resume'), uploadResume);

// GET /api/resume/analysis
router.get('/analysis', authMiddleware, getResumeAnalysis);

module.exports = router;
