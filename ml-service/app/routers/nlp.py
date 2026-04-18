from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from app.services.skill_extractor import extract_skills_from_text
import io
import PyPDF2
import docx
import logging

router = APIRouter()
logger = logging.getLogger(__name__)


class TextInput(BaseModel):
    text: str


OPTIMIZATION_TIPS = [
    {"title": "Quantify Impact", "description": "Replace vague statements with numbers. E.g., 'reduced API latency by 40%' instead of 'improved backend'."},
    {"title": "Keyword Alignment", "description": "Ensure specific framework names (React, Node.js, FastAPI) are explicitly stated — ATS systems scan for exact matches."},
    {"title": "Certifications", "description": "Consider adding recognized AWS, Google Cloud, or Azure certifications to stand out in cloud-focused roles."},
    {"title": "Action Verbs", "description": "Start each bullet with power verbs: Built, Architected, Optimized, Deployed, Automated, Reduced, Increased."},
]


@router.post("/extract-skills")
def extract_skills(body: TextInput):
    """Extract skills from a job description or any text."""
    skills = extract_skills_from_text(body.text)
    return {"skills": skills, "count": len(skills)}


@router.post("/extract-skills-from-resume")
async def extract_skills_from_resume(file: UploadFile = File(...)):
    """Extract skills from an uploaded PDF, DOCX, or TXT resume."""
    content = await file.read()
    text = ""

    try:
        if file.content_type == "application/pdf" or file.filename.endswith(".pdf"):
            reader = PyPDF2.PdfReader(io.BytesIO(content))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)

        elif file.filename.endswith(".docx"):
            doc = docx.Document(io.BytesIO(content))
            text = "\n".join(p.text for p in doc.paragraphs)

        else:
            # Plain text
            text = content.decode("utf-8", errors="ignore")

    except Exception as e:
        logger.error(f"Failed to parse resume: {e}")
        raise HTTPException(status_code=422, detail=f"Could not parse file: {str(e)}")

    skills = extract_skills_from_text(text)

    # Simple gap analysis: top 20 skills the person doesn't have
    TOP_MARKET_SKILLS = [
        "python", "javascript", "react", "node.js", "aws", "docker", "kubernetes",
        "typescript", "postgresql", "redis", "tensorflow", "machine learning",
        "graphql", "go", "terraform", "kafka", "elasticsearch", "spark",
        "scikit-learn", "fastapi",
    ]
    skill_set = set(s.lower() for s in skills)
    gap_analysis = [s for s in TOP_MARKET_SKILLS if s not in skill_set][:10]

    return {
        "skills": skills,
        "count": len(skills),
        "gap_analysis": gap_analysis,
        "optimization_tips": OPTIMIZATION_TIPS,
    }
