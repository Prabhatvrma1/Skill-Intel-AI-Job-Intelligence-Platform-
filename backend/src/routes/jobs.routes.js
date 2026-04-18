const express = require('express');
const { getJobs, getTrendingJobs, triggerScrape } = require('../controllers/jobs.controller');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// GET /api/jobs?page=1&limit=20&location=Bangalore&skill=Python
router.get('/', getJobs);

// GET /api/jobs/trending
router.get('/trending', getTrendingJobs);

// POST /api/jobs/scrape  (admin/dev only — triggers manual scrape)
router.post('/scrape', authMiddleware, triggerScrape);

module.exports = router;
