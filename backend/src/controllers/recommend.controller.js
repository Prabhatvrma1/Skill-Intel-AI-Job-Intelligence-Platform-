const prisma = require('../config/prisma');
const { generateRecommendations } = require('../services/recommendation');

// POST /api/recommend
async function getRecommendations(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, currentSkills: true, targetRole: true },
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Allow override from request body
    const userSkills = req.body.skills || user.currentSkills;

    const topSkills = await prisma.skill.findMany({
      orderBy: { demandCount: 'desc' },
      take: 50,
    });

    const recommendations = generateRecommendations(userSkills, topSkills, user.targetRole);

    // Save to DB
    const saved = await prisma.recommendation.create({
      data: {
        userId: user.id,
        recommendedSkills: recommendations.map(r => r.skillName),
        matchScore: recommendations[0]?.score || 0,
        reasoning: `Based on ${userSkills.length} current skills vs top ${topSkills.length} market demands`,
      },
    });

    res.json({ success: true, data: { recommendations, recommendationId: saved.id } });
  } catch (err) {
    next(err);
  }
}

// PUT /api/recommend/skills
async function updateUserSkills(req, res, next) {
  try {
    const { skills } = req.body;
    if (!Array.isArray(skills)) {
      return res.status(400).json({ success: false, message: 'skills must be an array' });
    }
    const normalised = skills.map(s => s.trim().toLowerCase());
    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: { currentSkills: normalised },
      select: { id: true, name: true, currentSkills: true },
    });
    res.json({ success: true, message: 'Skills updated', data: { user } });
  } catch (err) {
    next(err);
  }
}

module.exports = { getRecommendations, updateUserSkills };
