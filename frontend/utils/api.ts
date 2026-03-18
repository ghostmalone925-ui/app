const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

async function request(path: string, options: RequestInit = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Request failed: ${res.status}`);
  }
  return res.json();
}

// Projects
export const getProjects = () => request('/projects');
export const createProject = (name: string, description: string) =>
  request('/projects', { method: 'POST', body: JSON.stringify({ name, description }) });
export const deleteProject = (id: string) => request(`/projects/${id}`, { method: 'DELETE' });

// Files
export const getFiles = (projectId: string) => request(`/files/${projectId}`);
export const createFile = (data: any) => request('/files', { method: 'POST', body: JSON.stringify(data) });
export const updateFile = (fileId: string, data: any) =>
  request(`/files/${fileId}`, { method: 'PUT', body: JSON.stringify(data) });
export const deleteFile = (fileId: string) => request(`/files/${fileId}`, { method: 'DELETE' });

// Search
export const searchFiles = (projectId: string, query: string, isRegex: boolean = false) =>
  request('/search', { method: 'POST', body: JSON.stringify({ project_id: projectId, query, is_regex: isRegex }) });

// Execute
export const executeCode = (code: string, language: string) =>
  request('/execute', { method: 'POST', body: JSON.stringify({ code, language }) });

// Chat
export const sendChat = (data: any) => request('/chat', { method: 'POST', body: JSON.stringify(data) });
export const getChatHistory = (sessionId: string) => request(`/chat/${sessionId}`);
export const clearChat = (sessionId: string) => request(`/chat/${sessionId}`, { method: 'DELETE' });

// Agents
export const getAgents = () => request('/agents');
export const createAgent = (data: any) => request('/agents', { method: 'POST', body: JSON.stringify(data) });
export const runAgent = (agentId: string) => request(`/agents/${agentId}/run`, { method: 'POST' });
export const deleteAgent = (agentId: string) => request(`/agents/${agentId}`, { method: 'DELETE' });

// Artifacts
export const getArtifacts = (agentId?: string) =>
  request(`/artifacts${agentId ? `?agent_id=${agentId}` : ''}`);
export const createArtifact = (data: any) => request('/artifacts', { method: 'POST', body: JSON.stringify(data) });
export const deleteArtifact = (id: string) => request(`/artifacts/${id}`, { method: 'DELETE' });
export const addComment = (artifactId: string, text: string) =>
  request(`/artifacts/${artifactId}/comments`, { method: 'POST', body: JSON.stringify({ text }) });

// Seed
export const seedData = () => request('/seed', { method: 'POST' });
