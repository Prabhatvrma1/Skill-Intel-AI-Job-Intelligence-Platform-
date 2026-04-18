const axios = require('axios');
const cheerio = require('cheerio');
const prisma = require('../config/prisma');
const mlClient = require('./mlClient');
const logger = require('../utils/logger');

const SCRAPER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

// ─── Main Runner ─────────────────────────────────────────────────────────────
async function runScraper() {
  logger.info('🔍 Scraper run started');
  let totalInserted = 0;

  try {
    const [naukriJobs, internshalaJobs] = await Promise.allSettled([
      scrapeNaukri(),
      scrapeInternshala(),
    ]);

    const jobs = [
      ...(naukriJobs.status === 'fulfilled' ? naukriJobs.value : []),
      ...(internshalaJobs.status === 'fulfilled' ? internshalaJobs.value : []),
    ];

    if (jobs.length === 0) {
      logger.warn('No jobs scraped, falling back to mock data seeder');
      const mockJobs = generateMockJobs(50);
      await insertJobs(mockJobs);
      totalInserted = mockJobs.length;
    } else {
      await insertJobs(jobs);
      totalInserted = jobs.length;
    }

    logger.info(`✅ Scraper done — ${totalInserted} jobs processed`);
    await updateSkillDemands();
  } catch (err) {
    logger.error('Scraper run failed:', err);
  }
}

// ─── Naukri Scraper ───────────────────────────────────────────────────────────
async function scrapeNaukri(keyword = 'software developer', location = 'India', pages = 2) {
  const jobs = [];
  for (let page = 1; page <= pages; page++) {
    try {
      const url = `https://www.naukri.com/${keyword.replace(/\s+/g, '-')}-jobs-in-${location.toLowerCase()}?pageNo=${page}`;
      const { data } = await axios.get(url, { headers: SCRAPER_HEADERS, timeout: 10000 });
      const $ = cheerio.load(data);

      $('article.jobTuple').each((_, el) => {
        const $el = $(el);
        const title = $el.find('.title').text().trim();
        const company = $el.find('.companyInfo .company-name').text().trim();
        const loc = $el.find('.locWdth').text().trim();
        const salaryText = $el.find('.salary').text().trim();
        const skills = $el.find('.techSkill span').map((_, s) => $(s).text().trim()).get();

        if (title) {
          jobs.push({
            title,
            company: company || 'Unknown',
            location: loc || location,
            skills: skills.slice(0, 10),
            source: 'naukri',
            sourceUrl: url,
            ...parseSalary(salaryText),
          });
        }
      });

      await sleep(1500); // Polite delay
    } catch (err) {
      logger.warn(`Naukri page ${page} failed:`, err.message);
    }
  }
  logger.info(`Naukri: scraped ${jobs.length} jobs`);
  return jobs;
}

// ─── Internshala Scraper ─────────────────────────────────────────────────────
async function scrapeInternshala(category = 'software-development', pages = 2) {
  const jobs = [];
  for (let page = 1; page <= pages; page++) {
    try {
      const url = `https://internshala.com/jobs/${category}/page-${page}`;
      const { data } = await axios.get(url, { headers: SCRAPER_HEADERS, timeout: 10000 });
      const $ = cheerio.load(data);

      $('.individual_internship').each((_, el) => {
        const $el = $(el);
        const title = $el.find('.job-internship-name').text().trim();
        const company = $el.find('.company-name').text().trim();
        const loc = $el.find('.locations span').text().trim();
        const skills = $el.find('.skill-chip').map((_, s) => $(s).text().trim()).get();

        if (title) {
          jobs.push({
            title,
            company: company || 'Unknown',
            location: loc || 'India',
            skills: skills.slice(0, 10),
            source: 'internshala',
            sourceUrl: url,
          });
        }
      });

      await sleep(1500);
    } catch (err) {
      logger.warn(`Internshala page ${page} failed:`, err.message);
    }
  }
  logger.info(`Internshala: scraped ${jobs.length} jobs`);
  return jobs;
}

