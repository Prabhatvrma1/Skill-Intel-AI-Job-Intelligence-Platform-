const prisma = require('../config/prisma');
const { getCache, setCache } = require('../config/redis');
const { runScraper } = require('../services/scraper');
const logger = require('../utils/logger');

// GET /api/jobs
async function getJobs(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const { location, skill, search } = req.query;

    const where = {};
    if (location) where.location = { contains: location, mode: 'insensitive' };
    if (search) where.title = { contains: search, mode: 'insensitive' };
    if (skill) where.skills = { has: skill };

    const cacheKey = `jobs:${page}:${limit}:${location || ''}:${skill || ''}:${search || ''}`;
    const cached = await getCache(cacheKey);
    if (cached) return res.json({ success: true, cached: true, ...cached });

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.job.count({ where }),
    ]);

    const payload = { data: { jobs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } };
    await setCache(cacheKey, payload, 120); // 2 min cache
    res.json({ success: true, ...payload });
  } catch (err) {
    next(err);
  }
}

// GET /api/jobs/trending
async function getTrendingJobs(req, res, next) {
  try {
    const cached = await getCache('jobs:trending');
    if (cached) return res.json({ success: true, cached: true, data: cached });

    // Group by title and count occurrences
    const trending = await prisma.$queryRaw`
      SELECT title, COUNT(*) as count
      FROM jobs
      GROUP BY title
      ORDER BY count DESC
      LIMIT 10
    `;

    await setCache('jobs:trending', trending, 600); // 10 min cache
    res.json({ success: true, data: { trending } });
  } catch (err) {
    next(err);
  }
}

// POST /api/jobs/scrape  — triggers immediate scrape
async function triggerScrape(req, res, next) {
  try {
    logger.info('Manual scrape triggered by user:', req.user.userId);
    // Run async, don't block response
    runScraper().catch(err => logger.error('Manual scrape failed:', err));
    res.json({ success: true, message: 'Scrape job started in background' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getJobs, getTrendingJobs, triggerScrape };
