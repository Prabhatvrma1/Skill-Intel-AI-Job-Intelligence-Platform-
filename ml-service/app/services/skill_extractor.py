import spacy
import re
from typing import List

# Load once at module level (not per-request)
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    nlp = None
    print("WARNING: spaCy model not found. Run: python -m spacy download en_core_web_sm")

# Curated tech skill vocabulary for matching
TECH_SKILLS = {
    # Languages
    "python", "javascript", "typescript", "java", "go", "golang", "rust", "c++", "c#", "ruby",
    "php", "swift", "kotlin", "scala", "r", "matlab", "perl", "dart",
    # Frontend
    "react", "vue", "angular", "svelte", "next.js", "nuxt", "gatsby", "webpack", "vite",
    "html", "css", "sass", "tailwind", "bootstrap", "jquery",
    # Backend
    "node.js", "express", "fastapi", "flask", "django", "spring", "spring boot", "rails",
    "asp.net", "laravel", "gin", "fiber",
    # Cloud & DevOps
    "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "terraform", "ansible",
    "jenkins", "github actions", "gitlab ci", "circleci", "nginx", "apache",
    # Databases
    "postgresql", "mysql", "mongodb", "redis", "elasticsearch", "cassandra", "dynamodb",
    "sqlite", "oracle", "neo4j", "influxdb",
    # Data & ML
    "machine learning", "deep learning", "nlp", "computer vision", "pandas", "numpy",
    "scikit-learn", "tensorflow", "pytorch", "keras", "spark", "hadoop", "tableau",
    "power bi", "airflow", "dbt", "mlflow",
    # Messaging
    "kafka", "rabbitmq", "sqs", "pubsub", "nats",
    # Other
    "graphql", "rest", "grpc", "microservices", "ci/cd", "agile", "scrum",
    "linux", "bash", "git", "github", "gitlab",
}

SKILL_ALIASES = {
    "js": "javascript",
    "ts": "typescript",
    "py": "python",
    "k8s": "kubernetes",
    "k8": "kubernetes",
    "tf": "terraform",
    "ml": "machine learning",
    "dl": "deep learning",
    "ai": "artificial intelligence",
    "cv": "computer vision",
    "node": "node.js",
    "vue.js": "vue",
    "react.js": "react",
    "angular.js": "angular",
}


def normalize_skill(skill: str) -> str:
    """Normalize skill name — lowercase, resolve aliases."""
    lower = skill.lower().strip()
    return SKILL_ALIASES.get(lower, lower)


def extract_skills_from_text(text: str) -> List[str]:
    """Extract technical skills from free-form text using spaCy + keyword matching."""
    if not text:
        return []

    text_lower = text.lower()
    found = set()

    # 1. Direct keyword match (handles multi-word skills like "machine learning")
    for skill in TECH_SKILLS:
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, text_lower):
            found.add(normalize_skill(skill))

    # 2. Alias resolution
    for alias, canonical in SKILL_ALIASES.items():
        pattern = r'\b' + re.escape(alias) + r'\b'
        if re.search(pattern, text_lower):
            found.add(canonical)

    # 3. spaCy NER for additional entity extraction
    if nlp:
        doc = nlp(text[:50000])  # Limit to 50k chars
        for ent in doc.ents:
            normalized = normalize_skill(ent.text)
            if normalized in TECH_SKILLS:
                found.add(normalized)

    return sorted(list(found))
