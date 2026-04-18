"""
Phase 3 — ML Training Engine
=============================
Trains two models from the scraped job database:
  1. GradientBoosting Salary Predictor  → predicts salary range given role + skills
  2. ARIMA-style Linear Trend Forecaster → forecasts skill demand for next N months

Run: python -m app.services.train_models
"""
import os
import json
import pickle
import logging
import numpy as np
import pandas as pd
from pathlib import Path
from datetime import datetime
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import MultiLabelBinarizer, OrdinalEncoder
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import Ridge
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score

logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).parent.parent / "models"
MODEL_DIR.mkdir(exist_ok=True)

# ── Canonical skill list (must stay in sync with skill_extractor.py) ────────────
CANONICAL_SKILLS = sorted([
    "python", "javascript", "typescript", "java", "go", "rust", "c++", "c#", "ruby",
    "php", "swift", "kotlin", "scala", "r", "dart",
    "react", "vue", "angular", "svelte", "next.js", "webpack", "html", "css", "tailwind",
    "node.js", "express", "fastapi", "flask", "django", "spring boot", "rails",
    "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ansible",
    "jenkins", "github actions", "nginx",
    "postgresql", "mysql", "mongodb", "redis", "elasticsearch", "cassandra", "dynamodb",
    "machine learning", "deep learning", "nlp", "pandas", "numpy", "scikit-learn",
    "tensorflow", "pytorch", "spark", "tableau", "airflow", "mlflow",
    "kafka", "rabbitmq", "graphql", "rest", "grpc", "microservices", "ci/cd", "git",
])

ROLE_CATEGORIES = [
    "software engineer", "backend developer", "frontend developer", "full stack developer",
    "data scientist", "ml engineer", "ai engineer", "cloud engineer", "devops engineer",
    "android developer", "ios developer", "product manager",
]


def _classify_role(title: str) -> str:
    """Map raw job title → one of ROLE_CATEGORIES."""
    title_lower = title.lower()
    for cat in ROLE_CATEGORIES:
        if any(kw in title_lower for kw in cat.split()):
            return cat
    return "software engineer"


def _skills_to_vector(skill_list: list) -> np.ndarray:
    """Convert a list of skills → binary presence vector."""
    vec = np.zeros(len(CANONICAL_SKILLS), dtype=np.float32)
    skill_set = set(s.lower() for s in skill_list)
    for i, skill in enumerate(CANONICAL_SKILLS):
        if skill in skill_set:
            vec[i] = 1.0
    return vec


# ─────────────────────────────────────────────────────────────────────────────────
# 1. Salary Prediction Model
# ─────────────────────────────────────────────────────────────────────────────────

def build_salary_training_data(jobs: list) -> pd.DataFrame:
    """Convert raw job dicts → training DataFrame for salary prediction."""
    rows = []
    for job in jobs:
        if not job.get("salaryMin") or not job.get("salaryMax"):
            continue
        sal_min = job["salaryMin"]
        sal_max = job["salaryMax"]
        # Sanity bounds (LPA) — anything outside is likely data error
        if not (2 <= sal_min <= 100 and 2 <= sal_max <= 150):
            continue

        skill_list = job.get("skills", [])
        if isinstance(skill_list, str):
            try:
                skill_list = json.loads(skill_list)
            except Exception:
                skill_list = []

        skill_vec = _skills_to_vector(skill_list)
        skill_count = float(len([s for s in skill_list if s.lower() in CANONICAL_SKILLS]))
        role_cat = _classify_role(job.get("title", ""))
        role_idx = float(ROLE_CATEGORIES.index(role_cat))

        features = np.concatenate([[role_idx, skill_count], skill_vec])
        rows.append({
            "features": features,
            "sal_min": sal_min,
            "sal_max": sal_max,
            "avg_sal": (sal_min + sal_max) / 2,
        })

    return pd.DataFrame(rows)


def train_salary_model(jobs: list) -> dict:
    """Train GradientBoosting salary predictor and persist to disk."""
    df = build_salary_training_data(jobs)
    if len(df) < 10:
        logger.warning(f"Not enough salary data ({len(df)} rows). Skipping salary model training.")
        return {"status": "skipped", "reason": "insufficient_data", "rows": len(df)}

    X = np.stack(df["features"].values)
    y_min = df["sal_min"].values
    y_max = df["sal_max"].values

    X_tr, X_te, ym_tr, ym_te, yM_tr, yM_te = train_test_split(
        X, y_min, y_max, test_size=0.2, random_state=42
    )

    model_min = GradientBoostingRegressor(n_estimators=200, max_depth=4, learning_rate=0.05, random_state=42)
    model_max = GradientBoostingRegressor(n_estimators=200, max_depth=4, learning_rate=0.05, random_state=42)

    model_min.fit(X_tr, ym_tr)
    model_max.fit(X_tr, yM_tr)

    metrics = {
        "min_mae": round(mean_absolute_error(ym_te, model_min.predict(X_te)), 2),
        "max_mae": round(mean_absolute_error(yM_te, model_max.predict(X_te)), 2),
        "min_r2": round(r2_score(ym_te, model_min.predict(X_te)), 3),
        "max_r2": round(r2_score(yM_te, model_max.predict(X_te)), 3),
        "training_rows": len(X_tr),
        "trained_at": datetime.utcnow().isoformat(),
    }

    bundle = {
        "model_min": model_min,
        "model_max": model_max,
        "canonical_skills": CANONICAL_SKILLS,
        "role_categories": ROLE_CATEGORIES,
        "metrics": metrics,
    }

    with open(MODEL_DIR / "salary_model.pkl", "wb") as f:
        pickle.dump(bundle, f)

    logger.info(f"✅ Salary model trained — MAE: {metrics['min_mae']}/{metrics['max_mae']} LPA | R²: {metrics['min_r2']}/{metrics['max_r2']}")
    return {"status": "trained", **metrics}


# ─────────────────────────────────────────────────────────────────────────────────
# 2. Demand Trend Forecaster (Linear Extrapolation via Ridge)
# ─────────────────────────────────────────────────────────────────────────────────

def train_forecast_model(skill_history: list) -> dict:
    """
    Trains a Ridge regression trend model per skill.
    skill_history: list of {skillName, demandCount, recordedAt}
    """
    # Group by skill
    from collections import defaultdict
    skill_series: dict = defaultdict(list)

    for row in skill_history:
        skill_series[row["skillName"].lower()].append({
            "t": row["recordedAt"],
            "d": row["demandCount"],
        })

    models = {}
    for skill, series in skill_series.items():
        if len(series) < 2:
            continue
        series.sort(key=lambda x: x["t"])
        X = np.arange(len(series)).reshape(-1, 1)
        y = np.array([s["d"] for s in series], dtype=float)
        m = Ridge(alpha=1.0)
        m.fit(X, y)
        models[skill] = {
            "coef": float(m.coef_[0]),
            "intercept": float(m.intercept_),
            "n_points": len(series),
            "last_demand": int(y[-1]),
        }

    with open(MODEL_DIR / "forecast_model.pkl", "wb") as f:
        pickle.dump({"skill_models": models, "trained_at": datetime.utcnow().isoformat()}, f)

    logger.info(f"✅ Forecast model trained — {len(models)} skills modeled")
    return {"status": "trained", "skills_modeled": len(models), "trained_at": datetime.utcnow().isoformat()}
