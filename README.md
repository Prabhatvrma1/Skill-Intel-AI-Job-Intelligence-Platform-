# 🧠 SkillIntel AI (Job Intelligence Platform)

SkillIntel is an end-to-end, full-stack microservices architecture designed to provide real-time labor market intelligence. By utilizing automated web scrapers, Natural Language Processing (spaCy), and Machine Learning (Scikit-learn), this platform actively ingests job data to generate predictive salary models, 6-month skill demand forecasts, and automated Resume-to-Job matching scores. 

Built for high-performance and scalability, the stack is fully containerized with Docker and features a stunning React (Vite) frontend, a robust Node.js/PostgreSQL backend, and an asynchronous Python/FastAPI inference engine.

## 🚀 Features
- **Machine Learning Salary Insights**: Trained Scikit-Learn models using live scraped job data to predict accurate salaries.
- **Skill Demand Forecasting**: Ridge regression models predicting 6-month skill demand in the market.
- **Resume NLP Matcher**: Upload a PDF and automatically extract skills (via spaCy) to calculate job match scores.
- **Dockerized Microservices**: Isolated Postgres, Redis, Node.js API, Python FastAPI, and React frontend.

## 🛠 Tech Stack
- Frontend: React (Vite)
- Backend: Node.js (Express), Prisma (PostgreSQL), Redis
- Machine Learning: Python, FastAPI, Scikit-Learn, spaCy
- Infrastructure: Docker Compose
