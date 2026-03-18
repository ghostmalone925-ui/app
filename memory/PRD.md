# Antigravity IDE Clone - PRD v2.0

## Overview
A comprehensive mobile clone of Google's Antigravity IDE — an AI-powered integrated development environment built with React Native (Expo) and FastAPI.

## Core Features

### 1. Code Editor with Syntax Highlighting
- Real-time syntax highlighting: keywords (purple), strings (green), comments (gray), numbers (orange), functions (blue)
- Monospace font with line numbers
- Multi-language support: JavaScript, TypeScript, Python, HTML, CSS, JSON, Markdown, Ruby, Go, Rust, etc.
- Breadcrumbs navigation showing file path (e.g. `src > App.js`)
- Language badge indicator
- File tab system with open/close/switch

### 2. Search & Replace
- In-editor search with live match count
- Replace one or replace all
- Integrated into toolbar

### 3. Command Palette
- Quick file search by name
- Categorized actions: FILES, ACTIONS, NAVIGATION
- Actions: Toggle theme, toggle terminal, new file, save, run, search
- Fuzzy search across all items

### 4. File Explorer
- Hierarchical tree view with nested folders
- Expand/collapse folders
- File type icons
- Multi-project support with tabs
- Create new files and projects

### 5. AI Agent Chat (Multi-Model)
- GPT-5.2, Gemini 3 Flash, Claude Sonnet 4.5
- Model selector badge with color-coded indicators
- Code block rendering with Copy + Apply to Editor buttons
- Quick suggestion chips (Explain, Find bugs, Add tests, Refactor, Optimize, Add comments)
- File context awareness (sends current file to AI)
- Clear chat history

### 6. Interactive Terminal
- macOS-style terminal with red/yellow/green dots
- Command output display with color-coded messages
- Interactive command input with `$` prompt
- Built-in commands: ls, pwd, date, echo, help, clear
- Code execution output display

### 7. Code Execution Simulation
- AI-powered code output prediction via GPT-5.2
- Run button in toolbar triggers execution
- Output appears in terminal
- Multi-language support

### 8. Manager View (Agent Orchestration)
- Spawn autonomous AI agents with custom names and tasks
- Agent status tracking (idle, running, completed, error) with color-coded dots
- Progress bar for running agents
- Expandable agent output view
- Run/Delete agent controls
- Agents/Artifacts tab toggle

### 9. Artifacts Gallery
- Auto-generated artifacts from agent runs
- Type badges (plan, code, image)
- Content viewer with scroll
- Comment/feedback system on artifacts (Google Docs-style)

### 10. Dark/Light Theme
- Full dark theme (default) — deep black zinc palette
- Full light theme
- Toggle in Settings
- Consistent across all screens

### 11. Settings
- Theme toggle (Dark/Light)
- Default AI model selection
- Editor configuration display
- Keyboard shortcuts reference
- About section

## Tech Stack
- **Frontend**: React Native (Expo SDK 54), expo-router, react-native-safe-area-context
- **Backend**: FastAPI, Motor (async MongoDB), emergentintegrations
- **Database**: MongoDB
- **AI**: GPT-5.2, Gemini 3 Flash, Claude Sonnet 4.5 via Emergent LLM Key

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
| POST | /api/search | Search across project files |
| POST | /api/execute | AI-simulated code execution |
| POST | /api/chat | Send AI chat message |
| GET | /api/chat/{session_id} | Get chat history |
| DELETE | /api/chat/{session_id} | Clear chat |
| GET | /api/agents | List agents |
| POST | /api/agents | Create agent |
| POST | /api/agents/{id}/run | Run agent |
| DELETE | /api/agents/{id} | Delete agent |
| GET | /api/artifacts | List artifacts |
| POST | /api/artifacts | Create artifact |
| DELETE | /api/artifacts/{id} | Delete artifact |
| POST | /api/artifacts/{id}/comments | Add comment to artifact |

## Future Enhancements
- **Monetization**: Pro tier with unlimited AI queries, advanced agents, team collaboration
- Real-time collaborative editing via WebSockets
- Git integration with diff viewer
- Plugin/extension marketplace
- Code execution sandbox (actual execution)
- Voice-to-code with Whisper
- Export/share projects
