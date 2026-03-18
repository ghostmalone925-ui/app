export type FileItem = {
  id: string; project_id: string; name: string; path: string;
  content: string; language: string; is_folder: boolean; parent_path: string;
};
export type ProjectItem = { id: string; name: string; description: string; created_at: string };
export type ChatMsg = { id: string; role: string; content: string; model_provider: string; model_name: string };
export type AgentItem = { id: string; name: string; task: string; status: string; progress: number; output: string; model_provider: string; model_name: string; created_at: string };
export type ArtifactItem = { id: string; agent_id: string; title: string; type: string; content: string; status: string; comments: CommentItem[]; created_at: string };
export type CommentItem = { id: string; text: string; author: string; created_at: string };
export type ModelOption = { provider: string; name: string; model: string; color: string };
export type SearchResult = { file_id: string; file_name: string; file_path: string; language: string; matches: { line: number; text: string; col: number }[] };

export const MODELS: ModelOption[] = [
  { provider: 'openai', name: 'GPT-5.2', model: 'gpt-5.2', color: '#10a37f' },
  { provider: 'gemini', name: 'Gemini 3 Flash', model: 'gemini-3-flash-preview', color: '#4285f4' },
  { provider: 'anthropic', name: 'Claude Sonnet', model: 'claude-sonnet-4-5-20250929', color: '#d97706' },
];
