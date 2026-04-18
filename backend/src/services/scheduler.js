const cron = require('node-cron');
const { runScraper } = require('./scraper');
const logger = require('../utils/logger');

// Run scraper every 6 hours: 0 */6 * * *
// For development, also run once on startup after 5 seconds
cron.schedule('0 */6 * * *', async () => {
  logger.info('⏰ Scheduled scrape starting...');
  await runScraper();
});

// Initial seed on startup (only in non-production or if DB is empty)
if (process.env.NODE_ENV !== 'test') {
  setTimeout(async () => {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    try {
      const count = await prisma.job.count();
      if (count === 0) {
        logger.info('📦 Database empty — running initial scrape/seed...');
        await runScraper();
      } else {
        logger.info(`📊 Database already has ${count} jobs — skipping initial scrape`);
      }
    } catch (err) {
      logger.warn('Could not check DB for initial seed:', err.message);
    } finally {
      await prisma.$disconnect();
    }
  }, 5000);
}

logger.info('🗓️ Scraper scheduler registered (every 6 hours)');
