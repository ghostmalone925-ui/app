from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'antigravity_ide')]

# LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class ProjectCreate(BaseModel):
    name: str
    description: str = ""

class Project(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class FileCreate(BaseModel):
    project_id: str
    name: str
    path: str
    content: str = ""
    language: str = "plaintext"
    is_folder: bool = False
    parent_path: str = ""

class FileModel(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    name: str
    path: str
    content: str = ""
    language: str = "plaintext"
    is_folder: bool = False
    parent_path: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class FileUpdate(BaseModel):
    content: Optional[str] = None
    name: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    model_provider: str = "openai"
    model_name: str = "gpt-5.2"
    session_id: str = "default"
    project_id: Optional[str] = None
    file_context: Optional[str] = None

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: str
    content: str
    model_provider: str = ""
    model_name: str = ""
    project_id: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AgentCreate(BaseModel):
    name: str
    task: str
    model_provider: str = "openai"
    model_name: str = "gpt-5.2"
    project_id: str = ""

class Agent(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    task: str
    model_provider: str = "openai"
    model_name: str = "gpt-5.2"
    project_id: str = ""
    status: str = "idle"
    progress: int = 0
    output: str = ""
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ArtifactCreate(BaseModel):
    agent_id: str
    title: str
    type: str = "plan"
    content: str = ""

class Artifact(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    title: str
    type: str = "plan"
    content: str = ""
    status: str = "pending"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

# ==================== PROJECT ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Antigravity IDE API"}

@api_router.post("/projects", response_model=Project)
async def create_project(data: ProjectCreate):
    project = Project(name=data.name, description=data.description)
    await db.projects.insert_one(project.dict())
    return project

@api_router.get("/projects", response_model=List[Project])
async def get_projects():
    projects = await db.projects.find({}, {"_id": 0}).to_list(100)
    return projects

@api_router.get("/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    project = await db.projects.find_one({"id": project_id}, {"_id": 0})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str):
    await db.projects.delete_one({"id": project_id})
    await db.files.delete_many({"project_id": project_id})
    return {"status": "deleted"}

# ==================== FILE ROUTES ====================

@api_router.post("/files", response_model=FileModel)
async def create_file(data: FileCreate):
    file_obj = FileModel(**data.dict())
    await db.files.insert_one(file_obj.dict())
    return file_obj

@api_router.get("/files/{project_id}", response_model=List[FileModel])
async def get_files(project_id: str):
    files = await db.files.find({"project_id": project_id}, {"_id": 0}).to_list(500)
    return files

@api_router.put("/files/{file_id}")
async def update_file(file_id: str, data: FileUpdate):
    update_data = {k: v for k, v in data.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.files.update_one({"id": file_id}, {"$set": update_data})
    updated = await db.files.find_one({"id": file_id}, {"_id": 0})
    if not updated:
        raise HTTPException(status_code=404, detail="File not found")
    return updated

@api_router.delete("/files/{file_id}")
async def delete_file(file_id: str):
    await db.files.delete_one({"id": file_id})
    return {"status": "deleted"}

# ==================== CHAT ROUTES ====================

MODEL_MAP = {
    "openai": "gpt-5.2",
    "anthropic": "claude-sonnet-4-5-20250929",
    "gemini": "gemini-3-flash-preview",
}

@api_router.post("/chat")
async def chat(data: ChatRequest):
    try:
        session_id = data.session_id or str(uuid.uuid4())
        
        system_msg = "You are an expert coding assistant in the Antigravity IDE. Help users write, debug, and improve code. Provide clear, concise answers with code examples when appropriate. Format code blocks with triple backticks and language identifiers."
        
        if data.file_context:
            system_msg += f"\n\nCurrent file context:\n```\n{data.file_context}\n```"

        chat_instance = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"antigravity-{session_id}",
            system_message=system_msg,
        )
        
        model_name = data.model_name or MODEL_MAP.get(data.model_provider, "gpt-5.2")
        chat_instance.with_model(data.model_provider, model_name)

        # Load recent history for context
        recent_msgs = await db.chat_messages.find(
            {"session_id": session_id},
            {"_id": 0}
        ).sort("created_at", -1).limit(10).to_list(10)
        recent_msgs.reverse()

        # Save user message
        user_msg = ChatMessage(
            session_id=session_id,
            role="user",
            content=data.message,
            model_provider=data.model_provider,
            model_name=model_name,
            project_id=data.project_id or "",
        )
        await db.chat_messages.insert_one(user_msg.dict())

        user_message = UserMessage(text=data.message)
        response = await chat_instance.send_message(user_message)

        # Save assistant message
        assistant_msg = ChatMessage(
            session_id=session_id,
            role="assistant",
            content=response,
            model_provider=data.model_provider,
            model_name=model_name,
            project_id=data.project_id or "",
        )
        await db.chat_messages.insert_one(assistant_msg.dict())

        return {
            "response": response,
            "session_id": session_id,
            "model_provider": data.model_provider,
            "model_name": model_name,
        }
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/chat/{session_id}", response_model=List[ChatMessage])
async def get_chat_history(session_id: str):
    messages = await db.chat_messages.find(
        {"session_id": session_id}, {"_id": 0}
    ).sort("created_at", 1).to_list(200)
    return messages

@api_router.delete("/chat/{session_id}")
async def clear_chat(session_id: str):
    await db.chat_messages.delete_many({"session_id": session_id})
    return {"status": "cleared"}

# ==================== AGENT ROUTES ====================

@api_router.post("/agents", response_model=Agent)
async def create_agent(data: AgentCreate):
    agent = Agent(**data.dict())
    await db.agents.insert_one(agent.dict())
    return agent

@api_router.get("/agents", response_model=List[Agent])
async def get_agents():
    agents = await db.agents.find({}, {"_id": 0}).to_list(50)
    return agents

@api_router.put("/agents/{agent_id}")
async def update_agent(agent_id: str, status: str = "running", progress: int = 0, output: str = ""):
    await db.agents.update_one(
        {"id": agent_id},
        {"$set": {"status": status, "progress": progress, "output": output}}
    )
    agent = await db.agents.find_one({"id": agent_id}, {"_id": 0})
    return agent

@api_router.post("/agents/{agent_id}/run")
async def run_agent(agent_id: str):
    agent = await db.agents.find_one({"id": agent_id}, {"_id": 0})
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    await db.agents.update_one({"id": agent_id}, {"$set": {"status": "running", "progress": 10}})
    
    try:
        chat_instance = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"agent-{agent_id}",
            system_message="You are an autonomous coding agent. Complete the given task with a clear implementation plan and code.",
        )
        
        provider = agent.get("model_provider", "openai")
        model = agent.get("model_name", MODEL_MAP.get(provider, "gpt-5.2"))
        chat_instance.with_model(provider, model)
        
        user_message = UserMessage(text=f"Task: {agent['task']}\n\nProvide a detailed implementation plan and code solution.")
        response = await chat_instance.send_message(user_message)
        
        await db.agents.update_one(
            {"id": agent_id},
            {"$set": {"status": "completed", "progress": 100, "output": response}}
        )
        
        artifact = Artifact(
            agent_id=agent_id,
            title=f"Output: {agent['name']}",
            type="plan",
            content=response,
            status="completed",
        )
        await db.artifacts.insert_one(artifact.dict())
        
        return {"status": "completed", "output": response}
    except Exception as e:
        await db.agents.update_one(
            {"id": agent_id},
            {"$set": {"status": "error", "output": str(e)}}
        )
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/agents/{agent_id}")
async def delete_agent(agent_id: str):
    await db.agents.delete_one({"id": agent_id})
    await db.artifacts.delete_many({"agent_id": agent_id})
    return {"status": "deleted"}

# ==================== ARTIFACT ROUTES ====================

@api_router.post("/artifacts", response_model=Artifact)
async def create_artifact(data: ArtifactCreate):
    artifact = Artifact(**data.dict())
    await db.artifacts.insert_one(artifact.dict())
    return artifact

@api_router.get("/artifacts", response_model=List[Artifact])
async def get_artifacts(agent_id: Optional[str] = None):
    query = {}
    if agent_id:
        query["agent_id"] = agent_id
    artifacts = await db.artifacts.find(query, {"_id": 0}).to_list(100)
    return artifacts

@api_router.delete("/artifacts/{artifact_id}")
async def delete_artifact(artifact_id: str):
    await db.artifacts.delete_one({"id": artifact_id})
    return {"status": "deleted"}

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_data():
    existing = await db.projects.find_one({"name": "Demo Project"})
    if existing:
        return {"status": "already seeded"}
    
    project = Project(name="Demo Project", description="A sample project to get started")
    await db.projects.insert_one(project.dict())
    
    files = [
        FileModel(project_id=project.id, name="src", path="/src", is_folder=True, parent_path=""),
        FileModel(project_id=project.id, name="index.js", path="/src/index.js", language="javascript", parent_path="/src",
                  content='import React from "react";\nimport { render } from "react-dom";\nimport App from "./App";\n\nrender(<App />, document.getElementById("root"));\n'),
        FileModel(project_id=project.id, name="App.js", path="/src/App.js", language="javascript", parent_path="/src",
                  content='import React, { useState } from "react";\n\nfunction App() {\n  const [count, setCount] = useState(0);\n\n  return (\n    <div className="app">\n      <h1>Hello Antigravity!</h1>\n      <p>Count: {count}</p>\n      <button onClick={() => setCount(count + 1)}>\n        Increment\n      </button>\n    </div>\n  );\n}\n\nexport default App;\n'),
        FileModel(project_id=project.id, name="styles", path="/styles", is_folder=True, parent_path=""),
        FileModel(project_id=project.id, name="main.css", path="/styles/main.css", language="css", parent_path="/styles",
                  content='body {\n  margin: 0;\n  padding: 0;\n  font-family: -apple-system, sans-serif;\n  background: #1e1e2e;\n  color: #cdd6f4;\n}\n\n.app {\n  max-width: 800px;\n  margin: 0 auto;\n  padding: 2rem;\n}\n\nh1 {\n  color: #89b4fa;\n}\n\nbutton {\n  padding: 0.5rem 1rem;\n  background: #89b4fa;\n  border: none;\n  border-radius: 8px;\n  color: #1e1e2e;\n  cursor: pointer;\n}\n'),
        FileModel(project_id=project.id, name="README.md", path="/README.md", language="markdown", parent_path="",
                  content='# Demo Project\n\nWelcome to Antigravity IDE!\n\n## Getting Started\n\n1. Open a file from the explorer\n2. Edit code in the editor\n3. Use the AI agent for assistance\n4. Spawn agents in the Manager view\n\n## Features\n\n- Multi-model AI assistance\n- Syntax highlighting\n- File management\n- Agent orchestration\n'),
        FileModel(project_id=project.id, name="utils.py", path="/utils.py", language="python", parent_path="",
                  content='"""Utility functions for the project."""\n\ndef fibonacci(n: int) -> list[int]:\n    """Generate fibonacci sequence up to n numbers."""\n    if n <= 0:\n        return []\n    if n == 1:\n        return [0]\n    \n    seq = [0, 1]\n    for _ in range(2, n):\n        seq.append(seq[-1] + seq[-2])\n    return seq\n\n\ndef is_prime(n: int) -> bool:\n    """Check if a number is prime."""\n    if n < 2:\n        return False\n    for i in range(2, int(n**0.5) + 1):\n        if n % i == 0:\n            return False\n    return True\n\n\nif __name__ == "__main__":\n    print(fibonacci(10))\n    print(is_prime(17))\n'),
    ]
    
    for f in files:
        await db.files.insert_one(f.dict())
    
    return {"status": "seeded", "project_id": project.id}

# Include router and middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
