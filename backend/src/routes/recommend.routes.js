const express = require('express');
const { getRecommendations, updateUserSkills } = require('../controllers/recommend.controller');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// POST /api/recommend  — get personalized recommendations
router.post('/', authMiddleware, getRecommendations);

// PUT /api/recommend/skills  — update user's current skills
router.put('/skills', authMiddleware, updateUserSkills);

module.exports = router;
