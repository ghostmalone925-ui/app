import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  ActivityIndicator, Modal, Alert, KeyboardAvoidingView, Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import * as api from '../utils/api';
import { detectLanguage, KEYWORDS } from '../utils/languages';

type TabType = 'editor' | 'agent' | 'manager' | 'settings';
type FileItem = {
  id: string; project_id: string; name: string; path: string;
  content: string; language: string; is_folder: boolean; parent_path: string;
};
type ProjectItem = { id: string; name: string; description: string; created_at: string };
type ChatMsg = { id: string; role: string; content: string; model_provider: string; model_name: string };
type AgentItem = { id: string; name: string; task: string; status: string; progress: number; output: string; model_provider: string; model_name: string };

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Index() {
  const { colors, mode, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<TabType>('editor');
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [openFiles, setOpenFiles] = useState<FileItem[]>([]);
  const [activeFile, setActiveFile] = useState<FileItem | null>(null);
  const [editorContent, setEditorContent] = useState('');
  const [showExplorer, setShowExplorer] = useState(true);
  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalOutput, setTerminalOutput] = useState<string[]>(['$ Welcome to Antigravity Terminal', '$ Type commands or run your code...']);
  const [loading, setLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState({ provider: 'openai', name: 'GPT-5.2', model: 'gpt-5.2' });
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [showNewAgent, setShowNewAgent] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentTask, setNewAgentTask] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [hasUnsaved, setHasUnsaved] = useState(false);

  const MODELS = [
    { provider: 'openai', name: 'GPT-5.2', model: 'gpt-5.2', color: '#10a37f' },
    { provider: 'gemini', name: 'Gemini 3 Flash', model: 'gemini-3-flash-preview', color: '#4285f4' },
    { provider: 'anthropic', name: 'Claude Sonnet', model: 'claude-sonnet-4-5-20250929', color: '#d97706' },
  ];

  useEffect(() => { loadProjects(); }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      await api.seedData();
      const p = await api.getProjects();
      setProjects(p);
      if (p.length > 0 && !activeProject) {
        setActiveProject(p[0]);
        loadFiles(p[0].id);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const loadFiles = async (projectId: string) => {
    try {
      const f = await api.getFiles(projectId);
      setFiles(f);
      const allFolders = f.filter((x: FileItem) => x.is_folder).map((x: FileItem) => x.path);
      setExpandedFolders(new Set(allFolders));
    } catch (e) { console.error(e); }
  };

  const openFile = (file: FileItem) => {
    if (file.is_folder) {
      setExpandedFolders(prev => {
        const next = new Set(prev);
        next.has(file.path) ? next.delete(file.path) : next.add(file.path);
        return next;
      });
      return;
    }
    if (!openFiles.find(f => f.id === file.id)) {
      setOpenFiles([...openFiles, file]);
    }
    setActiveFile(file);
    setEditorContent(file.content);
    setHasUnsaved(false);
    setShowExplorer(false);
  };

  const closeFile = (fileId: string) => {
    const remaining = openFiles.filter(f => f.id !== fileId);
    setOpenFiles(remaining);
    if (activeFile?.id === fileId) {
      if (remaining.length > 0) {
        setActiveFile(remaining[remaining.length - 1]);
        setEditorContent(remaining[remaining.length - 1].content);
      } else {
        setActiveFile(null);
        setEditorContent('');
      }
      setHasUnsaved(false);
    }
  };

  const saveFile = async () => {
    if (!activeFile) return;
    try {
      await api.updateFile(activeFile.id, { content: editorContent });
      const updated = { ...activeFile, content: editorContent };
      setActiveFile(updated);
      setOpenFiles(openFiles.map(f => f.id === updated.id ? updated : f));
      setFiles(files.map(f => f.id === updated.id ? updated : f));
      setHasUnsaved(false);
      setTerminalOutput(prev => [...prev, `$ Saved ${activeFile.name}`]);
    } catch (e) { console.error(e); }
  };

  const createNewFile = async () => {
    if (!newFileName || !activeProject) return;
    try {
      const lang = detectLanguage(newFileName);
      const f = await api.createFile({
        project_id: activeProject.id,
        name: newFileName,
        path: `/${newFileName}`,
        content: '',
        language: lang,
        is_folder: false,
        parent_path: '',
      });
      setFiles([...files, f]);
      openFile(f);
      setShowNewFile(false);
      setNewFileName('');
    } catch (e) { console.error(e); }
  };

  const createNewProject = async () => {
    if (!newProjectName) return;
    try {
      const p = await api.createProject(newProjectName, '');
      setProjects([...projects, p]);
      setActiveProject(p);
      setFiles([]);
      setOpenFiles([]);
      setActiveFile(null);
      setEditorContent('');
      setShowNewProject(false);
      setNewProjectName('');
    } catch (e) { console.error(e); }
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: msg, model_provider: selectedModel.provider, model_name: selectedModel.name }]);
    setChatLoading(true);
    try {
      const res = await api.sendChat({
        message: msg,
        model_provider: selectedModel.provider,
        model_name: selectedModel.model,
        session_id: sessionId,
        project_id: activeProject?.id || '',
        file_context: activeFile ? editorContent : undefined,
      });
      setChatMessages(prev => [...prev, { id: `ai-${Date.now()}`, role: 'assistant', content: res.response, model_provider: res.model_provider, model_name: res.model_name }]);
    } catch (e: any) {
      setChatMessages(prev => [...prev, { id: `err-${Date.now()}`, role: 'assistant', content: `Error: ${e.message}`, model_provider: '', model_name: '' }]);
    } finally { setChatLoading(false); }
  };

  const loadAgents = async () => {
    try {
      const a = await api.getAgents();
      setAgents(a);
    } catch (e) { console.error(e); }
  };

  const createNewAgent = async () => {
    if (!newAgentName || !newAgentTask) return;
    try {
      const a = await api.createAgent({
        name: newAgentName, task: newAgentTask,
        model_provider: selectedModel.provider, model_name: selectedModel.model,
        project_id: activeProject?.id || '',
      });
      setAgents([...agents, a]);
      setShowNewAgent(false);
      setNewAgentName('');
      setNewAgentTask('');
    } catch (e) { console.error(e); }
  };

  const executeAgent = async (agentId: string) => {
    try {
      setAgents(prev => prev.map(a => a.id === agentId ? { ...a, status: 'running', progress: 10 } : a));
      const res = await api.runAgent(agentId);
      setAgents(prev => prev.map(a => a.id === agentId ? { ...a, status: 'completed', progress: 100, output: res.output } : a));
    } catch (e: any) {
      setAgents(prev => prev.map(a => a.id === agentId ? { ...a, status: 'error', output: e.message } : a));
    }
  };

  useEffect(() => { if (activeTab === 'manager') loadAgents(); }, [activeTab]);

  // ==================== RENDER HELPERS ====================

  const renderFileTree = (parentPath: string = '', depth: number = 0) => {
    const items = files.filter(f => f.parent_path === parentPath);
    const folders = items.filter(f => f.is_folder).sort((a, b) => a.name.localeCompare(b.name));
    const fileItems = items.filter(f => !f.is_folder).sort((a, b) => a.name.localeCompare(b.name));
    return [...folders, ...fileItems].map(item => (
      <View key={item.id}>
        <TouchableOpacity
          testID={`file-item-${item.name}`}
          style={[styles.fileItem, { paddingLeft: 12 + depth * 16 }, activeFile?.id === item.id && { backgroundColor: colors.surfaceHighlight }]}
          onPress={() => openFile(item)}
        >
          <Ionicons
            name={item.is_folder ? (expandedFolders.has(item.path) ? 'folder-open' : 'folder') : 'document-text-outline'}
            size={16}
            color={item.is_folder ? colors.warning : colors.textMuted}
          />
          <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
        </TouchableOpacity>
        {item.is_folder && expandedFolders.has(item.path) && renderFileTree(item.path, depth + 1)}
      </View>
    ));
  };

  const renderLineNumbers = () => {
    const lines = editorContent.split('\n');
    return lines.map((_, i) => (
      <Text key={i} style={[styles.lineNumber, { color: colors.textMuted }]}>{i + 1}</Text>
    ));
  };

  const renderSyntaxLine = (line: string, lang: string) => {
    const kw = KEYWORDS[lang] || [];
    if (!kw.length) return <Text style={{ color: colors.text }}>{line || ' '}</Text>;

    const parts: { text: string; color: string }[] = [];
    let remaining = line;

    // Simple tokenizer
    while (remaining.length > 0) {
      // Comments
      if (remaining.startsWith('//') || remaining.startsWith('#')) {
        parts.push({ text: remaining, color: colors.comment });
        remaining = '';
        break;
      }
      // Strings
      const strMatch = remaining.match(/^(["'`])(?:(?!\1).)*\1/);
      if (strMatch) {
        parts.push({ text: strMatch[0], color: colors.string });
        remaining = remaining.slice(strMatch[0].length);
        continue;
      }
      // Numbers
      const numMatch = remaining.match(/^\b\d+\.?\d*\b/);
      if (numMatch) {
        parts.push({ text: numMatch[0], color: colors.number });
        remaining = remaining.slice(numMatch[0].length);
        continue;
      }
      // Keywords
      const wordMatch = remaining.match(/^\b[a-zA-Z_]\w*\b/);
      if (wordMatch) {
        const word = wordMatch[0];
        if (kw.includes(word)) {
          parts.push({ text: word, color: colors.keyword });
        } else if (remaining.slice(word.length).trimStart().startsWith('(')) {
          parts.push({ text: word, color: colors.fnColor });
        } else {
          parts.push({ text: word, color: colors.text });
        }
        remaining = remaining.slice(word.length);
        continue;
      }
      // Other chars
      parts.push({ text: remaining[0], color: colors.text });
      remaining = remaining.slice(1);
    }

    if (parts.length === 0) return <Text style={{ color: colors.text }}>{' '}</Text>;

    return (
      <Text>
        {parts.map((p, i) => (
          <Text key={i} style={{ color: p.color }}>{p.text}</Text>
        ))}
      </Text>
    );
  };

  const getModelColor = (provider: string) => {
    const m = MODELS.find(x => x.provider === provider);
    return m?.color || colors.primary;
  };

  // ==================== EDITOR TAB ====================

  const renderEditor = () => (
    <View style={[styles.flex1, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View style={[styles.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity testID="toggle-explorer-btn" onPress={() => setShowExplorer(!showExplorer)} style={styles.topBarBtn}>
          <Ionicons name="menu" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: colors.text }]} numberOfLines={1}>
          {activeProject?.name || 'Antigravity'}
        </Text>
        <View style={styles.topBarRight}>
          {hasUnsaved && (
            <TouchableOpacity testID="save-file-btn" onPress={saveFile} style={styles.topBarBtn}>
              <Ionicons name="save-outline" size={20} color={colors.accent} />
            </TouchableOpacity>
          )}
          <TouchableOpacity testID="toggle-terminal-btn" onPress={() => setShowTerminal(!showTerminal)} style={styles.topBarBtn}>
            <Ionicons name="terminal-outline" size={20} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity testID="new-file-btn" onPress={() => setShowNewFile(true)} style={styles.topBarBtn}>
            <Ionicons name="add" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.flex1}>
        {/* Explorer Panel */}
        {showExplorer && (
          <View style={[styles.explorerPanel, { backgroundColor: colors.surface, borderRightColor: colors.border }]}>
            <View style={[styles.explorerHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.explorerTitle, { color: colors.textMuted }]}>EXPLORER</Text>
              <TouchableOpacity testID="new-project-btn" onPress={() => setShowNewProject(true)}>
                <Ionicons name="add-circle-outline" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {projects.length > 1 && (
              <ScrollView horizontal style={styles.projectTabs}>
                {projects.map(p => (
                  <TouchableOpacity
                    key={p.id}
                    testID={`project-tab-${p.name}`}
                    style={[styles.projectTab, p.id === activeProject?.id && { backgroundColor: colors.surfaceHighlight, borderColor: colors.primary }]}
                    onPress={() => { setActiveProject(p); loadFiles(p.id); setOpenFiles([]); setActiveFile(null); }}
                  >
                    <Text style={[styles.projectTabText, { color: p.id === activeProject?.id ? colors.text : colors.textMuted }]} numberOfLines={1}>{p.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <ScrollView style={styles.flex1}>
              {renderFileTree()}
            </ScrollView>
          </View>
        )}

        {/* Editor Area */}
        <View style={styles.flex1}>
          {/* File Tabs */}
          {openFiles.length > 0 && (
            <ScrollView horizontal style={[styles.fileTabs, { backgroundColor: colors.surface, borderBottomColor: colors.border }]} showsHorizontalScrollIndicator={false}>
              {openFiles.map(f => (
                <TouchableOpacity
                  key={f.id}
                  testID={`open-tab-${f.name}`}
                  style={[styles.fileTab, { borderBottomColor: activeFile?.id === f.id ? colors.primary : 'transparent', backgroundColor: activeFile?.id === f.id ? colors.background : colors.surface }]}
                  onPress={() => { setActiveFile(f); setEditorContent(f.content); setHasUnsaved(false); }}
                >
                  <Text style={[styles.fileTabText, { color: activeFile?.id === f.id ? colors.text : colors.textMuted }]} numberOfLines={1}>{f.name}</Text>
                  <TouchableOpacity testID={`close-tab-${f.name}`} onPress={() => closeFile(f.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close" size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Code Editor */}
          {activeFile ? (
            <View style={styles.flex1}>
              <View style={[styles.editorInfo, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
                <Text style={[styles.editorInfoText, { color: colors.textMuted }]}>{activeFile.path}</Text>
                <Text style={[styles.editorInfoLang, { color: colors.primary }]}>{activeFile.language}</Text>
              </View>
              <ScrollView style={styles.flex1}>
                <ScrollView horizontal>
                  <View style={styles.editorRow}>
                    <View style={[styles.gutter, { backgroundColor: colors.surface }]}>
                      {renderLineNumbers()}
                    </View>
                    <View style={styles.codeArea}>
                      {/* Syntax highlighted view */}
                      <View style={[styles.syntaxOverlay, { paddingTop: Platform.OS === 'ios' ? 8 : 8 }]}>
                        {editorContent.split('\n').map((line, i) => (
                          <View key={i} style={styles.syntaxLine}>
                            {renderSyntaxLine(line, activeFile.language)}
                          </View>
                        ))}
                      </View>
                      {/* Invisible TextInput for editing */}
                      <TextInput
                        testID="code-editor-input"
                        style={[styles.codeInput, { color: 'transparent', minWidth: SCREEN_WIDTH - 60 }]}
                        value={editorContent}
                        onChangeText={(t) => { setEditorContent(t); setHasUnsaved(true); }}
                        multiline
                        autoCapitalize="none"
                        autoCorrect={false}
                        spellCheck={false}
                        textAlignVertical="top"
                      />
                    </View>
                  </View>
                </ScrollView>
              </ScrollView>
            </View>
          ) : (
            <View style={styles.emptyEditor}>
              <Ionicons name="code-slash" size={64} color={colors.surfaceHighlight} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>Open a file to start editing</Text>
              <Text style={[styles.emptyHint, { color: colors.surfaceHighlight }]}>Use the explorer to browse files</Text>
            </View>
          )}

          {/* Terminal */}
          {showTerminal && (
            <View style={[styles.terminal, { backgroundColor: colors.terminalBg, borderTopColor: colors.border }]}>
              <View style={[styles.terminalHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.terminalTitle, { color: colors.textMuted }]}>TERMINAL</Text>
                <TouchableOpacity testID="close-terminal-btn" onPress={() => setShowTerminal(false)}>
                  <Ionicons name="close" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.terminalScroll}>
                {terminalOutput.map((line, i) => (
                  <Text key={i} style={[styles.terminalText, { color: colors.terminalText }]}>{line}</Text>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </View>
    </View>
  );

  // ==================== AGENT TAB ====================

  const renderAgent = () => (
    <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={90}>
      <View style={[styles.flex1, { backgroundColor: colors.background }]}>
        {/* Agent Header */}
        <View style={[styles.agentHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View>
            <Text style={[styles.agentTitle, { color: colors.text }]}>AI Agent</Text>
            <Text style={[styles.agentSubtitle, { color: colors.textMuted }]}>
              {activeFile ? `Context: ${activeFile.name}` : 'No file context'}
            </Text>
          </View>
          <TouchableOpacity testID="model-picker-btn" onPress={() => setShowModelPicker(true)} style={[styles.modelBadge, { backgroundColor: getModelColor(selectedModel.provider) + '20', borderColor: getModelColor(selectedModel.provider) }]}>
            <View style={[styles.modelDot, { backgroundColor: getModelColor(selectedModel.provider) }]} />
            <Text style={[styles.modelBadgeText, { color: getModelColor(selectedModel.provider) }]}>{selectedModel.name}</Text>
            <Ionicons name="chevron-down" size={14} color={getModelColor(selectedModel.provider)} />
          </TouchableOpacity>
        </View>

        {/* Messages */}
        <ScrollView style={styles.flex1} contentContainerStyle={styles.chatContainer}>
          {chatMessages.length === 0 && (
            <View style={styles.chatEmpty}>
              <Ionicons name="sparkles" size={48} color={colors.surfaceHighlight} />
              <Text style={[styles.chatEmptyText, { color: colors.textMuted }]}>Ask anything about your code</Text>
              <View style={styles.chatSuggestions}>
                {['Explain this code', 'Find bugs', 'Add tests', 'Refactor'].map(s => (
                  <TouchableOpacity key={s} testID={`suggestion-${s}`} style={[styles.suggestion, { backgroundColor: colors.surfaceHighlight, borderColor: colors.border }]}
                    onPress={() => { setChatInput(s); }}>
                    <Text style={[styles.suggestionText, { color: colors.text }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
          {chatMessages.map(msg => (
            <View key={msg.id} style={[styles.chatBubble, msg.role === 'user' ? styles.userBubble : styles.aiBubble, { backgroundColor: msg.role === 'user' ? colors.primary : colors.surface, borderColor: msg.role === 'user' ? colors.primary : colors.border }]}>
              {msg.role === 'assistant' && (
                <View style={styles.bubbleHeader}>
                  <View style={[styles.modelDotSm, { backgroundColor: getModelColor(msg.model_provider) }]} />
                  <Text style={[styles.bubbleModel, { color: colors.textMuted }]}>{msg.model_name || 'AI'}</Text>
                </View>
              )}
              <Text style={[styles.chatText, { color: msg.role === 'user' ? '#fff' : colors.text }]} selectable>{msg.content}</Text>
            </View>
          ))}
          {chatLoading && (
            <View style={[styles.chatBubble, styles.aiBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.thinkingText, { color: colors.textMuted }]}>Thinking...</Text>
            </View>
          )}
        </ScrollView>

        {/* Chat Input */}
        <View style={[styles.chatInputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <TextInput
            testID="chat-input"
            style={[styles.chatInputField, { backgroundColor: colors.surfaceHighlight, color: colors.text }]}
            placeholder="Ask the AI agent..."
            placeholderTextColor={colors.textMuted}
            value={chatInput}
            onChangeText={setChatInput}
            multiline
            maxLength={4000}
          />
          <TouchableOpacity testID="send-chat-btn" onPress={sendMessage} style={[styles.sendBtn, { backgroundColor: chatInput.trim() ? colors.primary : colors.surfaceHighlight }]} disabled={!chatInput.trim() || chatLoading}>
            <Ionicons name="send" size={18} color={chatInput.trim() ? '#fff' : colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );

  // ==================== MANAGER TAB ====================

  const renderManager = () => (
    <View style={[styles.flex1, { backgroundColor: colors.background }]}>
      <View style={[styles.managerHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.managerTitle, { color: colors.text }]}>Manager</Text>
          <Text style={[styles.managerSubtitle, { color: colors.textMuted }]}>Orchestrate AI agents</Text>
        </View>
        <TouchableOpacity testID="new-agent-btn" onPress={() => setShowNewAgent(true)} style={[styles.newAgentBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.newAgentBtnText}>New Agent</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.flex1} contentContainerStyle={styles.managerContent}>
        {agents.length === 0 ? (
          <View style={styles.emptyManager}>
            <Ionicons name="git-branch-outline" size={48} color={colors.surfaceHighlight} />
            <Text style={[styles.emptyManagerText, { color: colors.textMuted }]}>No agents spawned yet</Text>
            <Text style={[styles.emptyManagerHint, { color: colors.surfaceHighlight }]}>Create an agent to automate coding tasks</Text>
          </View>
        ) : (
          agents.map(agent => (
            <View key={agent.id} style={[styles.agentCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.agentCardHeader}>
                <View style={styles.agentCardInfo}>
                  <View style={[styles.statusDot, {
                    backgroundColor: agent.status === 'completed' ? colors.accent : agent.status === 'running' ? colors.warning : agent.status === 'error' ? colors.error : colors.textMuted
                  }]} />
                  <Text style={[styles.agentCardName, { color: colors.text }]}>{agent.name}</Text>
                </View>
                <Text style={[styles.agentStatus, { color: colors.textMuted }]}>{agent.status}</Text>
              </View>
              <Text style={[styles.agentTask, { color: colors.textMuted }]} numberOfLines={2}>{agent.task}</Text>
              {agent.status === 'running' && (
                <View style={[styles.progressBar, { backgroundColor: colors.surfaceHighlight }]}>
                  <View style={[styles.progressFill, { width: `${agent.progress}%`, backgroundColor: colors.primary }]} />
                </View>
              )}
              {agent.output ? (
                <View style={[styles.agentOutput, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <Text style={[styles.agentOutputText, { color: colors.text }]} numberOfLines={6}>{agent.output}</Text>
                </View>
              ) : null}
              <View style={styles.agentCardActions}>
                {(agent.status === 'idle' || agent.status === 'error') && (
                  <TouchableOpacity testID={`run-agent-${agent.id}`} onPress={() => executeAgent(agent.id)} style={[styles.agentActionBtn, { backgroundColor: colors.accent }]}>
                    <Ionicons name="play" size={14} color="#fff" />
                    <Text style={styles.agentActionText}>Run</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity testID={`delete-agent-${agent.id}`} onPress={async () => { await api.deleteAgent(agent.id); setAgents(agents.filter(a => a.id !== agent.id)); }} style={[styles.agentActionBtn, { backgroundColor: colors.error + '20' }]}>
                  <Ionicons name="trash-outline" size={14} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );

  // ==================== SETTINGS TAB ====================

  const renderSettings = () => (
    <View style={[styles.flex1, { backgroundColor: colors.background }]}>
      <View style={[styles.settingsHeader, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[styles.settingsTitle, { color: colors.text }]}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.settingsContent}>
        {/* Theme */}
        <View style={[styles.settingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>Appearance</Text>
          <TouchableOpacity testID="theme-toggle-btn" style={[styles.themeToggle, { backgroundColor: colors.surfaceHighlight }]} onPress={toggleTheme}>
            <View style={[styles.themeOption, mode === 'dark' && { backgroundColor: colors.primary }]}>
              <Ionicons name="moon" size={16} color={mode === 'dark' ? '#fff' : colors.textMuted} />
              <Text style={[styles.themeOptionText, { color: mode === 'dark' ? '#fff' : colors.textMuted }]}>Dark</Text>
            </View>
            <View style={[styles.themeOption, mode === 'light' && { backgroundColor: colors.primary }]}>
              <Ionicons name="sunny" size={16} color={mode === 'light' ? '#fff' : colors.textMuted} />
              <Text style={[styles.themeOptionText, { color: mode === 'light' ? '#fff' : colors.textMuted }]}>Light</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Model */}
        <View style={[styles.settingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>Default AI Model</Text>
          {MODELS.map(m => (
            <TouchableOpacity key={m.provider} testID={`model-option-${m.provider}`}
              style={[styles.modelOption, { borderColor: selectedModel.provider === m.provider ? m.color : colors.border, backgroundColor: selectedModel.provider === m.provider ? m.color + '15' : 'transparent' }]}
              onPress={() => setSelectedModel(m)}>
              <View style={[styles.modelDot, { backgroundColor: m.color }]} />
              <View style={styles.flex1}>
                <Text style={[styles.modelName, { color: colors.text }]}>{m.name}</Text>
                <Text style={[styles.modelId, { color: colors.textMuted }]}>{m.model}</Text>
              </View>
              {selectedModel.provider === m.provider && <Ionicons name="checkmark-circle" size={20} color={m.color} />}
            </TouchableOpacity>
          ))}
        </View>

        {/* Editor */}
        <View style={[styles.settingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>Editor</Text>
          <View style={styles.settingRow}>
            <Text style={[styles.settingRowLabel, { color: colors.textMuted }]}>Font Size</Text>
            <Text style={[styles.settingRowValue, { color: colors.text }]}>14px</Text>
          </View>
          <View style={styles.settingRow}>
            <Text style={[styles.settingRowLabel, { color: colors.textMuted }]}>Tab Size</Text>
            <Text style={[styles.settingRowValue, { color: colors.text }]}>2 spaces</Text>
          </View>
          <View style={styles.settingRow}>
            <Text style={[styles.settingRowLabel, { color: colors.textMuted }]}>Word Wrap</Text>
            <Text style={[styles.settingRowValue, { color: colors.text }]}>On</Text>
          </View>
        </View>

        {/* About */}
        <View style={[styles.settingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.settingLabel, { color: colors.text }]}>About</Text>
          <Text style={[styles.aboutText, { color: colors.textMuted }]}>Antigravity IDE Clone v1.0</Text>
          <Text style={[styles.aboutText, { color: colors.textMuted }]}>AI-powered mobile code editor</Text>
          <Text style={[styles.aboutText, { color: colors.surfaceHighlight }]}>Built with Expo + FastAPI</Text>
        </View>
      </ScrollView>
    </View>
  );

  // ==================== MODALS ====================

  const renderModals = () => (
    <>
      {/* Model Picker */}
      <Modal visible={showModelPicker} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowModelPicker(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select AI Model</Text>
            {MODELS.map(m => (
              <TouchableOpacity key={m.provider} testID={`modal-model-${m.provider}`}
                style={[styles.modalModelOption, { borderColor: selectedModel.provider === m.provider ? m.color : colors.border }]}
                onPress={() => { setSelectedModel(m); setShowModelPicker(false); }}>
                <View style={[styles.modelDot, { backgroundColor: m.color }]} />
                <View style={styles.flex1}>
                  <Text style={[styles.modelName, { color: colors.text }]}>{m.name}</Text>
                  <Text style={[styles.modelId, { color: colors.textMuted }]}>{m.model}</Text>
                </View>
                {selectedModel.provider === m.provider && <Ionicons name="checkmark" size={20} color={m.color} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* New File */}
      <Modal visible={showNewFile} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowNewFile(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>New File</Text>
            <TextInput testID="new-file-input" style={[styles.modalInput, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="filename.js" placeholderTextColor={colors.textMuted} value={newFileName} onChangeText={setNewFileName} autoFocus />
            <TouchableOpacity testID="create-file-confirm-btn" style={[styles.modalBtn, { backgroundColor: colors.primary }]} onPress={createNewFile}>
              <Text style={styles.modalBtnText}>Create</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* New Project */}
      <Modal visible={showNewProject} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowNewProject(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>New Project</Text>
            <TextInput testID="new-project-input" style={[styles.modalInput, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="Project name" placeholderTextColor={colors.textMuted} value={newProjectName} onChangeText={setNewProjectName} autoFocus />
            <TouchableOpacity testID="create-project-confirm-btn" style={[styles.modalBtn, { backgroundColor: colors.primary }]} onPress={createNewProject}>
              <Text style={styles.modalBtnText}>Create</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* New Agent */}
      <Modal visible={showNewAgent} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowNewAgent(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Spawn New Agent</Text>
            <TextInput testID="new-agent-name-input" style={[styles.modalInput, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="Agent name" placeholderTextColor={colors.textMuted} value={newAgentName} onChangeText={setNewAgentName} />
            <TextInput testID="new-agent-task-input" style={[styles.modalInput, styles.modalTextArea, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="Describe the task..." placeholderTextColor={colors.textMuted} value={newAgentTask} onChangeText={setNewAgentTask} multiline />
            <TouchableOpacity testID="create-agent-confirm-btn" style={[styles.modalBtn, { backgroundColor: colors.primary }]} onPress={createNewAgent}>
              <Text style={styles.modalBtnText}>Create Agent</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );

  // ==================== MAIN RENDER ====================

  if (loading) {
    return (
      <SafeAreaView style={[styles.flex1, { backgroundColor: colors.background }]}>
        <View style={styles.loadingView}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textMuted }]}>Loading Antigravity...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.flex1, { backgroundColor: colors.background }]} testID="main-container">
      <View style={styles.flex1}>
        {activeTab === 'editor' && renderEditor()}
        {activeTab === 'agent' && renderAgent()}
        {activeTab === 'manager' && renderManager()}
        {activeTab === 'settings' && renderSettings()}
      </View>

      {/* Bottom Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {([
          { key: 'editor' as TabType, icon: 'code-slash' as const, label: 'Editor' },
          { key: 'agent' as TabType, icon: 'sparkles-outline' as const, label: 'Agent' },
          { key: 'manager' as TabType, icon: 'git-branch-outline' as const, label: 'Manager' },
          { key: 'settings' as TabType, icon: 'settings-outline' as const, label: 'Settings' },
        ]).map(tab => (
          <TouchableOpacity
            key={tab.key}
            testID={`tab-${tab.key}`}
            style={styles.tabItem}
            onPress={() => setActiveTab(tab.key)}
          >
            <Ionicons name={tab.icon} size={22} color={activeTab === tab.key ? colors.primary : colors.textMuted} />
            <Text style={[styles.tabLabel, { color: activeTab === tab.key ? colors.primary : colors.textMuted }]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {renderModals()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText: { fontSize: 16, marginTop: 8 },

  // Top Bar
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, borderBottomWidth: 1 },
  topBarBtn: { padding: 8, minWidth: 40, alignItems: 'center' },
  topBarTitle: { flex: 1, fontSize: 16, fontWeight: '600', marginHorizontal: 4 },
  topBarRight: { flexDirection: 'row', alignItems: 'center' },

  // Explorer
  explorerPanel: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 260, zIndex: 10, borderRightWidth: 1 },
  explorerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  explorerTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  projectTabs: { maxHeight: 36, paddingHorizontal: 8, paddingTop: 8 },
  projectTab: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: 'transparent', marginRight: 6 },
  projectTabText: { fontSize: 12 },
  fileItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, gap: 8 },
  fileName: { fontSize: 13, flex: 1 },

  // File Tabs
  fileTabs: { maxHeight: 36, borderBottomWidth: 1 },
  fileTab: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, gap: 6, borderBottomWidth: 2 },
  fileTabText: { fontSize: 12 },

  // Editor
  editorInfo: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 4, borderBottomWidth: 1 },
  editorInfoText: { fontSize: 11 },
  editorInfoLang: { fontSize: 11, fontWeight: '600' },
  editorRow: { flexDirection: 'row', minHeight: 300 },
  gutter: { width: 40, alignItems: 'flex-end', paddingRight: 8, paddingTop: 8 },
  lineNumber: { fontSize: 12, lineHeight: 20, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  codeArea: { flex: 1, position: 'relative', minWidth: 300 },
  syntaxOverlay: { position: 'absolute', top: 0, left: 0, right: 0, padding: 8 },
  syntaxLine: { lineHeight: 20, minHeight: 20 },
  codeInput: { fontSize: 14, lineHeight: 20, padding: 8, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', textAlignVertical: 'top', minHeight: 300 },
  emptyEditor: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontSize: 16, fontWeight: '500' },
  emptyHint: { fontSize: 13 },

  // Terminal
  terminal: { height: 160, borderTopWidth: 1 },
  terminalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 1 },
  terminalTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  terminalScroll: { flex: 1, padding: 8 },
  terminalText: { fontSize: 12, lineHeight: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },

  // Agent / Chat
  agentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  agentTitle: { fontSize: 20, fontWeight: '700' },
  agentSubtitle: { fontSize: 12, marginTop: 2 },
  modelBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1, gap: 6 },
  modelDot: { width: 8, height: 8, borderRadius: 4 },
  modelDotSm: { width: 6, height: 6, borderRadius: 3 },
  modelBadgeText: { fontSize: 12, fontWeight: '600' },
  chatContainer: { padding: 16, gap: 12, paddingBottom: 8 },
  chatEmpty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80, gap: 12 },
  chatEmptyText: { fontSize: 16, marginTop: 8 },
  chatSuggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16, justifyContent: 'center', paddingHorizontal: 20 },
  suggestion: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  suggestionText: { fontSize: 13 },
  chatBubble: { padding: 12, borderRadius: 12, borderWidth: 1, maxWidth: '85%' },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  aiBubble: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  bubbleModel: { fontSize: 11, fontWeight: '600' },
  chatText: { fontSize: 14, lineHeight: 20 },
  thinkingText: { fontSize: 13, marginLeft: 8 },
  chatInputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 8, gap: 8, borderTopWidth: 1 },
  chatInputField: { flex: 1, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, maxHeight: 100, minHeight: 40 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },

  // Manager
  managerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  managerTitle: { fontSize: 20, fontWeight: '700' },
  managerSubtitle: { fontSize: 12, marginTop: 2 },
  newAgentBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, gap: 6 },
  newAgentBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  managerContent: { padding: 16, gap: 12 },
  emptyManager: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100, gap: 12 },
  emptyManagerText: { fontSize: 16, fontWeight: '500' },
  emptyManagerHint: { fontSize: 13 },
  agentCard: { borderRadius: 12, padding: 16, borderWidth: 1, gap: 10 },
  agentCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  agentCardInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  agentCardName: { fontSize: 16, fontWeight: '600' },
  agentStatus: { fontSize: 12, textTransform: 'capitalize' },
  agentTask: { fontSize: 13 },
  progressBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  agentOutput: { borderRadius: 8, padding: 10, borderWidth: 1, maxHeight: 120 },
  agentOutputText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', lineHeight: 16 },
  agentCardActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  agentActionBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, gap: 4 },
  agentActionText: { color: '#fff', fontSize: 13, fontWeight: '600' },

  // Settings
  settingsHeader: { padding: 16, borderBottomWidth: 1 },
  settingsTitle: { fontSize: 20, fontWeight: '700' },
  settingsContent: { padding: 16, gap: 16 },
  settingCard: { borderRadius: 12, padding: 16, borderWidth: 1, gap: 12 },
  settingLabel: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  themeToggle: { flexDirection: 'row', borderRadius: 8, overflow: 'hidden' },
  themeOption: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6, borderRadius: 8 },
  themeOptionText: { fontSize: 14, fontWeight: '500' },
  modelOption: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, gap: 10 },
  modelName: { fontSize: 14, fontWeight: '600' },
  modelId: { fontSize: 11, marginTop: 1 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  settingRowLabel: { fontSize: 14 },
  settingRowValue: { fontSize: 14, fontWeight: '500' },
  aboutText: { fontSize: 13 },

  // Tab Bar
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingBottom: Platform.OS === 'ios' ? 0 : 4 },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2 },
  tabLabel: { fontSize: 10, fontWeight: '500' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { width: '100%', maxWidth: 360, borderRadius: 16, padding: 20, borderWidth: 1, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalInput: { height: 48, borderRadius: 8, paddingHorizontal: 12, fontSize: 14, borderWidth: 1 },
  modalTextArea: { height: 100, textAlignVertical: 'top', paddingVertical: 10 },
  modalBtn: { height: 48, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  modalBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  modalModelOption: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 10, borderWidth: 1.5, gap: 10 },
});
