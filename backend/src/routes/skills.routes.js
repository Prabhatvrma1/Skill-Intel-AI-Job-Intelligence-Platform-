const express = require('express');
const { getTrendingSkills, getSkillTrend, getSalaryInsights } = require('../controllers/skills.controller');

const router = express.Router();

// GET /api/skills/trending?limit=20
router.get('/trending', getTrendingSkills);

// GET /api/skills/:name/trend
router.get('/:name/trend', getSkillTrend);

// GET /api/salary/insights?role=Backend+Developer
router.get('/salary', getSalaryInsights);

module.exports = router;
