import os
from fastapi import FastAPI, HTTPException, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from hindsight import HindsightMemorySystem
from agent import IncidentAgent

app = FastAPI(
    title="Hindsight Incident Response Agent API",
    description="Backend API powering the Agentic AI incident mitigation and vector memory dashboard."
)

# Enable CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production limit this, but perfect for localhost development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Instantiate memory database and agent coordinator
memory_db = HindsightMemorySystem()
agent = IncidentAgent(memory_db=memory_db)

# Pydantic schemas for request payloads
class TriggerRequest(BaseModel):
    incident_type: str

class CommitRequest(BaseModel):
    post_mortem: str
    rating: int = 5
    feedback: str = ""

class MemoryAddRequest(BaseModel):
    category: str  # experience, runbook, fact
    title: str
    content: str
    metadata: Optional[Dict[str, Any]] = None

@app.get("/api/status")
def get_status():
    """Returns the live agent console state, active incidents, metrics, and logs."""
    return {
        "state": agent.current_state,
        "metrics": agent.system_metrics,
        "timeline": agent.timeline,
        "active_incident": agent.active_incident
    }

@app.post("/api/trigger")
def trigger_incident(req: TriggerRequest):
    """Triggers an infrastructure outage event."""
    try:
        incident = agent.trigger_incident(req.incident_type)
        return {"status": "triggered", "incident": incident}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/plan")
def formulate_plan(authorization: Optional[str] = Header(None)):
    """Triggers Hindsight vector recall and formulates the resolution plan."""
    # Use OpenAI API key from headers if passed, otherwise fallback to dotenv
    openai_key = None
    if authorization and authorization.startswith("Bearer "):
        openai_key = authorization.split(" ")[1]
    
    if not openai_key:
        openai_key = os.getenv("OPENAI_API_KEY")

    try:
        plan = agent.formulate_resolution_plan(open_ai_key=openai_key)
        return {"status": "plan_formulated", "plan": plan}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/mitigate")
def execute_mitigation():
    """Executes the formulated plan (restores metrics and creates report draft)."""
    try:
        result = agent.execute_mitigation()
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/commit")
def commit_to_hindsight(req: CommitRequest):
    """Saves the final post-mortem back to Hindsight vector DB (Retain + Reflect)."""
    try:
        result = agent.commit_to_hindsight(
            final_post_mortem=req.post_mortem,
            rating=req.rating,
            feedback=req.feedback
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/memory")
def search_memory(query: Optional[str] = Query(None), category: Optional[str] = Query(None)):
    """Queries or lists entries inside Hindsight memory bank."""
    if query:
        # Perform semantic vector similarity search
        results = memory_db.recall(query=query, category=category, limit=10)
        return {"results": results, "mode": "semantic_search"}
    else:
        # List all memory assets from Hindsight
        output = memory_db.get_all_memories(category)
        return {"results": output, "mode": "list"}

@app.post("/api/memory/add")
def add_memory(req: MemoryAddRequest):
    """Manually adds a new knowledge asset (Fact or Runbook) to Hindsight's vector index."""
    try:
        new_item = memory_db.retain(
            title=req.title,
            content=req.content,
            category=req.category,
            metadata=req.metadata
        )
        return {"status": "saved", "item": new_item}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/reset")
def reset_agent():
    """Resets the agent state back to a healthy baseline."""
    agent.active_incident = None
    agent.current_state = "healthy"
    agent.timeline = []
    agent.system_metrics = agent._get_healthy_metrics()
    return {"status": "reset_successful"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
