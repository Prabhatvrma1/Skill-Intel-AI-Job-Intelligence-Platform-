/**
 * Recommendation Engine
 * 
 * Algorithm:
 * 1. Normalize user's skills to lowercase set
 * 2. Filter top market skills to find gaps
 * 3. Score each gap skill by: demandCount × (1 + growthRate) × roleBoost
 * 4. Return top 10 ranked by score
 */
function generateRecommendations(userSkills, topSkills, targetRole = null) {
  const userSkillSet = new Set(userSkills.map(s => s.toLowerCase().trim()));

  // Skills the user doesn't have yet
  const gaps = topSkills.filter(s => !userSkillSet.has(s.skillName.toLowerCase()));

  // Role-specific boost keywords
  const roleBoostMap = {
    'cloud': ['aws', 'azure', 'gcp', 'kubernetes', 'terraform', 'docker'],
    'data': ['python', 'pandas', 'sql', 'machine learning', 'spark', 'tableau'],
    'frontend': ['react', 'vue', 'typescript', 'css', 'webpack', 'graphql'],
    'backend': ['node.js', 'java', 'spring', 'postgresql', 'redis', 'docker'],
    'devops': ['kubernetes', 'docker', 'terraform', 'jenkins', 'ansible', 'aws'],
    'fullstack': ['react', 'node.js', 'postgresql', 'docker', 'typescript'],
  };

  const roleKey = targetRole
    ? Object.keys(roleBoostMap).find(k => targetRole.toLowerCase().includes(k))
    : null;
  const boostSet = new Set(roleKey ? roleBoostMap[roleKey] : []);

  // Score each gap skill
  const scored = gaps.map(skill => {
    const roleBoost = boostSet.has(skill.skillName.toLowerCase()) ? 1.5 : 1.0;
    const score = Math.round(skill.demandCount * (1 + (skill.growthRate || 0) / 100) * roleBoost);

    return {
      skillName: skill.skillName,
      demandCount: skill.demandCount,
      growthRate: skill.growthRate,
      score,
      priority: score > 10000 ? 'HIGH' : score > 5000 ? 'MEDIUM' : 'LOW',
      reason: buildReason(skill, roleBoost > 1),
    };
  });

  // Sort by score descending, return top 10
  return scored.sort((a, b) => b.score - a.score).slice(0, 10);
}

function buildReason(skill, isRoleMatch) {
  const parts = [];
  if (skill.demandCount > 50000) parts.push(`Highly demanded across ${skill.demandCount.toLocaleString()} job listings`);
  else parts.push(`Required in ${skill.demandCount.toLocaleString()} job listings`);
  if (skill.growthRate > 10) parts.push(`Growing ${skill.growthRate.toFixed(1)}% over 30 days`);
  if (isRoleMatch) parts.push('Directly aligned with your target role');
  return parts.join('. ') + '.';
}

module.exports = { generateRecommendations };