// ─── Insert Jobs to DB ───────────────────────────────────────────────────────
async function insertJobs(jobs) {
  for (const job of jobs) {
    try {
      // If the job has no skills yet, call ML service to extract them from title
      let finalSkills = job.skills;
      if (!finalSkills || finalSkills.length === 0) {
        finalSkills = await mlClient.extractSkillsFromText(job.title + ' ' + (job.description || ''));
      }

      await prisma.job.create({
        data: {
          title: job.title,
          company: job.company,
          location: job.location,
          salaryMin: job.salaryMin || null,
          salaryMax: job.salaryMax || null,
          skills: finalSkills,
          description: job.description || null,
          source: job.source,
          sourceUrl: job.sourceUrl || null,
          postedAt: new Date(),
        },
      });
    } catch (err) {
      // Skip duplicates silently
      if (!err.message?.includes('Unique constraint')) {
        logger.debug('Job insert skipped:', err.message);
      }
    }
  }
}

// ─── Update Skill Demand Table ───────────────────────────────────────────────
async function updateSkillDemands() {
  logger.info('Updating skill demand counts...');
  const jobs = await prisma.job.findMany({ select: { skills: true } });
  const skillCount = {};

  jobs.forEach(job => {
    job.skills.forEach(skill => {
      const normalized = skill.toLowerCase().trim();
      skillCount[normalized] = (skillCount[normalized] || 0) + 1;
    });
  });

  for (const [skillName, count] of Object.entries(skillCount)) {
    try {
      const existing = await prisma.skill.findUnique({ where: { skillName } });
      const prevCount = existing?.demandCount || 0;
      const growthRate = prevCount > 0 ? ((count - prevCount) / prevCount) * 100 : 0;

      const skill = await prisma.skill.upsert({
        where: { skillName },
        update: { demandCount: count, growthRate: parseFloat(growthRate.toFixed(2)) },
        create: { skillName, demandCount: count, growthRate: 0 },
      });

      // Record history snapshot
      await prisma.skillHistory.create({
        data: { skillId: skill.id, demandCount: count },
      });
    } catch (err) {
      logger.debug(`Skill update skipped for ${skillName}:`, err.message);
    }
  }
  logger.info(`✅ Skill demand updated for ${Object.keys(skillCount).length} skills`);
}

// ─── Utilities ───────────────────────────────────────────────────────────────
function parseSalary(text) {
  if (!text) return {};
  const match = text.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*LPA/i);
  if (match) {
    return { salaryMin: Math.round(parseFloat(match[1])), salaryMax: Math.round(parseFloat(match[2])) };
  }
  return {};
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ─── Mock Data Generator (Fallback) ──────────────────────────────────────────
function generateMockJobs(count = 50) {
  const titles = ['Backend Developer', 'Frontend Developer', 'Full Stack Developer', 'Data Scientist', 'Cloud Engineer', 'DevOps Engineer', 'ML Engineer', 'Android Developer', 'iOS Developer', 'Product Manager'];
  const companies = ['TCS', 'Infosys', 'Wipro', 'Google', 'Microsoft', 'Amazon', 'Flipkart', 'Swiggy', 'Razorpay', 'Zepto'];
  const locations = ['Bangalore', 'Mumbai', 'Hyderabad', 'Pune', 'Chennai', 'Delhi', 'Noida', 'Remote'];
  const skillPool = ['Python', 'JavaScript', 'React', 'Node.js', 'Java', 'AWS', 'Docker', 'Kubernetes', 'SQL', 'MongoDB', 'TypeScript', 'Go', 'Rust', 'Terraform', 'GraphQL', 'Redis', 'Kafka', 'Spring Boot', 'FastAPI', 'Machine Learning'];

  return Array.from({ length: count }, (_, i) => {
    const skillCount = 3 + Math.floor(Math.random() * 5);
    const shuffled = [...skillPool].sort(() => Math.random() - 0.5);
    return {
      title: titles[i % titles.length],
      company: companies[i % companies.length],
      location: locations[i % locations.length],
      salaryMin: 5 + Math.floor(Math.random() * 10),
      salaryMax: 15 + Math.floor(Math.random() * 25),
      skills: shuffled.slice(0, skillCount),
      source: 'mock',
    };
  });
}

module.exports = { runScraper, generateMockJobs, updateSkillDemands };
