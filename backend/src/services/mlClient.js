const axios = require('axios');
const logger = require('../utils/logger');

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:5001';

// Known technical skills list for offline fallback NLP
const KNOWN_SKILLS = new Set([
  'python', 'javascript', 'typescript', 'java', 'go', 'rust', 'c++', 'c#', 'ruby', 'php',
  'react', 'vue', 'angular', 'svelte', 'next.js', 'nuxt',
  'node.js', 'express', 'fastapi', 'flask', 'django', 'spring boot', 'rails',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'ansible',
  'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'cassandra',
  'kafka', 'rabbitmq', 'graphql', 'rest api', 'grpc',
  'machine learning', 'deep learning', 'nlp', 'computer vision', 'scikit-learn', 'pytorch', 'tensorflow',
  'pandas', 'numpy', 'spark', 'hadoop',
  'git', 'github', 'gitlab', 'jenkins', 'github actions', 'ci/cd',
  'linux', 'bash', 'powershell',
  'html', 'css', 'tailwind', 'bootstrap', 'sass',
  'sql', 'nosql', 'data structures', 'algorithms',
]);

async function extractSkillsFromText(text) {
  try {
    const res = await axios.post(`${ML_URL}/extract-skills`, { text }, { timeout: 8000 });
    return res.data.skills || [];
  } catch {
    // Offline fallback: simple keyword match
    return fallbackExtract(text);
  }
}

async function extractSkillsFromResume(filePath) {
  try {
    const FormData = require('form-data');
    const fs = require('fs');
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    const res = await axios.post(`${ML_URL}/extract-skills-from-resume`, form, {
      headers: form.getHeaders(),
      timeout: 30000,
    });
    return res.data;
  } catch {
    return { skills: fallbackExtract(''), gap_analysis: [], optimization_tips: [] };
  }
}

async function predictSalary(role, skills = []) {
  try {
    const res = await axios.get(`${ML_URL}/predict-salary`, { params: { role, skills: skills.join(',') }, timeout: 5000 });
    return res.data;
  } catch {
    return { predicted_min: null, predicted_max: null, confidence: 0 };
  }
}

async function getSkillForecast(skillName) {
  try {
    const res = await axios.get(`${ML_URL}/skill-forecast/${encodeURIComponent(skillName)}`, { timeout: 5000 });
    return res.data;
  } catch {
    return { forecast: [], message: 'ML service unavailable' };
  }
}

function fallbackExtract(text) {
  const lower = text.toLowerCase();
  return [...KNOWN_SKILLS].filter(skill => lower.includes(skill));
}

module.exports = { extractSkillsFromText, extractSkillsFromResume, predictSalary, getSkillForecast };
