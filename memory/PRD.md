# Antigravity IDE Clone - PRD

## Overview
A mobile clone of Google's Antigravity IDE - an AI-powered integrated development environment built with React Native (Expo) and FastAPI.

## Core Features

### 1. Code Editor
- Monospace font code editing with line numbers
- File tab system (open, switch, close)
- File path and language display
- Save indicator for unsaved changes
- Multi-language support (JS, TS, Python, HTML, CSS, JSON, Markdown, etc.)

### 2. File Explorer
- Tree-view project navigation
- Folder expand/collapse
- File creation and deletion
- Multi-project support with project switching
- Seed demo project with sample files

### 3. AI Agent Chat
- Multi-model support: GPT-5.2, Gemini 3 Flash, Claude Sonnet 4.5
- Model selector badge with color-coded indicators
- Quick suggestion buttons (Explain code, Find bugs, Add tests, Refactor)
- Chat history persistence in MongoDB
- File context awareness (sends current file to AI)

### 4. Manager View (Agent Orchestration)
- Spawn AI agents with custom names and tasks
- Agent status tracking (idle, running, completed, error)
- Progress bar for running agents
- Agent output display
- Run/Delete agent controls

### 5. Terminal
- Console output view
- Toggle show/hide
- Displays save operations and system messages

### 6. Settings
- Dark/Light theme toggle
- Default AI model selection
- Editor configuration display
- About section

## Tech Stack
- **Frontend**: React Native (Expo SDK 54), expo-router
- **Backend**: FastAPI, Motor (async MongoDB)
- **Database**: MongoDB
- **AI**: emergentintegrations (GPT-5.2, Gemini 3 Flash, Claude Sonnet 4.5)
- **Auth**: None (future enhancement)

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/ | Health check |
| POST | /api/seed | Seed demo data |
| GET | /api/projects | List projects |
| POST | /api/projects | Create project |
| DELETE | /api/projects/{id} | Delete project |
| GET | /api/files/{project_id} | List project files |
| POST | /api/files | Create file |
| PUT | /api/files/{id} | Update file |
| DELETE | /api/files/{id} | Delete file |
| POST | /api/chat | Send AI chat message |
| GET | /api/chat/{session_id} | Get chat history |
| DELETE | /api/chat/{session_id} | Clear chat |
| GET | /api/agents | List agents |
| POST | /api/agents | Create agent |
| POST | /api/agents/{id}/run | Run agent |
| DELETE | /api/agents/{id} | Delete agent |
| GET | /api/artifacts | List artifacts |
| POST | /api/artifacts | Create artifact |

## Future Enhancements
- Syntax highlighting overlay for real-time coloring
- Collaborative editing (websockets)
- Git integration
- Plugin marketplace
- Code execution sandbox
- Voice-to-code with Whisper
