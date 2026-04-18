const prisma = require('../config/prisma');
const axios = require('axios');
const { getCache, setCache } = require('../config/redis');
const logger = require('../utils/logger');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

/**
 * POST /api/ml/train
 * Fetches all jobs + skill history from the DB and sends to the ML
 * microservice for GradientBoosting training. Runs async.
 */
async function triggerTraining(req, res, next) {
  try {
    logger.info('Phase 3: Fetching data for ML training...');

    const [jobs, skillHistory] = await Promise.all([
      prisma.job.findMany({
        select: {
          id: true, title: true, location: true,
          salaryMin: true, salaryMax: true, skills: true,
        },
      }),
      prisma.skillHistory.findMany({
        include: { skill: { select: { skillName: true } } },
        orderBy: { recordedAt: 'asc' },
      }),
    ]);

    const historyPayload = skillHistory.map(h => ({
      skillName: h.skill.skillName,
      demandCount: h.demandCount,
      recordedAt: h.recordedAt.toISOString(),
    }));

    logger.info(`Sending ${jobs.length} jobs and ${historyPayload.length} history rows to ML service`);

    // Fire-and-forget — response returns immediately
    axios.post(`${ML_URL}/train`, {
      jobs,
      skill_history: historyPayload,
    }).then(() => {
      logger.info('✅ ML training triggered successfully');
    }).catch(err => {
      logger.error('ML training POST failed:', err.message);
    });

    res.json({
      success: true,
      message: 'ML training started in background',
      payload_stats: { jobs: jobs.length, history_rows: historyPayload.length },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/ml/train/status
 * Polls the ML microservice for training status.
 */
async function getTrainingStatus(req, res, next) {
  try {
    const { data } = await axios.get(`${ML_URL}/train/status`);
    res.json({ success: true, data });
  } catch (err) {
    res.json({ success: false, message: 'ML service unreachable', error: err.message });
  }
}

/**
 * GET /api/ml/salary?role=Backend+Developer&skills=python,aws
 */
async function getSalaryPrediction(req, res, next) {
  try {
    const { role = 'software engineer', skills = '' } = req.query;
    const cacheKey = `ml:salary:${role}:${skills}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const { data } = await axios.get(`${ML_URL}/predict-salary`, {
      params: { role, skills },
    });
    await setCache(cacheKey, data, 1800); // 30 min
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/ml/forecast/:skill?months=6
 */
async function getSkillForecast(req, res, next) {
  try {
    const { skill } = req.params;
    const months = parseInt(req.query.months) || 6;
    const cacheKey = `ml:forecast:${skill}:${months}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const { data } = await axios.get(`${ML_URL}/skill-forecast/${skill}`, {
      params: { months },
    });
    await setCache(cacheKey, data, 1800);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { triggerTraining, getTrainingStatus, getSalaryPrediction, getSkillForecast };
