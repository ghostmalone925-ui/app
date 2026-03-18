import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { ModelOption, MODELS } from '../utils/types';

interface Props {
  selectedModel: ModelOption;
  onSelectModel: (m: ModelOption) => void;
}

export default function SettingsView({ selectedModel, onSelectModel }: Props) {
  const { colors, mode, toggleTheme } = useTheme();

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <View style={[s.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <Text style={[s.title, { color: colors.text }]}>Settings</Text>
        <Text style={[s.version, { color: colors.textMuted }]}>v2.0</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        {/* Theme */}
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.cardHeader}>
            <Ionicons name="color-palette-outline" size={18} color={colors.primary} />
            <Text style={[s.cardTitle, { color: colors.text }]}>Appearance</Text>
          </View>
          <TouchableOpacity testID="theme-toggle-btn" style={[s.themeToggle, { backgroundColor: colors.surfaceHighlight }]} onPress={toggleTheme}>
            <View style={[s.themeOpt, mode === 'dark' && { backgroundColor: colors.primary }]}>
              <Ionicons name="moon" size={16} color={mode === 'dark' ? '#fff' : colors.textMuted} />
              <Text style={[s.themeOptText, { color: mode === 'dark' ? '#fff' : colors.textMuted }]}>Dark</Text>
            </View>
            <View style={[s.themeOpt, mode === 'light' && { backgroundColor: colors.primary }]}>
              <Ionicons name="sunny" size={16} color={mode === 'light' ? '#fff' : colors.textMuted} />
              <Text style={[s.themeOptText, { color: mode === 'light' ? '#fff' : colors.textMuted }]}>Light</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* AI Model */}
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.cardHeader}>
            <Ionicons name="sparkles-outline" size={18} color={colors.secondary} />
            <Text style={[s.cardTitle, { color: colors.text }]}>Default AI Model</Text>
          </View>
          {MODELS.map(m => (
            <TouchableOpacity key={m.provider} testID={`model-option-${m.provider}`}
              style={[s.modelOpt, { borderColor: selectedModel.provider === m.provider ? m.color : colors.border, backgroundColor: selectedModel.provider === m.provider ? m.color + '10' : 'transparent' }]}
              onPress={() => onSelectModel(m)}>
              <View style={[s.modelDot, { backgroundColor: m.color }]} />
              <View style={s.modelInfo}>
                <Text style={[s.modelName, { color: colors.text }]}>{m.name}</Text>
                <Text style={[s.modelId, { color: colors.textMuted }]}>{m.model}</Text>
              </View>
              {selectedModel.provider === m.provider && <Ionicons name="checkmark-circle" size={20} color={m.color} />}
            </TouchableOpacity>
          ))}
        </View>

        {/* Editor Config */}
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.cardHeader}>
            <Ionicons name="code-slash" size={18} color={colors.accent} />
            <Text style={[s.cardTitle, { color: colors.text }]}>Editor</Text>
          </View>
          {[
            { label: 'Font', value: 'Menlo / monospace' },
            { label: 'Font Size', value: '13px' },
            { label: 'Tab Size', value: '2 spaces' },
            { label: 'Word Wrap', value: 'Off' },
            { label: 'Line Numbers', value: 'On' },
            { label: 'Syntax Highlighting', value: 'On' },
            { label: 'Bracket Matching', value: 'On' },
          ].map(item => (
            <View key={item.label} style={s.settingRow}>
              <Text style={[s.settingLabel, { color: colors.textMuted }]}>{item.label}</Text>
              <Text style={[s.settingValue, { color: colors.text }]}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Keyboard Shortcuts */}
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.cardHeader}>
            <Ionicons name="flash-outline" size={18} color={colors.warning} />
            <Text style={[s.cardTitle, { color: colors.text }]}>Quick Actions</Text>
          </View>
          {[
            { action: 'Command Palette', shortcut: 'Tap flash icon' },
            { action: 'Search Files', shortcut: 'Tap search icon' },
            { action: 'Run Code', shortcut: 'Tap play icon' },
            { action: 'Save File', shortcut: 'Tap save icon' },
            { action: 'Toggle Terminal', shortcut: 'Tap terminal icon' },
          ].map(item => (
            <View key={item.action} style={s.settingRow}>
              <Text style={[s.settingLabel, { color: colors.textMuted }]}>{item.action}</Text>
              <View style={[s.shortcutBadge, { backgroundColor: colors.surfaceHighlight }]}>
                <Text style={[s.shortcutText, { color: colors.text }]}>{item.shortcut}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* About */}
        <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.cardHeader}>
            <Ionicons name="information-circle-outline" size={18} color={colors.textMuted} />
            <Text style={[s.cardTitle, { color: colors.text }]}>About</Text>
          </View>
          <Text style={[s.aboutLine, { color: colors.text }]}>Antigravity IDE Clone v2.0</Text>
          <Text style={[s.aboutLine, { color: colors.textMuted }]}>AI-powered mobile code editor</Text>
          <Text style={[s.aboutLine, { color: colors.textMuted }]}>GPT-5.2 + Gemini 3 Flash + Claude Sonnet</Text>
          <Text style={[s.aboutLine, { color: colors.surfaceHighlight }]}>Built with Expo + FastAPI + MongoDB</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  title: { fontSize: 18, fontWeight: '700' },
  version: { fontSize: 12 },
  content: { padding: 12, gap: 12, paddingBottom: 24 },
  card: { borderRadius: 10, padding: 14, borderWidth: 1, gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  themeToggle: { flexDirection: 'row', borderRadius: 8, overflow: 'hidden' },
  themeOpt: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 6, borderRadius: 8 },
  themeOptText: { fontSize: 13, fontWeight: '500' },
  modelOpt: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 8, borderWidth: 1, gap: 10 },
  modelDot: { width: 8, height: 8, borderRadius: 4 },
  modelInfo: { flex: 1 },
  modelName: { fontSize: 14, fontWeight: '600' },
  modelId: { fontSize: 11, marginTop: 1 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  settingLabel: { fontSize: 13 },
  settingValue: { fontSize: 13, fontWeight: '500' },
  shortcutBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  shortcutText: { fontSize: 11, fontWeight: '500' },
  aboutLine: { fontSize: 13 },
});
