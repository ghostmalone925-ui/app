import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, Modal, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { FileItem } from '../utils/types';

interface Action {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  category: 'file' | 'action' | 'navigation';
  fileItem?: FileItem;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  files: FileItem[];
  onOpenFile: (file: FileItem) => void;
  onAction: (action: string) => void;
}

export default function CommandPalette({ visible, onClose, files, onOpenFile, onAction }: Props) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (visible) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [visible]);

  const staticActions: Action[] = [
    { id: 'toggle-theme', label: 'Toggle Dark/Light Theme', icon: 'color-palette-outline', category: 'action' },
    { id: 'toggle-terminal', label: 'Toggle Terminal', icon: 'terminal-outline', category: 'action' },
    { id: 'toggle-explorer', label: 'Toggle File Explorer', icon: 'folder-outline', category: 'action' },
    { id: 'new-file', label: 'New File', icon: 'add-circle-outline', category: 'action' },
    { id: 'save-file', label: 'Save Current File', icon: 'save-outline', category: 'action' },
    { id: 'run-code', label: 'Run Current File', icon: 'play', category: 'action' },
    { id: 'search-files', label: 'Search in Files', icon: 'search', category: 'action' },
    { id: 'tab-editor', label: 'Go to Editor', icon: 'code-slash', category: 'navigation' },
    { id: 'tab-agent', label: 'Go to AI Agent', icon: 'sparkles-outline', category: 'navigation' },
    { id: 'tab-manager', label: 'Go to Manager', icon: 'git-branch-outline', category: 'navigation' },
    { id: 'tab-settings', label: 'Go to Settings', icon: 'settings-outline', category: 'navigation' },
  ];

  const fileActions: Action[] = files
    .filter(f => !f.is_folder)
    .map(f => ({
      id: `file-${f.id}`,
      label: f.name,
      icon: 'document-text-outline' as const,
      category: 'file' as const,
      fileItem: f,
    }));

  const allActions = [...fileActions, ...staticActions];
  const q = query.toLowerCase();
  const filtered = q ? allActions.filter(a => a.label.toLowerCase().includes(q)) : allActions;

  const handleSelect = (action: Action) => {
    if (action.fileItem) {
      onOpenFile(action.fileItem);
    } else {
      onAction(action.id);
    }
    onClose();
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'file': return 'FILES';
      case 'action': return 'ACTIONS';
      case 'navigation': return 'NAVIGATION';
      default: return '';
    }
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'file': return colors.warning;
      case 'action': return colors.primary;
      case 'navigation': return colors.accent;
      default: return colors.textMuted;
    }
  };

  // Group by category
  const grouped: { category: string; items: Action[] }[] = [];
  const cats = ['file', 'action', 'navigation'];
  cats.forEach(cat => {
    const items = filtered.filter(a => a.category === cat);
    if (items.length > 0) grouped.push({ category: cat, items });
  });

  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onClose}>
        <View style={[s.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Search Input */}
          <View style={[s.inputRow, { borderBottomColor: colors.border }]}>
            <Ionicons name="flash" size={16} color={colors.primary} />
            <TextInput ref={inputRef} testID="command-palette-input"
              style={[s.input, { color: colors.text }]}
              placeholder="Type a command or file name..."
              placeholderTextColor={colors.textMuted}
              value={query} onChangeText={setQuery}
              autoFocus
            />
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Results */}
          <FlatList
            data={grouped}
            keyExtractor={item => item.category}
            style={s.list}
            renderItem={({ item: group }) => (
              <View>
                <Text style={[s.categoryLabel, { color: getCategoryColor(group.category) }]}>{getCategoryLabel(group.category)}</Text>
                {group.items.map(action => (
                  <TouchableOpacity key={action.id} testID={`palette-${action.id}`}
                    style={[s.resultItem, { backgroundColor: 'transparent' }]}
                    onPress={() => handleSelect(action)}
                    activeOpacity={0.6}>
                    <Ionicons name={action.icon} size={16} color={getCategoryColor(action.category)} />
                    <Text style={[s.resultText, { color: colors.text }]}>{action.label}</Text>
                    {action.fileItem && (
                      <Text style={[s.resultPath, { color: colors.textMuted }]}>{action.fileItem.path}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          />

          {filtered.length === 0 && (
            <View style={s.noResults}>
              <Text style={[s.noResultsText, { color: colors.textMuted }]}>No results found</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-start', paddingTop: 60, paddingHorizontal: 16 },
  container: { maxHeight: '70%', borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  inputRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 10, borderBottomWidth: 1 },
  input: { flex: 1, fontSize: 15, height: 36 },
  list: { maxHeight: 400 },
  categoryLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4 },
  resultItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 10 },
  resultText: { fontSize: 14, flex: 1 },
  resultPath: { fontSize: 11 },
  noResults: { padding: 24, alignItems: 'center' },
  noResultsText: { fontSize: 14 },
});
