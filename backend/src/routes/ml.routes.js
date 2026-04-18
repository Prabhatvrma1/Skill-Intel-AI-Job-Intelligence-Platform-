const express = require('express');
const authMiddleware = require('../middleware/auth');
const {
  triggerTraining, getTrainingStatus,
  getSalaryPrediction, getSkillForecast,
} = require('../controllers/ml.controller');

const router = express.Router();

// Trigger model training (admin/internal)
router.post('/train', authMiddleware, triggerTraining);
router.get('/train/status', authMiddleware, getTrainingStatus);

// Prediction endpoints (user-facing)
router.get('/salary', authMiddleware, getSalaryPrediction);
router.get('/forecast/:skill', authMiddleware, getSkillForecast);

module.exports = router;
