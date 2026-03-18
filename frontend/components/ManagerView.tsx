import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  ActivityIndicator, Platform, Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { AgentItem, ArtifactItem, ModelOption, MODELS } from '../utils/types';

interface Props {
  agents: AgentItem[];
  artifacts: ArtifactItem[];
  onCreateAgent: (name: string, task: string) => void;
  onRunAgent: (id: string) => void;
  onDeleteAgent: (id: string) => void;
  onAddComment: (artifactId: string, text: string) => void;
  selectedModel: ModelOption;
  loading: boolean;
}

export default function ManagerView({ agents, artifacts, onCreateAgent, onRunAgent, onDeleteAgent, onAddComment, selectedModel, loading }: Props) {
  const { colors } = useTheme();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [task, setTask] = useState('');
  const [activeTab, setActiveTab] = useState<'agents' | 'artifacts'>('agents');
  const [commentText, setCommentText] = useState('');
  const [commentTarget, setCommentTarget] = useState<string | null>(null);
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);

  const handleCreate = () => {
    if (name.trim() && task.trim()) {
      onCreateAgent(name.trim(), task.trim());
      setName(''); setTask(''); setShowNew(false);
    }
  };

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[s.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View>
          <Text style={[s.title, { color: colors.text }]}>Manager</Text>
          <Text style={[s.subtitle, { color: colors.textMuted }]}>Orchestrate AI agents</Text>
        </View>
        <TouchableOpacity testID="new-agent-btn" onPress={() => setShowNew(true)} style={[s.newBtn, { backgroundColor: colors.primary }]}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={s.newBtnText}>Spawn Agent</Text>
        </TouchableOpacity>
      </View>

      {/* Tab Toggle */}
      <View style={[s.tabToggle, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        {(['agents', 'artifacts'] as const).map(t => (
          <TouchableOpacity key={t} testID={`manager-tab-${t}`}
            style={[s.tabToggleItem, activeTab === t && { borderBottomColor: colors.primary }]}
            onPress={() => setActiveTab(t)}>
            <Ionicons name={t === 'agents' ? 'git-branch-outline' : 'layers-outline'} size={16} color={activeTab === t ? colors.primary : colors.textMuted} />
            <Text style={[s.tabToggleText, { color: activeTab === t ? colors.primary : colors.textMuted }]}>{t === 'agents' ? `Agents (${agents.length})` : `Artifacts (${artifacts.length})`}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={s.content} contentContainerStyle={s.contentInner}>
        {activeTab === 'agents' ? (
          <>
            {agents.length === 0 ? (
              <View style={s.empty}>
                <View style={[s.emptyIcon, { backgroundColor: colors.surfaceHighlight }]}>
                  <Ionicons name="git-branch-outline" size={32} color={colors.primary} />
                </View>
                <Text style={[s.emptyTitle, { color: colors.text }]}>No agents yet</Text>
                <Text style={[s.emptyDesc, { color: colors.textMuted }]}>Spawn an agent to automate coding tasks</Text>
              </View>
            ) : (
              agents.map(agent => (
                <View key={agent.id} style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <TouchableOpacity style={s.cardHeader} onPress={() => setExpandedAgent(expandedAgent === agent.id ? null : agent.id)}>
                    <View style={s.cardInfo}>
                      <View style={[s.statusDot, {
                        backgroundColor: agent.status === 'completed' ? colors.accent : agent.status === 'running' ? colors.warning : agent.status === 'error' ? colors.error : colors.textMuted
                      }]} />
                      <Text style={[s.cardName, { color: colors.text }]}>{agent.name}</Text>
                    </View>
                    <View style={s.cardMeta}>
                      <Text style={[s.statusText, { color: agent.status === 'completed' ? colors.accent : agent.status === 'error' ? colors.error : colors.textMuted }]}>{agent.status}</Text>
                      <Ionicons name={expandedAgent === agent.id ? 'chevron-up' : 'chevron-down'} size={16} color={colors.textMuted} />
                    </View>
                  </TouchableOpacity>
                  <Text style={[s.taskText, { color: colors.textMuted }]} numberOfLines={2}>{agent.task}</Text>
                  {agent.status === 'running' && (
                    <View style={[s.progressBar, { backgroundColor: colors.surfaceHighlight }]}>
                      <View style={[s.progressFill, { width: `${agent.progress}%`, backgroundColor: colors.primary }]} />
                    </View>
                  )}
                  {expandedAgent === agent.id && agent.output ? (
                    <View style={[s.outputBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                      <ScrollView style={s.outputScroll} nestedScrollEnabled>
                        <Text style={[s.outputText, { color: colors.text }]} selectable>{agent.output}</Text>
                      </ScrollView>
                    </View>
                  ) : null}
                  <View style={s.cardActions}>
                    {(agent.status === 'idle' || agent.status === 'error') && (
                      <TouchableOpacity testID={`run-agent-${agent.id}`} onPress={() => onRunAgent(agent.id)}
                        style={[s.actionBtn, { backgroundColor: colors.accent }]}>
                        <Ionicons name="play" size={14} color="#fff" />
                        <Text style={s.actionText}>Run</Text>
                      </TouchableOpacity>
                    )}
                    {agent.status === 'running' && <ActivityIndicator size="small" color={colors.primary} />}
                    <TouchableOpacity testID={`delete-agent-${agent.id}`} onPress={() => onDeleteAgent(agent.id)}
                      style={[s.actionBtn, { backgroundColor: colors.error + '15' }]}>
                      <Ionicons name="trash-outline" size={14} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        ) : (
          <>
            {artifacts.length === 0 ? (
              <View style={s.empty}>
                <View style={[s.emptyIcon, { backgroundColor: colors.surfaceHighlight }]}>
                  <Ionicons name="layers-outline" size={32} color={colors.secondary} />
                </View>
                <Text style={[s.emptyTitle, { color: colors.text }]}>No artifacts yet</Text>
                <Text style={[s.emptyDesc, { color: colors.textMuted }]}>Run agents to generate artifacts</Text>
              </View>
            ) : (
              artifacts.map(artifact => (
                <View key={artifact.id} style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={s.artifactHeader}>
                    <Ionicons name={artifact.type === 'plan' ? 'document-text' : artifact.type === 'code' ? 'code-slash' : 'image'} size={18} color={colors.secondary} />
                    <Text style={[s.cardName, { color: colors.text, flex: 1 }]}>{artifact.title}</Text>
                    <View style={[s.typeBadge, { backgroundColor: colors.secondary + '15' }]}>
                      <Text style={[s.typeText, { color: colors.secondary }]}>{artifact.type}</Text>
                    </View>
                  </View>
                  <View style={[s.outputBox, { backgroundColor: colors.background, borderColor: colors.border, maxHeight: 150 }]}>
                    <ScrollView nestedScrollEnabled>
                      <Text style={[s.outputText, { color: colors.text }]} selectable>{artifact.content}</Text>
                    </ScrollView>
                  </View>
                  {/* Comments */}
                  {artifact.comments && artifact.comments.length > 0 && (
                    <View style={s.commentsSection}>
                      {artifact.comments.map(c => (
                        <View key={c.id} style={[s.comment, { backgroundColor: colors.surfaceHighlight }]}>
                          <Text style={[s.commentAuthor, { color: colors.primary }]}>{c.author}</Text>
                          <Text style={[s.commentText, { color: colors.text }]}>{c.text}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {/* Add Comment */}
                  <View style={s.commentInput}>
                    <TextInput testID={`comment-input-${artifact.id}`}
                      style={[s.commentField, { backgroundColor: colors.surfaceHighlight, color: colors.text }]}
                      placeholder="Add feedback..." placeholderTextColor={colors.textMuted}
                      value={commentTarget === artifact.id ? commentText : ''}
                      onChangeText={t => { setCommentTarget(artifact.id); setCommentText(t); }}
                      onFocus={() => setCommentTarget(artifact.id)} />
                    <TouchableOpacity testID={`send-comment-${artifact.id}`}
                      onPress={() => { if (commentText.trim() && commentTarget === artifact.id) { onAddComment(artifact.id, commentText); setCommentText(''); setCommentTarget(null); } }}
                      style={[s.commentSend, { backgroundColor: colors.primary }]}>
                      <Ionicons name="send" size={12} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* New Agent Modal */}
      <Modal visible={showNew} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowNew(false)}>
          <View style={[s.modal, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Spawn New Agent</Text>
            <Text style={[s.modalLabel, { color: colors.textMuted }]}>Agent Name</Text>
            <TextInput testID="new-agent-name-input" style={[s.modalInput, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="e.g. Code Reviewer" placeholderTextColor={colors.textMuted} value={name} onChangeText={setName} />
            <Text style={[s.modalLabel, { color: colors.textMuted }]}>Task Description</Text>
            <TextInput testID="new-agent-task-input"
              style={[s.modalInput, s.modalTextArea, { backgroundColor: colors.surfaceHighlight, color: colors.text, borderColor: colors.border }]}
              placeholder="Describe what this agent should do..." placeholderTextColor={colors.textMuted}
              value={task} onChangeText={setTask} multiline />
            <View style={s.modalModelInfo}>
              <View style={[s.modelDot, { backgroundColor: selectedModel.color }]} />
              <Text style={[s.modalModelText, { color: colors.textMuted }]}>Using {selectedModel.name}</Text>
            </View>
            <TouchableOpacity testID="create-agent-confirm-btn" style={[s.modalBtn, { backgroundColor: colors.primary }]} onPress={handleCreate}>
              <Ionicons name="flash" size={16} color="#fff" />
              <Text style={s.modalBtnText}>Spawn Agent</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 11, marginTop: 1 },
  newBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, gap: 5 },
  newBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  tabToggle: { flexDirection: 'row', borderBottomWidth: 1 },
  tabToggleItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabToggleText: { fontSize: 13, fontWeight: '600' },
  content: { flex: 1 },
  contentInner: { padding: 12, gap: 10 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyDesc: { fontSize: 13 },
  card: { borderRadius: 10, padding: 12, borderWidth: 1, gap: 8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  cardName: { fontSize: 15, fontWeight: '600' },
  statusText: { fontSize: 11, textTransform: 'capitalize' },
  taskText: { fontSize: 12 },
  progressBar: { height: 3, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  outputBox: { borderRadius: 8, padding: 10, borderWidth: 1, maxHeight: 200 },
  outputScroll: { maxHeight: 180 },
  outputText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', lineHeight: 16 },
  cardActions: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end' },
  actionBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6, gap: 4 },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  // Artifacts
  artifactHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  typeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  commentsSection: { gap: 4 },
  comment: { padding: 8, borderRadius: 6, gap: 2 },
  commentAuthor: { fontSize: 11, fontWeight: '600' },
  commentText: { fontSize: 12 },
  commentInput: { flexDirection: 'row', gap: 6 },
  commentField: { flex: 1, height: 32, borderRadius: 6, paddingHorizontal: 10, fontSize: 12 },
  commentSend: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  modelDot: { width: 7, height: 7, borderRadius: 4 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  modal: { borderRadius: 16, padding: 20, borderWidth: 1, gap: 10 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalLabel: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  modalInput: { height: 44, borderRadius: 8, paddingHorizontal: 12, fontSize: 14, borderWidth: 1 },
  modalTextArea: { height: 90, textAlignVertical: 'top', paddingVertical: 10 },
  modalModelInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modalModelText: { fontSize: 12 },
  modalBtn: { height: 44, borderRadius: 8, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 4 },
  modalBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
