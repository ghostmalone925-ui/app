import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  ActivityIndicator, Modal, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import * as api from '../utils/api';
import { detectLanguage } from '../utils/languages';
import { FileItem, ProjectItem, ChatMsg, AgentItem, ArtifactItem, ModelOption, MODELS } from '../utils/types';
import CodeEditorView from '../components/CodeEditorView';
import AgentChatView from '../components/AgentChatView';
import ManagerView from '../components/ManagerView';
import SettingsView from '../components/SettingsView';
import CommandPalette from '../components/CommandPalette';

type TabType = 'editor' | 'agent' | 'manager' | 'settings';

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
  const [terminalOutput, setTerminalOutput] = useState<string[]>(['$ Welcome to Antigravity Terminal v2.0', '$ Ready for commands...']);
  const [terminalInput, setTerminalInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelOption>(MODELS[0]);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [artifacts, setArtifacts] = useState<ArtifactItem[]>([]);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [searchMatchCount, setSearchMatchCount] = useState(0);
  const [managerLoading, setManagerLoading] = useState(false);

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
      setExpandedFolders(new Set(f.filter((x: FileItem) => x.is_folder).map((x: FileItem) => x.path)));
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
    if (!openFiles.find(f => f.id === file.id)) setOpenFiles([...openFiles, file]);
    setActiveFile(file);
    setEditorContent(file.content);
    setHasUnsaved(false);
    setShowExplorer(false);
  };

  const selectOpenFile = (file: FileItem) => {
    setActiveFile(file);
    setEditorContent(file.content);
    setHasUnsaved(false);
  };

  const closeFile = (fileId: string) => {
    const remaining = openFiles.filter(f => f.id !== fileId);
    setOpenFiles(remaining);
    if (activeFile?.id === fileId) {
      if (remaining.length > 0) { selectOpenFile(remaining[remaining.length - 1]); }
      else { setActiveFile(null); setEditorContent(''); }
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
      addTerminalLine(`$ Saved ${activeFile.name} ✓`);
    } catch (e) { console.error(e); }
  };

  const addTerminalLine = (line: string) => setTerminalOutput(prev => [...prev, line]);

  const runCode = async () => {
    if (!activeFile || !editorContent.trim()) return;
    setShowTerminal(true);
    addTerminalLine(`\n$ Running ${activeFile.name}...`);
    try {
      const res = await api.executeCode(editorContent, activeFile.language);
      addTerminalLine(`${res.output}`);
      addTerminalLine(res.status === 'success' ? '$ Process exited with code 0' : '$ Process exited with error');
    } catch (e: any) {
      addTerminalLine(`$ Error: ${e.message}`);
    }
  };

  const handleTerminalCommand = () => {
    if (!terminalInput.trim()) return;
    addTerminalLine(`$ ${terminalInput}`);
    const cmd = terminalInput.trim().toLowerCase();
    if (cmd === 'clear') { setTerminalOutput([]); }
    else if (cmd === 'help') { addTerminalLine('Commands: clear, help, ls, pwd, date, echo <msg>'); }
    else if (cmd === 'ls') { addTerminalLine(files.filter(f => !f.is_folder).map(f => f.name).join('  ')); }
    else if (cmd === 'pwd') { addTerminalLine(activeProject?.name || '/'); }
    else if (cmd === 'date') { addTerminalLine(new Date().toLocaleString()); }
    else if (cmd.startsWith('echo ')) { addTerminalLine(cmd.slice(5)); }
    else { addTerminalLine(`command not found: ${cmd}`); }
    setTerminalInput('');
  };

  const createNewFile = async () => {
    if (!newFileName || !activeProject) return;
    try {
      const f = await api.createFile({
        project_id: activeProject.id, name: newFileName, path: `/${newFileName}`,
        content: '', language: detectLanguage(newFileName), is_folder: false, parent_path: '',
      });
      setFiles([...files, f]);
      openFile(f);
      setShowNewFile(false); setNewFileName('');
    } catch (e) { console.error(e); }
  };

  const createNewProject = async () => {
    if (!newProjectName) return;
    try {
      const p = await api.createProject(newProjectName, '');
      setProjects([...projects, p]);
      setActiveProject(p); setFiles([]); setOpenFiles([]); setActiveFile(null);
      setEditorContent(''); setShowNewProject(false); setNewProjectName('');
    } catch (e) { console.error(e); }
  };

  // Search
  useEffect(() => {
    if (searchQuery && editorContent) {
      const matches = editorContent.toLowerCase().split(searchQuery.toLowerCase()).length - 1;
      setSearchMatchCount(matches);
    } else { setSearchMatchCount(0); }
  }, [searchQuery, editorContent]);

  const replaceOne = () => {
    if (!searchQuery) return;
    const idx = editorContent.indexOf(searchQuery);
    if (idx >= 0) {
      const newContent = editorContent.slice(0, idx) + replaceText + editorContent.slice(idx + searchQuery.length);
      setEditorContent(newContent);
      setHasUnsaved(true);
    }
  };

  const replaceAll = () => {
    if (!searchQuery) return;
    const newContent = editorContent.split(searchQuery).join(replaceText);
    setEditorContent(newContent);
    setHasUnsaved(true);
  };

  // Chat
  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const msg = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', content: msg, model_provider: selectedModel.provider, model_name: selectedModel.name }]);
    setChatLoading(true);
    try {
      const res = await api.sendChat({
        message: msg, model_provider: selectedModel.provider, model_name: selectedModel.model,
        session_id: sessionId, project_id: activeProject?.id || '',
        file_context: activeFile ? editorContent : undefined,
      });
      setChatMessages(prev => [...prev, { id: `ai-${Date.now()}`, role: 'assistant', content: res.response, model_provider: res.model_provider, model_name: res.model_name }]);
    } catch (e: any) {
      setChatMessages(prev => [...prev, { id: `err-${Date.now()}`, role: 'assistant', content: `Error: ${e.message}`, model_provider: '', model_name: '' }]);
    } finally { setChatLoading(false); }
  };

  const applyCodeToEditor = (code: string) => {
    if (activeFile) {
      setEditorContent(code);
      setHasUnsaved(true);
      setActiveTab('editor');
      addTerminalLine(`$ Applied AI code to ${activeFile.name}`);
    }
  };

  const clearChatHistory = async () => {
    setChatMessages([]);
    try { await api.clearChat(sessionId); } catch (e) { console.error(e); }
  };

  // Agents
  const loadAgents = async () => {
    try {
      const [a, art] = await Promise.all([api.getAgents(), api.getArtifacts()]);
      setAgents(a); setArtifacts(art);
    } catch (e) { console.error(e); }
  };

  const createAgent = async (name: string, task: string) => {
    try {
      const a = await api.createAgent({
        name, task, model_provider: selectedModel.provider,
        model_name: selectedModel.model, project_id: activeProject?.id || '',
      });
      setAgents(prev => [...prev, a]);
    } catch (e) { console.error(e); }
  };

  const runAgent = async (id: string) => {
    setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'running', progress: 10 } : a));
    try {
      const res = await api.runAgent(id);
      setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'completed', progress: 100, output: res.output } : a));
      loadAgents(); // refresh artifacts
    } catch (e: any) {
      setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'error', output: e.message } : a));
    }
  };

  const deleteAgent = async (id: string) => {
    await api.deleteAgent(id);
    setAgents(prev => prev.filter(a => a.id !== id));
    setArtifacts(prev => prev.filter(a => a.agent_id !== id));
  };

  const addComment = async (artifactId: string, text: string) => {
    try {
      const comment = await api.addComment(artifactId, text);
      setArtifacts(prev => prev.map(a =>
        a.id === artifactId ? { ...a, comments: [...(a.comments || []), comment] } : a
      ));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { if (activeTab === 'manager') loadAgents(); }, [activeTab]);

  // Command Palette actions
  const handlePaletteAction = (action: string) => {
    switch (action) {
      case 'toggle-theme': toggleTheme(); break;
      case 'toggle-terminal': setShowTerminal(!showTerminal); break;
      case 'toggle-explorer': setShowExplorer(!showExplorer); break;
      case 'new-file': setShowNewFile(true); break;
      case 'save-file': saveFile(); break;
      case 'run-code': runCode(); break;
      case 'search-files': setSearchVisible(true); setActiveTab('editor'); break;
      case 'tab-editor': setActiveTab('editor'); break;
      case 'tab-agent': setActiveTab('agent'); break;
      case 'tab-manager': setActiveTab('manager'); break;
      case 'tab-settings': setActiveTab('settings'); break;
    }
  };

  // File tree render
  const renderFileTree = (parentPath: string = '', depth: number = 0) => {
    const items = files.filter(f => f.parent_path === parentPath);
    const folders = items.filter(f => f.is_folder).sort((a, b) => a.name.localeCompare(b.name));
    const fileItems = items.filter(f => !f.is_folder).sort((a, b) => a.name.localeCompare(b.name));
    return [...folders, ...fileItems].map(item => (
      <View key={item.id}>
        <TouchableOpacity testID={`file-item-${item.name}`}
          style={[s.fileItem, { paddingLeft: 12 + depth * 16 }, activeFile?.id === item.id && { backgroundColor: colors.surfaceHighlight }]}
          onPress={() => openFile(item)}>
          <Ionicons name={item.is_folder ? (expandedFolders.has(item.path) ? 'folder-open' : 'folder') : 'document-text-outline'}
            size={15} color={item.is_folder ? colors.warning : colors.textMuted} />
          <Text style={[s.fileName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
        </TouchableOpacity>
        {item.is_folder && expandedFolders.has(item.path) && renderFileTree(item.path, depth + 1)}
      </View>
    ));
  };

  if (loading) {
    return (
      <SafeAreaView style={[s.flex1, { backgroundColor: colors.background }]}>
        <View style={s.loadingView}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[s.loadingText, { color: colors.textMuted }]}>Loading Antigravity...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.flex1, { backgroundColor: colors.background }]} testID="main-container">
      <View style={s.flex1}>
        {/* Editor Tab */}
        {activeTab === 'editor' && (
          <View style={s.flex1}>
            <View style={s.editorLayout}>
              {/* File Explorer */}
              {showExplorer && (
                <View style={[s.explorer, { backgroundColor: colors.surface, borderRightColor: colors.border }]}>
                  <View style={[s.explorerHeader, { borderBottomColor: colors.border }]}>
                    <Text style={[s.explorerTitle, { color: colors.textMuted }]}>EXPLORER</Text>
                    <View style={s.explorerActions}>
                      <TouchableOpacity testID="new-project-btn" onPress={() => setShowNewProject(true)}>
                        <Ionicons name="add-circle-outline" size={16} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {projects.length > 1 && (
                    <ScrollView horizontal style={s.projectTabs} showsHorizontalScrollIndicator={false}>
                      {projects.map(p => (
                        <TouchableOpacity key={p.id} testID={`project-tab-${p.name}`}
                          style={[s.projectTab, p.id === activeProject?.id && { backgroundColor: colors.surfaceHighlight, borderColor: colors.primary }]}
                          onPress={() => { setActiveProject(p); loadFiles(p.id); setOpenFiles([]); setActiveFile(null); }}>
                          <Text style={[s.projectTabText, { color: p.id === activeProject?.id ? colors.text : colors.textMuted }]} numberOfLines={1}>{p.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                  <ScrollView style={s.flex1}>{renderFileTree()}</ScrollView>
                </View>
              )}
              {/* Editor */}
              <View style={s.flex1}>
                <CodeEditorView
                  activeFile={activeFile}
                  editorContent={editorContent}
                  onContentChange={(t) => { setEditorContent(t); setHasUnsaved(true); }}
                  hasUnsaved={hasUnsaved}
                  onSave={saveFile}
                  openFiles={openFiles}
                  onSelectFile={selectOpenFile}
                  onCloseFile={closeFile}
                  onToggleExplorer={() => setShowExplorer(!showExplorer)}
                  onToggleTerminal={() => setShowTerminal(!showTerminal)}
                  onNewFile={() => setShowNewFile(true)}
                  onRunCode={runCode}
                  onOpenSearch={() => setSearchVisible(!searchVisible)}
                  onOpenPalette={() => setShowPalette(true)}
                  projectName={activeProject?.name || 'Antigravity'}
                  searchQuery={searchQuery}
                  onSearchQueryChange={setSearchQuery}
                  searchVisible={searchVisible}
                  onToggleSearch={() => setSearchVisible(!searchVisible)}
                  replaceText={replaceText}
                  onReplaceTextChange={setReplaceText}
                  onReplaceOne={replaceOne}
                  onReplaceAll={replaceAll}
                  searchMatchCount={searchMatchCount}
                />
              </View>
            </View>
            {/* Terminal */}
            {showTerminal && (
              <View style={[s.terminal, { backgroundColor: colors.terminalBg, borderTopColor: colors.border }]}>
                <View style={[s.terminalHeader, { borderBottomColor: colors.border }]}>
                  <View style={s.terminalHeaderLeft}>
                    <View style={[s.terminalDot, { backgroundColor: colors.error }]} />
                    <View style={[s.terminalDot, { backgroundColor: colors.warning }]} />
                    <View style={[s.terminalDot, { backgroundColor: colors.accent }]} />
                    <Text style={[s.terminalTitle, { color: colors.textMuted }]}>TERMINAL</Text>
                  </View>
                  <TouchableOpacity testID="close-terminal-btn" onPress={() => setShowTerminal(false)}>
                    <Ionicons name="close" size={16} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
                <ScrollView style={s.terminalScroll}>
                  {terminalOutput.map((line, i) => (
                    <Text key={i} style={[s.terminalText, { color: line.includes('Error') || line.includes('error') ? colors.error : line.includes('✓') ? colors.accent : colors.terminalText }]}>{line}</Text>
                  ))}
                </ScrollView>
                <View style={[s.terminalInputRow, { borderTopColor: colors.border }]}>
                  <Text style={[s.terminalPrompt, { color: colors.accent }]}>$</Text>
                  <TextInput testID="terminal-input"
                    style={[s.terminalInputField, { color: colors.terminalText }]}
                    placeholder="Type command..." placeholderTextColor={colors.textMuted}
                    value={terminalInput} onChangeText={setTerminalInput}
                    onSubmitEditing={handleTerminalCommand}
                    returnKeyType="send" autoCapitalize="none" autoCorrect={false} />
                </View>
              </View>
            )}
          </View>
        )}

        {activeTab === 'agent' && (
          <AgentChatView
            messages={chatMessages} input={chatInput} onInputChange={setChatInput}
            onSend={sendMessage} loading={chatLoading} selectedModel={selectedModel}
            onModelPress={() => setShowModelPicker(true)}
            activeFileName={activeFile?.name || null}
            onApplyCode={applyCodeToEditor}
            onClearChat={clearChatHistory}
          />
        )}

        {activeTab === 'manager' && (
          <ManagerView
            agents={agents} artifacts={artifacts}
            onCreateAgent={createAgent} onRunAgent={runAgent}
            onDeleteAgent={deleteAgent} onAddComment={addComment}
            selectedModel={selectedModel} loading={managerLoading}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView selectedModel={selectedModel} onSelectModel={setSelectedModel} />
        )}
      </View>

      {/* Bottom Tab Bar */}
      <View style={[s.tabBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        {([
          { key: 'editor' as TabType, icon: 'code-slash' as const, label: 'Editor' },
          { key: 'agent' as TabType, icon: 'sparkles-outline' as const, label: 'Agent' },
          { key: 'manager' as TabType, icon: 'git-branch-outline' as const, label: 'Manager' },
          { key: 'settings' as TabType, icon: 'settings-outline' as const, label: 'Settings' },
        ]).map(tab => (
          <TouchableOpacity key={tab.key} testID={`tab-${tab.key}`} style={s.tabItem} onPress={() => setActiveTab(tab.key)}>
            <Ionicons name={tab.icon} size={22} color={activeTab === tab.key ? colors.primary : colors.textMuted} />
            <Text style={[s.tabLabel, { color: activeTab === tab.key ? colors.primary : colors.textMuted }]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Modals */}
      <CommandPalette visible={showPalette} onClose={() => setShowPalette(false)}
        files={files} onOpenFile={openFile} onAction={handlePaletteAction} />

      {/* Model Picker */}
      <Modal visible={showModelPicker} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowModelPicker(false)}>
          <View style={[s.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Select AI Model</Text>
            {MODELS.map(m => (
              <TouchableOpacity key={m.provider} testID={`modal-model-${m.provider}`}
                style={[s.modalModelOpt, { borderColor: selectedModel.provider === m.provider ? m.color : colors.border, backgroundColor: selectedModel.provider === m.provider ? m.color + '10' : 'transparent' }]}
                onPress={() => { setSelectedModel(m); setShowModelPicker(false); }}>
                <View style={[s.modelDot, { backgroundColor: m.color }]} />
                <View style={s.flex1}>
                  <Text style={[s.modelName, { color: colors.text }]}>{m.name}</Text>
                  <Text style={[s.modelId, { color: colors.textMuted }]}>{m.model}</Text>
                </View>
                {selectedModel.provider === m.provider && <Ionicons name="checkmark-circle" size={20} color={m.color} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* New File Modal */}
      <Modal visible={showNewFile} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowNewFile(false)}>
          <View style={[s.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>New File</Text>
            <TextInput testID="new-file-input" style={[s.modalInput, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="filename.js" placeholderTextColor={colors.textMuted} value={newFileName} onChangeText={setNewFileName} autoFocus />
            <TouchableOpacity testID="create-file-confirm-btn" style={[s.modalBtn, { backgroundColor: colors.primary }]} onPress={createNewFile}>
              <Text style={s.modalBtnText}>Create</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* New Project Modal */}
      <Modal visible={showNewProject} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowNewProject(false)}>
          <View style={[s.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>New Project</Text>
            <TextInput testID="new-project-input" style={[s.modalInput, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="Project name" placeholderTextColor={colors.textMuted} value={newProjectName} onChangeText={setNewProjectName} autoFocus />
            <TouchableOpacity testID="create-project-confirm-btn" style={[s.modalBtn, { backgroundColor: colors.primary }]} onPress={createNewProject}>
              <Text style={s.modalBtnText}>Create Project</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex1: { flex: 1 },
  loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  loadingText: { fontSize: 16, marginTop: 8 },

  editorLayout: { flex: 1, flexDirection: 'row' },

  // Explorer
  explorer: { width: 240, borderRightWidth: 1 },
  explorerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderBottomWidth: 1 },
  explorerTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  explorerActions: { flexDirection: 'row', gap: 8 },
  projectTabs: { maxHeight: 32, paddingHorizontal: 6, paddingVertical: 4 },
  projectTab: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 4, borderWidth: 1, borderColor: 'transparent', marginRight: 4 },
  projectTabText: { fontSize: 11 },
  fileItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10, gap: 7 },
  fileName: { fontSize: 12, flex: 1 },

  // Terminal
  terminal: { height: 180, borderTopWidth: 1 },
  terminalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1 },
  terminalHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  terminalDot: { width: 10, height: 10, borderRadius: 5 },
  terminalTitle: { fontSize: 10, fontWeight: '700', letterSpacing: 1, marginLeft: 6 },
  terminalScroll: { flex: 1, padding: 8 },
  terminalText: { fontSize: 12, lineHeight: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  terminalInputRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderTopWidth: 1, gap: 6 },
  terminalPrompt: { fontSize: 13, fontWeight: '700', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  terminalInputField: { flex: 1, height: 30, fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },

  // Tab Bar
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingBottom: Platform.OS === 'ios' ? 0 : 4 },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 8, gap: 2 },
  tabLabel: { fontSize: 10, fontWeight: '500' },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { width: '100%', maxWidth: 360, borderRadius: 14, padding: 18, borderWidth: 1, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  modalInput: { height: 44, borderRadius: 8, paddingHorizontal: 12, fontSize: 14, borderWidth: 1 },
  modalBtn: { height: 44, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  modalBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  modalModelOpt: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1.5, gap: 10 },
  modelDot: { width: 8, height: 8, borderRadius: 4 },
  modelName: { fontSize: 14, fontWeight: '600' },
  modelId: { fontSize: 11 },
});
