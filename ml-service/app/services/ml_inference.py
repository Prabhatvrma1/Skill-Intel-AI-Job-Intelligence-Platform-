"""
Phase 3 — Trained Model Inference Service
==========================================
Loads .pkl model bundles from disk and serves predictions.
Falls back to heuristics if models are not yet trained.
"""
import pickle
import logging
import numpy as np
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional

from app.services.train_models import (
    CANONICAL_SKILLS, ROLE_CATEGORIES, _classify_role, _skills_to_vector
)

logger = logging.getLogger(__name__)
MODEL_DIR = Path(__file__).parent.parent / "models"

# ── Load models eagerly at startup ───────────────────────────────────────────────
_salary_bundle = None
_forecast_bundle = None


def _load_salary_model():
    global _salary_bundle
    path = MODEL_DIR / "salary_model.pkl"
    if path.exists():
        with open(path, "rb") as f:
            _salary_bundle = pickle.load(f)
        logger.info("✅ Salary model loaded from disk")
    else:
        logger.warning("⚠️  Salary model not trained yet — using heuristics")


def _load_forecast_model():
    global _forecast_bundle
    path = MODEL_DIR / "forecast_model.pkl"
    if path.exists():
        with open(path, "rb") as f:
            _forecast_bundle = pickle.load(f)
        logger.info("✅ Forecast model loaded from disk")
    else:
        logger.warning("⚠️  Forecast model not trained yet — using heuristics")


_load_salary_model()
_load_forecast_model()


# ─────────────────────────────────────────────────────────────────────────────────
# Salary Prediction
# ─────────────────────────────────────────────────────────────────────────────────

# Heuristic fallback values
_SALARY_HEURISTICS = {
    "backend developer": (8, 25), "frontend developer": (7, 22),
    "full stack developer": (10, 30), "data scientist": (12, 35),
    "ml engineer": (15, 40), "cloud engineer": (12, 38),
    "devops engineer": (12, 35), "ai engineer": (18, 50),
    "android developer": (8, 25), "ios developer": (8, 25),
    "product manager": (15, 40), "software engineer": (8, 28),
}

_SKILL_PREMIUMS = {
    "aws": 3, "kubernetes": 3, "terraform": 2, "kafka": 2,
    "machine learning": 5, "deep learning": 5, "pytorch": 4,
    "go": 3, "rust": 4, "spark": 3,
}


def predict_salary(role: str, skills: list[str]) -> dict:
    """Predict salary using the trained model, or heuristic fallback."""
    role_cat = _classify_role(role)

    if _salary_bundle:
        role_idx = float(ROLE_CATEGORIES.index(role_cat) if role_cat in ROLE_CATEGORIES else 0)
        skill_count = float(len([s for s in skills if s.lower() in CANONICAL_SKILLS]))
        skill_vec = _skills_to_vector(skills)
        features = np.concatenate([[role_idx, skill_count], skill_vec]).reshape(1, -1)

        sal_min = float(np.clip(_salary_bundle["model_min"].predict(features)[0], 2, 100))
        sal_max = float(np.clip(_salary_bundle["model_max"].predict(features)[0], sal_min, 150))
        confidence = 0.85
        source = "trained_model"
        metrics = _salary_bundle.get("metrics", {})
    else:
        base_min, base_max = _SALARY_HEURISTICS.get(role_cat, (8, 25))
        premium = sum(_SKILL_PREMIUMS.get(s.lower(), 0) for s in skills)
        sal_min = float(base_min + premium // 2)
        sal_max = float(base_max + premium)
        confidence = 0.6
        source = "heuristic_fallback"
        metrics = {}

    return {
        "role": role,
        "role_category": role_cat,
        "skills_considered": skills,
        "predicted_min_lpa": round(sal_min, 1),
        "predicted_max_lpa": round(sal_max, 1),
        "currency": "INR (LPA)",
        "confidence": confidence,
        "source": source,
        "model_metrics": metrics,
    }


# ─────────────────────────────────────────────────────────────────────────────────
# Demand Forecast
# ─────────────────────────────────────────────────────────────────────────────────

_HEURISTIC_TRENDS = {
    "python": 8.5, "javascript": 2.1, "typescript": 15.3,
    "aws": 12.2, "docker": 9.8, "kubernetes": 18.5, "react": 3.2,
    "machine learning": 22.1, "terraform": 14.7, "go": 11.3,
    "rust": 25.0, "kafka": 10.5, "java": -1.5, "php": -3.5,
}


def forecast_skill_demand(skill: str, months: int = 6) -> dict:
    """Forecast skill demand using trained ridgeline, or heuristic fallback."""
    skill_lower = skill.lower()
    today = datetime.utcnow()
    forecast_points = []
    source = "heuristic_fallback"

    if _forecast_bundle and skill_lower in _forecast_bundle["skill_models"]:
        m = _forecast_bundle["skill_models"][skill_lower]
        last_demand = m["last_demand"]
        coef = m["coef"]
        intercept = m["intercept"]
        n = m["n_points"]
        source = "trained_model"

        for i in range(1, months + 1):
            predicted = intercept + coef * (n + i - 1)
            predicted = max(0, round(predicted))
            monthly_growth = (coef / max(intercept, 1)) * 100
            forecast_points.append({
                "month": (today + timedelta(days=30 * i)).strftime("%Y-%m"),
                "predicted_demand": predicted,
                "growth_rate": round(monthly_growth, 2),
            })
        monthly_growth_pct = round((coef / max(intercept, 1)) * 100, 2)
        trend = "rising" if monthly_growth_pct > 1 else ("declining" if monthly_growth_pct < -1 else "stable")
    else:
        monthly_growth_pct = _HEURISTIC_TRENDS.get(skill_lower, 3.5)
        trend = "rising" if monthly_growth_pct > 1 else ("declining" if monthly_growth_pct < -1 else "stable")
        base = 10000
        for i in range(1, months + 1):
            base = base * (1 + monthly_growth_pct / 100)
            forecast_points.append({
                "month": (today + timedelta(days=30 * i)).strftime("%Y-%m"),
                "predicted_demand": round(base),
                "growth_rate": monthly_growth_pct,
            })

    summary = (
        f"{skill.title()} is {trend} at {abs(monthly_growth_pct):.1f}%/month. "
        + ("High priority to learn." if trend == "rising" else
           "Consider modern alternatives." if trend == "declining" else "Steady demand.")
    )

    return {
        "skill": skill,
        "trend": trend,
        "monthly_growth_pct": monthly_growth_pct,
        "forecast_months": months,
        "forecast": forecast_points,
        "summary": summary,
        "source": source,
    }


def reload_models():
    """Hot-reload models after re-training without container restart."""
    _load_salary_model()
    _load_forecast_model()
    return {"salary_loaded": _salary_bundle is not None, "forecast_loaded": _forecast_bundle is not None}
