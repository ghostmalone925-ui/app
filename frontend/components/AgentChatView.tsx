import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput,
  ActivityIndicator, KeyboardAvoidingView, Platform, Clipboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { ChatMsg, ModelOption, MODELS } from '../utils/types';

interface Props {
  messages: ChatMsg[];
  input: string;
  onInputChange: (text: string) => void;
  onSend: () => void;
  loading: boolean;
  selectedModel: ModelOption;
  onModelPress: () => void;
  activeFileName: string | null;
  onApplyCode: (code: string) => void;
  onClearChat: () => void;
}

function parseCodeBlocks(content: string): { type: 'text' | 'code'; content: string; lang?: string }[] {
  const parts: { type: 'text' | 'code'; content: string; lang?: string }[] = [];
  const regex = /```(\w*)\n?([\s\S]*?)```/g;
  let lastIdx = 0;
  let match;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ type: 'text', content: content.slice(lastIdx, match.index) });
    }
    parts.push({ type: 'code', content: match[2].trim(), lang: match[1] || 'code' });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < content.length) {
    parts.push({ type: 'text', content: content.slice(lastIdx) });
  }
  return parts.length === 0 ? [{ type: 'text', content }] : parts;
}

export default function AgentChatView({
  messages, input, onInputChange, onSend, loading, selectedModel,
  onModelPress, activeFileName, onApplyCode, onClearChat,
}: Props) {
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages.length, loading]);

  const getModelColor = (provider: string) => MODELS.find(m => m.provider === provider)?.color || colors.primary;

  const handleCopy = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
  };

  const renderMessage = (msg: ChatMsg) => {
    const isUser = msg.role === 'user';
    if (isUser) {
      return (
        <View key={msg.id} style={[s.bubble, s.userBubble, { backgroundColor: colors.primary }]}>
          <Text style={[s.chatText, { color: '#fff' }]} selectable>{msg.content}</Text>
        </View>
      );
    }

    const parts = parseCodeBlocks(msg.content);
    return (
      <View key={msg.id} style={[s.bubble, s.aiBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={s.bubbleHeader}>
          <View style={[s.modelDot, { backgroundColor: getModelColor(msg.model_provider) }]} />
          <Text style={[s.bubbleModelText, { color: colors.textMuted }]}>{msg.model_name || 'AI'}</Text>
        </View>
        {parts.map((part, i) => {
          if (part.type === 'code') {
            return (
              <View key={i} style={[s.codeBlock, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <View style={[s.codeBlockHeader, { borderBottomColor: colors.border }]}>
                  <Text style={[s.codeBlockLang, { color: colors.textMuted }]}>{part.lang}</Text>
                  <View style={s.codeBlockActions}>
                    <TouchableOpacity testID={`copy-code-${i}`} onPress={() => handleCopy(part.content)} style={s.codeActionBtn}>
                      <Ionicons name="copy-outline" size={14} color={colors.textMuted} />
                      <Text style={[s.codeActionText, { color: colors.textMuted }]}>Copy</Text>
                    </TouchableOpacity>
                    {activeFileName && (
                      <TouchableOpacity testID={`apply-code-${i}`} onPress={() => onApplyCode(part.content)} style={[s.codeActionBtn, { backgroundColor: colors.primary + '20' }]}>
                        <Ionicons name="arrow-forward" size={14} color={colors.primary} />
                        <Text style={[s.codeActionText, { color: colors.primary }]}>Apply</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <Text style={[s.codeText, { color: colors.accent }]} selectable>{part.content}</Text>
                </ScrollView>
              </View>
            );
          }
          return <Text key={i} style={[s.chatText, { color: colors.text }]} selectable>{part.content}</Text>;
        })}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={s.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={90}>
      <View style={[s.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[s.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={s.headerLeft}>
            <Text style={[s.title, { color: colors.text }]}>AI Agent</Text>
            <Text style={[s.subtitle, { color: colors.textMuted }]}>
              {activeFileName ? `Context: ${activeFileName}` : 'No file context'}
            </Text>
          </View>
          <View style={s.headerRight}>
            {messages.length > 0 && (
              <TouchableOpacity testID="clear-chat-btn" onPress={onClearChat} style={[s.clearBtn, { borderColor: colors.border }]}>
                <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
              </TouchableOpacity>
            )}
            <TouchableOpacity testID="model-picker-btn" onPress={onModelPress}
              style={[s.modelBadge, { backgroundColor: getModelColor(selectedModel.provider) + '15', borderColor: getModelColor(selectedModel.provider) }]}>
              <View style={[s.modelDot, { backgroundColor: getModelColor(selectedModel.provider) }]} />
              <Text style={[s.modelBadgeText, { color: getModelColor(selectedModel.provider) }]}>{selectedModel.name}</Text>
              <Ionicons name="chevron-down" size={12} color={getModelColor(selectedModel.provider)} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Messages */}
        <ScrollView ref={scrollRef} style={s.msgList} contentContainerStyle={s.msgContent}>
          {messages.length === 0 && (
            <View style={s.empty}>
              <View style={[s.emptyIcon, { backgroundColor: colors.surfaceHighlight }]}>
                <Ionicons name="sparkles" size={32} color={colors.primary} />
              </View>
              <Text style={[s.emptyTitle, { color: colors.text }]}>AI Coding Assistant</Text>
              <Text style={[s.emptyDesc, { color: colors.textMuted }]}>Ask questions, debug code, or get suggestions</Text>
              <View style={s.suggestions}>
                {['Explain this code', 'Find bugs', 'Add tests', 'Refactor', 'Optimize performance', 'Add comments'].map(s2 => (
                  <TouchableOpacity key={s2} testID={`suggestion-${s2.replace(/ /g, '-')}`}
                    style={[s.suggestion, { backgroundColor: colors.surfaceHighlight, borderColor: colors.border }]}
                    onPress={() => onInputChange(s2)}>
                    <Text style={[s.suggestionText, { color: colors.text }]}>{s2}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
          {messages.map(renderMessage)}
          {loading && (
            <View style={[s.bubble, s.aiBubble, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={s.thinkingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[s.thinkingText, { color: colors.textMuted }]}>Thinking...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={[s.inputBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          <TextInput testID="chat-input" style={[s.inputField, { backgroundColor: colors.surfaceHighlight, color: colors.text }]}
            placeholder="Ask the AI agent..." placeholderTextColor={colors.textMuted}
            value={input} onChangeText={onInputChange} multiline maxLength={4000} />
          <TouchableOpacity testID="send-chat-btn" onPress={onSend}
            style={[s.sendBtn, { backgroundColor: input.trim() ? colors.primary : colors.surfaceHighlight }]}
            disabled={!input.trim() || loading}>
            <Ionicons name="send" size={16} color={input.trim() ? '#fff' : colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  headerLeft: {},
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 11, marginTop: 1 },
  clearBtn: { padding: 6, borderRadius: 6, borderWidth: 1 },
  modelBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 16, borderWidth: 1, gap: 5 },
  modelDot: { width: 7, height: 7, borderRadius: 4 },
  modelBadgeText: { fontSize: 11, fontWeight: '600' },
  msgList: { flex: 1 },
  msgContent: { padding: 12, gap: 10, paddingBottom: 8 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptyDesc: { fontSize: 13 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20, justifyContent: 'center', paddingHorizontal: 16 },
  suggestion: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  suggestionText: { fontSize: 12 },
  bubble: { padding: 12, borderRadius: 12, borderWidth: 1, maxWidth: '88%' },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4, borderColor: 'transparent' },
  aiBubble: { alignSelf: 'flex-start', borderBottomLeftRadius: 4 },
  bubbleHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  bubbleModelText: { fontSize: 10, fontWeight: '600' },
  chatText: { fontSize: 14, lineHeight: 21 },
  codeBlock: { marginVertical: 8, borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  codeBlockHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderBottomWidth: 1 },
  codeBlockLang: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  codeBlockActions: { flexDirection: 'row', gap: 6 },
  codeActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  codeActionText: { fontSize: 10, fontWeight: '600' },
  codeText: { fontSize: 12, lineHeight: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', padding: 10 },
  thinkingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thinkingText: { fontSize: 13 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 8, gap: 8, borderTopWidth: 1 },
  inputField: { flex: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, maxHeight: 100, minHeight: 38 },
  sendBtn: { width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' },
});
