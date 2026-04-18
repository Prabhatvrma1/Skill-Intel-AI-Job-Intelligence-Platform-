"""
Phase 3 — ML Training Trigger Router
======================================
Exposes POST /train  to kick off model training from the Node.js backend.
Node.js sends job data + skill history → FastAPI trains models and saves pkl bundles.
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional
import logging

from app.services.train_models import train_salary_model, train_forecast_model
from app.services.ml_inference import reload_models

router = APIRouter()
logger = logging.getLogger(__name__)

_training_status = {"status": "idle", "last_run": None, "result": None}


class TrainingPayload(BaseModel):
    jobs: list = []
    skill_history: list = []
    force: bool = False


def _run_training(payload: TrainingPayload):
    global _training_status
    _training_status["status"] = "running"
    try:
        salary_result = train_salary_model(payload.jobs)
        forecast_result = train_forecast_model(payload.skill_history)
        
        # Hot-reload so inference picks up the new models immediately
        reload_models()

        _training_status = {
            "status": "completed",
            "last_run": __import__('datetime').datetime.utcnow().isoformat(),
            "result": {
                "salary": salary_result,
                "forecast": forecast_result,
            },
        }
        logger.info("✅ Phase 3 ML training complete")
    except Exception as e:
        _training_status = {"status": "failed", "error": str(e)}
        logger.error(f"Training failed: {e}")


@router.post("/train")
async def trigger_training(payload: TrainingPayload, background_tasks: BackgroundTasks):
    """
    Trigger async model training. Node.js POSTs all jobs + skill history here.
    Returns immediately; training runs in background.
    """
    if _training_status["status"] == "running" and not payload.force:
        return {"message": "Training already in progress", "status": _training_status}
    
    background_tasks.add_task(_run_training, payload)
    return {"message": "Training started in background", "status": "running"}


@router.get("/train/status")
def training_status():
    """Poll training progress."""
    return _training_status


@router.post("/train/reload")
def reload_endpoint():
    """Hot-reload model bundles without container restart."""
    result = reload_models()
    return {"message": "Models reloaded", **result}
