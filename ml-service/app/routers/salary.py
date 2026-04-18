"""Salary prediction router — Phase 3 (uses trained model via ml_inference)."""
from fastapi import APIRouter
from typing import Optional
from app.services.ml_inference import predict_salary

router = APIRouter()


@router.get("/predict-salary")
def predict_salary_endpoint(role: str = "software engineer", skills: Optional[str] = ""):
    """
    Predict salary range for a given role and skill set.
    Query params: role (str), skills (comma-separated str).
    """
    skill_list = [s.strip() for s in skills.split(",") if s.strip()] if skills else []
    return predict_salary(role, skill_list)
