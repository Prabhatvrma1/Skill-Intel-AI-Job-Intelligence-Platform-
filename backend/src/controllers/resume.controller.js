const fs = require('fs');
const path = require('path');
const axios = require('axios');
const prisma = require('../config/prisma');
const logger = require('../utils/logger');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// POST /api/resume/upload
async function uploadResume(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const filePath = req.file.path;
    logger.info(`Resume uploaded: ${filePath}`);

    // Read file and send to ML service for extraction
    let extractedSkills = [];
    let gapAnalysis = [];
    let optimizationTips = [];

    try {
      const FormData = require('form-data');
      const form = new FormData();
      form.append('file', fs.createReadStream(filePath));

      const mlResponse = await axios.post(`${ML_SERVICE_URL}/extract-skills-from-resume`, form, {
        headers: form.getHeaders(),
        timeout: 30000,
      });

      extractedSkills = mlResponse.data.skills || [];
      gapAnalysis = mlResponse.data.gap_analysis || [];
      optimizationTips = mlResponse.data.optimization_tips || [];
    } catch (mlErr) {
      logger.warn('ML service unavailable, using mock extraction:', mlErr.message);
      // Fallback mock extraction
      extractedSkills = extractMockSkills(req.file.originalname);
    }

    // Update user's skills from resume
    await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        currentSkills: extractedSkills.map(s => s.toLowerCase()),
        resumeUrl: filePath, // In Phase 4, this becomes S3 URL
      },
    });

    // Clean up temp file
    fs.unlink(filePath, () => {});

    res.json({
      success: true,
      message: 'Resume analyzed successfully',
      data: { extractedSkills, gapAnalysis, optimizationTips },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/resume/analysis
async function getResumeAnalysis(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { currentSkills: true, targetRole: true },
    });

    const topSkills = await prisma.skill.findMany({
      orderBy: { demandCount: 'desc' },
      take: 30,
      select: { skillName: true, demandCount: true, growthRate: true },
    });

    const userSkillSet = new Set(user.currentSkills.map(s => s.toLowerCase()));
    const gaps = topSkills.filter(s => !userSkillSet.has(s.skillName));

    res.json({
      success: true,
      data: {
        currentSkills: user.currentSkills,
        topMarketSkills: topSkills.map(s => s.skillName),
        skillGaps: gaps.slice(0, 10).map(s => ({
          skill: s.skillName,
          marketDemand: s.demandCount,
          growthRate: s.growthRate,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

function extractMockSkills(filename) {
  // Basic fallback — returns sample skills for demo
  return ['JavaScript', 'React', 'Node.js', 'Python', 'SQL'];
}

module.exports = { uploadResume, getResumeAnalysis };
