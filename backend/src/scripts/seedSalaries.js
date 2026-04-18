const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const ROLES = [
  { title: "Backend Developer", baseSalary: 8, maxSalary: 25, skills: ["node.js", "python", "aws", "docker"] },
  { title: "Frontend Developer", baseSalary: 6, maxSalary: 20, skills: ["react", "javascript", "css", "html"] },
  { title: "Full Stack Developer", baseSalary: 10, maxSalary: 30, skills: ["react", "node.js", "python", "aws", "mongodb"] },
  { title: "Data Scientist", baseSalary: 12, maxSalary: 35, skills: ["python", "machine learning", "sql", "pandas", "pytorch"] },
  { title: "ML Engineer", baseSalary: 15, maxSalary: 45, skills: ["python", "machine learning", "deep learning", "aws", "kubernetes"] },
  { title: "DevOps Engineer", baseSalary: 12, maxSalary: 35, skills: ["aws", "docker", "kubernetes", "terraform", "linux"] },
  { title: "Software Engineer", baseSalary: 8, maxSalary: 28, skills: ["java", "spring boot", "sql", "aws"] },
  { title: "Cloud Architect", baseSalary: 18, maxSalary: 50, skills: ["aws", "azure", "kubernetes", "system design"] },
  { title: "Android Developer", baseSalary: 8, maxSalary: 25, skills: ["kotlin", "android", "java"] },
];

const LOCATIONS = ["Bangalore", "Hyderabad", "Pune", "Mumbai", "Remote", "Gurgaon"];

function getRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function seedJobs() {
  console.log("🌱 Injecting high-quality synthetic salary data for ML Model Training...");
  
  const jobsToCreate = [];
  
  for (let i = 0; i < 400; i++) {
    const role = ROLES[Math.floor(Math.random() * ROLES.length)];
    const numSkills = getRandomInt(1, role.skills.length);
    const assignedSkills = [...role.skills].sort(() => 0.5 - Math.random()).slice(0, numSkills);
    
    // Calculate salary with some variance and premium for number of skills
    const skillMultiplier = 1 + (assignedSkills.length * 0.1);
    const generatedMin = Math.round((role.baseSalary + getRandomInt(-2, 3)) * skillMultiplier);
    const generatedMax = Math.round((role.maxSalary + getRandomInt(-3, 5)) * skillMultiplier);

    jobsToCreate.push({
      title: `${role.title} (${getRandomInt(1, 4)} Yrs Exp)`,
      company: `TechCorp ${getRandomInt(1, 100)}`,
      location: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
      salaryMin: Math.max(generatedMin, 3), 
      salaryMax: Math.max(generatedMax, generatedMin + 2),
      skills: assignedSkills,
      source: "synthetic_seed",
      sourceUrl: "https://example.com/job",
    });
  }

  await prisma.job.createMany({ data: jobsToCreate });
  console.log(`✅ Successfully inserted ${jobsToCreate.length} training jobs with verified salary boundaries.`);
  process.exit(0);
}

seedJobs().catch((e) => {
  console.error(e);
  process.exit(1);
});
