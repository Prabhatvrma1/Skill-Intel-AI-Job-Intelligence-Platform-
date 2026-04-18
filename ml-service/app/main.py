from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import nlp, salary, forecast, training

app = FastAPI(
    title="SkillIntel ML Service",
    description="NLP skill extraction and ML prediction microservice",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(nlp.router, tags=["NLP"])
app.include_router(salary.router, tags=["Salary"])
app.include_router(forecast.router, tags=["Forecast"])
app.include_router(training.router, tags=["Training"])


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "skillintel-ml", "version": "1.0.0"}
