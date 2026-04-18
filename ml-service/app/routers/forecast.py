"""Skill demand forecast router — Phase 3 (uses trained model via ml_inference)."""
from fastapi import APIRouter
from app.services.ml_inference import forecast_skill_demand

router = APIRouter()


@router.get("/skill-forecast/{skill_name}")
def get_skill_forecast(skill_name: str, months: int = 6):
    """
    Forecast skill demand for next N months.
    Uses trained Ridge model if available, otherwise heuristics.
    """
    return forecast_skill_demand(skill_name, months)
