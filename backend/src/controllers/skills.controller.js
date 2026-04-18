const prisma = require('../config/prisma');
const { getCache, setCache } = require('../config/redis');

// GET /api/skills/trending
async function getTrendingSkills(req, res, next) {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const cacheKey = `skills:trending:${limit}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const skills = await prisma.skill.findMany({
      orderBy: { demandCount: 'desc' },
      take: limit,
    });

    await setCache(cacheKey, { skills }, 300); // 5 min cache
    res.json({ success: true, data: { skills } });
  } catch (err) {
    next(err);
  }
}

// GET /api/skills/:name/trend
async function getSkillTrend(req, res, next) {
  try {
    const { name } = req.params;
    const cacheKey = `skills:trend:${name}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const skill = await prisma.skill.findUnique({ where: { skillName: name.toLowerCase() } });
    if (!skill) {
      return res.status(404).json({ success: false, message: `Skill "${name}" not found` });
    }

    const history = await prisma.skillHistory.findMany({
      where: { skillId: skill.id },
      orderBy: { recordedAt: 'asc' },
      take: 90, // last 90 data points
    });

    const payload = { skill, history };
    await setCache(cacheKey, payload, 600);
    res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
}

// GET /api/skills/salary?role=Backend+Developer
async function getSalaryInsights(req, res, next) {
  try {
    const { role } = req.query;
    const cacheKey = `salary:insights:${role || 'all'}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const where = role ? { title: { contains: role, mode: 'insensitive' } } : {};
    const jobs = await prisma.job.findMany({
      where: { ...where, salaryMin: { not: null } },
      select: { title: true, location: true, salaryMin: true, salaryMax: true, skills: true },
      take: 500,
    });

    // Compute average by role bucket
    const roleMap = {};
    jobs.forEach(j => {
      const key = j.title.split(' ').slice(0, 3).join(' ');
      if (!roleMap[key]) roleMap[key] = { count: 0, totalMin: 0, totalMax: 0 };
      roleMap[key].count++;
      roleMap[key].totalMin += j.salaryMin || 0;
      roleMap[key].totalMax += j.salaryMax || 0;
    });

    const insights = Object.entries(roleMap).map(([role, d]) => ({
      role,
      avgSalaryMin: Math.round(d.totalMin / d.count),
      avgSalaryMax: Math.round(d.totalMax / d.count),
      jobCount: d.count,
    })).sort((a, b) => b.avgSalaryMax - a.avgSalaryMax).slice(0, 20);

    await setCache(cacheKey, { insights }, 600);
    res.json({ success: true, data: { insights } });
  } catch (err) {
    next(err);
  }
}

module.exports = { getTrendingSkills, getSkillTrend, getSalaryInsights };
