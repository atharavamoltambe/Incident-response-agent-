<div align="center">

# 🚨 Incident Response Agent
### *Self-Learning Agentic AI for Automated Error Triage & Resolution*

**An autonomous incident-response system that detects critical application errors, triggers instant alerts, and remembers past fixes to resolve recurring failures automatically.**

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![AI Agents](https://img.shields.io/badge/Agentic_AI-2563EB?style=for-the-badge&logoColor=white)

</div>

---

## 🌌 Project Overview

Engineering teams often lose hours investigating the same production errors repeatedly because past incident fixes stay buried in chat threads or scattered logs. **Incident Response Agent** solves this by pairing real-time error alerting with a persistent **Hindsight Memory Engine**.

When a major error occurs for the first time, the system triggers an immediate alert, analyzes the error context, and records the verified resolution method. The next time the same—or a structurally similar—error takes place, the agent recalls the stored fix from memory and executes or recommends the exact resolution automatically, drastically reducing Mean Time to Resolution (MTTR).

> **Note:** Currently configured for local development and testing.

---

## ✨ Key Capabilities

| Module | Functionality |
| :--- | :--- |
| **🚨 Automated Alert Triggering** | Monitors incoming error logs and anomalies, immediately raising structured alerts when major failures occur. |
| **🧠 Hindsight Memory Engine (`hindsight.py`)** | Stores historical error signatures, root causes, and resolution steps in a persistent knowledge base (`hindsight_db.json`) so the agent learns from every resolved incident. |
| **🤖 Autonomous Self-Healing (`agent.py`)** | Cross-references new incidents against past resolutions to automatically resolve recurring errors without manual intervention. |
| **⚡ FastAPI Orchestration Layer (`main.py`)** | Exposes clean REST endpoints connecting log ingestion, agent reasoning, memory retrieval, and alert management. |
| **🖥️ Mission Control Dashboard (`frontend/`)** | Interactive **React + Vite** web interface for viewing active alerts, inspecting agent reasoning, and tracking resolved incidents. |

---

## 🔍 System Architecture

```text
Incoming System Error / Log
            │
            ▼
   FastAPI Server (main.py)
            │
            ├──▶ 🚨 Trigger Major Error Alert
            │
            ▼
  Agent Orchestrator (agent.py)
            │
            ▼
  Hindsight Memory Engine (hindsight.py / hindsight_db.json)
            │
     ┌──────┴──────┐
     ▼             ▼
[Known Error]  [New Error]
     │             │
     ▼             ▼
 Auto-Resolve   Diagnose & Guide
 Using Stored   Triage ──▶ Save Fix
  Resolution     to Hindsight Memory
```

---

## 📁 Repository Structure

```text
├── backend/
│   ├── database/
│   │   └── hindsight_db.json   # Persistent incident & resolution memory store
│   ├── agent.py                # Core autonomous incident-response agent logic
│   ├── hindsight.py            # Hindsight memory indexing, retrieval & learning engine
│   ├── main.py                 # FastAPI application entry point & REST endpoints
│   ├── requirements.txt        # Python backend dependencies
│   └── .env                    # Local environment variables (API keys / config)
├── frontend/
│   ├── index.html              # Vite entry HTML
│   ├── eslint.config.js        # Frontend linting configuration
│   └── src/                    # React UI components & dashboard views
└── README.md
```

---

## 🚀 Local Setup & Quickstart

### 1. Clone the Repository
```bash
git clone [https://github.com/atharavamoltambe/Incident-response-agent-.git](https://github.com/atharavamoltambe/Incident-response-agent-.git)
cd Incident-response-agent-
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate   # Windows (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
```

### 3. Configure Environment Variables
Ensure your `backend/.env` file contains the required LLM/API keys before starting the server. *(Make sure `.env` remains listed in `.gitignore` so secrets are never pushed to GitHub.)*

### 4. Start the FastAPI Backend
```bash
uvicorn main:app --reload
```
Interactive API documentation will be available at: **`http://127.0.0.1:8000/docs`**

### 5. Start the React Frontend
Open a second terminal window:
```bash
cd frontend
npm install
npm run dev
```

---
