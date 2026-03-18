import React, { useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { KEYWORDS } from '../utils/languages';
import { FileItem } from '../utils/types';

interface Props {
  activeFile: FileItem | null;
  editorContent: string;
  onContentChange: (text: string) => void;
  hasUnsaved: boolean;
  onSave: () => void;
  openFiles: FileItem[];
  onSelectFile: (file: FileItem) => void;
  onCloseFile: (fileId: string) => void;
  onToggleExplorer: () => void;
  onToggleTerminal: () => void;
  onNewFile: () => void;
  onRunCode: () => void;
  onOpenSearch: () => void;
  onOpenPalette: () => void;
  projectName: string;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  searchVisible: boolean;
  onToggleSearch: () => void;
  replaceText: string;
  onReplaceTextChange: (t: string) => void;
  onReplaceOne: () => void;
  onReplaceAll: () => void;
  searchMatchCount: number;
}

export default function CodeEditorView({
  activeFile, editorContent, onContentChange, hasUnsaved, onSave,
  openFiles, onSelectFile, onCloseFile, onToggleExplorer, onToggleTerminal,
  onNewFile, onRunCode, onOpenSearch, onOpenPalette, projectName,
  searchQuery, onSearchQueryChange, searchVisible, onToggleSearch,
  replaceText, onReplaceTextChange, onReplaceOne, onReplaceAll, searchMatchCount,
}: Props) {
  const { colors } = useTheme();
  const scrollRef = useRef<ScrollView>(null);

  const renderLineNumbers = () => {
    const lines = editorContent.split('\n');
    return lines.map((_, i) => (
      <Text key={i} style={[s.lineNumber, { color: colors.textMuted, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}>{i + 1}</Text>
    ));
  };

  const renderSyntaxHighlighted = () => {
    const lang = activeFile?.language || 'plaintext';
    const kw = KEYWORDS[lang] || [];
    const lines = editorContent.split('\n');

    return lines.map((line, idx) => {
      if (!kw.length) {
        return (
          <Text key={idx} style={[s.codeLine, { color: colors.text }]}>{line || ' '}</Text>
        );
      }

      const parts: { text: string; color: string }[] = [];
      let rem = line;

      while (rem.length > 0) {
        if (rem.startsWith('//') || rem.startsWith('#')) {
          parts.push({ text: rem, color: colors.comment });
          rem = '';
          break;
        }
        if (rem.startsWith('/*')) {
          const end = rem.indexOf('*/', 2);
          const chunk = end >= 0 ? rem.slice(0, end + 2) : rem;
          parts.push({ text: chunk, color: colors.comment });
          rem = end >= 0 ? rem.slice(end + 2) : '';
          continue;
        }
        const strM = rem.match(/^(["'`])(?:(?!\1|\\).|\\.)*\1/);
        if (strM) {
          parts.push({ text: strM[0], color: colors.string });
          rem = rem.slice(strM[0].length);
          continue;
        }
        const numM = rem.match(/^\b\d+\.?\d*\b/);
        if (numM) {
          parts.push({ text: numM[0], color: colors.number });
          rem = rem.slice(numM[0].length);
          continue;
        }
        const wordM = rem.match(/^\b[a-zA-Z_$]\w*\b/);
        if (wordM) {
          const word = wordM[0];
          if (kw.includes(word)) {
            parts.push({ text: word, color: colors.keyword });
          } else if (rem.slice(word.length).trimStart().startsWith('(')) {
            parts.push({ text: word, color: colors.fnColor });
          } else {
            parts.push({ text: word, color: colors.text });
          }
          rem = rem.slice(word.length);
          continue;
        }
        // HTML/JSX tags
        const tagM = rem.match(/^<\/?[a-zA-Z][a-zA-Z0-9]*/);
        if (tagM) {
          parts.push({ text: tagM[0], color: colors.keyword });
          rem = rem.slice(tagM[0].length);
          continue;
        }
        const opM = rem.match(/^[{}()\[\];:.,=<>!&|+\-*/%?@~^]+/);
        if (opM) {
          parts.push({ text: opM[0], color: colors.textMuted });
          rem = rem.slice(opM[0].length);
          continue;
        }
        parts.push({ text: rem[0], color: colors.text });
        rem = rem.slice(1);
      }

      return (
        <Text key={idx} style={s.codeLine}>
          {parts.length === 0 ? <Text style={{ color: colors.text }}>{' '}</Text> :
            parts.map((p, i) => <Text key={i} style={{ color: p.color }}>{p.text}</Text>)}
        </Text>
      );
    });
  };

  const getBreadcrumbs = () => {
    if (!activeFile) return [];
    return activeFile.path.split('/').filter(Boolean);
  };

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View style={[s.topBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity testID="toggle-explorer-btn" onPress={onToggleExplorer} style={s.topBarBtn}>
          <Ionicons name="menu" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[s.topBarTitle, { color: colors.text }]} numberOfLines={1}>{projectName}</Text>
        <View style={s.topBarRight}>
          <TouchableOpacity testID="cmd-palette-btn" onPress={onOpenPalette} style={s.topBarBtn}>
            <Ionicons name="flash-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity testID="search-btn" onPress={onToggleSearch} style={s.topBarBtn}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
          </TouchableOpacity>
          {activeFile && (
            <TouchableOpacity testID="run-code-btn" onPress={onRunCode} style={s.topBarBtn}>
              <Ionicons name="play" size={18} color={colors.accent} />
            </TouchableOpacity>
          )}
          {hasUnsaved && (
            <TouchableOpacity testID="save-file-btn" onPress={onSave} style={s.topBarBtn}>
              <View style={[s.saveDot, { backgroundColor: colors.accent }]} />
              <Ionicons name="save-outline" size={18} color={colors.accent} />
            </TouchableOpacity>
          )}
          <TouchableOpacity testID="toggle-terminal-btn" onPress={onToggleTerminal} style={s.topBarBtn}>
            <Ionicons name="terminal-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity testID="new-file-btn" onPress={onNewFile} style={s.topBarBtn}>
            <Ionicons name="add" size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search & Replace Bar */}
      {searchVisible && (
        <View style={[s.searchBar, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
          <View style={s.searchRow}>
            <Ionicons name="search" size={14} color={colors.textMuted} />
            <TextInput testID="editor-search-input" style={[s.searchInput, { color: colors.text, backgroundColor: colors.surfaceHighlight }]}
              placeholder="Search..." placeholderTextColor={colors.textMuted}
              value={searchQuery} onChangeText={onSearchQueryChange} autoFocus />
            <Text style={[s.matchCount, { color: colors.textMuted }]}>{searchMatchCount} found</Text>
            <TouchableOpacity testID="close-search-btn" onPress={onToggleSearch}>
              <Ionicons name="close" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
          <View style={s.searchRow}>
            <Ionicons name="swap-horizontal" size={14} color={colors.textMuted} />
            <TextInput testID="editor-replace-input" style={[s.searchInput, { color: colors.text, backgroundColor: colors.surfaceHighlight }]}
              placeholder="Replace..." placeholderTextColor={colors.textMuted}
              value={replaceText} onChangeText={onReplaceTextChange} />
            <TouchableOpacity testID="replace-one-btn" onPress={onReplaceOne} style={[s.replaceBtn, { backgroundColor: colors.surfaceHighlight }]}>
              <Text style={[s.replaceBtnText, { color: colors.text }]}>1</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="replace-all-btn" onPress={onReplaceAll} style={[s.replaceBtn, { backgroundColor: colors.surfaceHighlight }]}>
              <Text style={[s.replaceBtnText, { color: colors.text }]}>All</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* File Tabs */}
      {openFiles.length > 0 && (
        <ScrollView horizontal style={[s.fileTabs, { backgroundColor: colors.surface, borderBottomColor: colors.border }]} showsHorizontalScrollIndicator={false}>
          {openFiles.map(f => (
            <TouchableOpacity key={f.id} testID={`open-tab-${f.name}`}
              style={[s.fileTab, { borderBottomColor: activeFile?.id === f.id ? colors.primary : 'transparent', backgroundColor: activeFile?.id === f.id ? colors.background : colors.surface }]}
              onPress={() => onSelectFile(f)}>
              <Text style={[s.fileTabText, { color: activeFile?.id === f.id ? colors.text : colors.textMuted }]} numberOfLines={1}>{f.name}</Text>
              <TouchableOpacity testID={`close-tab-${f.name}`} onPress={() => onCloseFile(f.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close" size={12} color={colors.textMuted} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Editor Content */}
      {activeFile ? (
        <View style={s.editorContainer}>
          {/* Breadcrumbs */}
          <View style={[s.breadcrumbs, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
            {getBreadcrumbs().map((crumb, i) => (
              <View key={i} style={s.breadcrumbItem}>
                {i > 0 && <Ionicons name="chevron-forward" size={10} color={colors.textMuted} />}
                <Text style={[s.breadcrumbText, { color: i === getBreadcrumbs().length - 1 ? colors.text : colors.textMuted }]}>{crumb}</Text>
              </View>
            ))}
            <View style={s.breadcrumbRight}>
              <Text style={[s.langBadge, { color: colors.primary, backgroundColor: colors.primary + '15' }]}>{activeFile.language}</Text>
            </View>
          </View>

          {/* Code Area */}
          <View style={s.codeWrapper}>
            {/* Syntax Highlighted View (read-only overlay) */}
            <ScrollView ref={scrollRef} style={s.codeScroll} showsVerticalScrollIndicator={true}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={s.editorRow}>
                  <View style={[s.gutter, { backgroundColor: colors.surface, borderRightColor: colors.border }]}>
                    {renderLineNumbers()}
                  </View>
                  <View style={s.codeContent}>
                    <View style={s.syntaxView}>
                      {renderSyntaxHighlighted()}
                    </View>
                    <TextInput
                      testID="code-editor-input"
                      style={[s.codeInput, { color: 'rgba(255,255,255,0.01)' }]}
                      value={editorContent}
                      onChangeText={onContentChange}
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
        </View>
      ) : (
        <View style={s.emptyEditor}>
          <Ionicons name="code-slash" size={56} color={colors.surfaceHighlight} />
          <Text style={[s.emptyText, { color: colors.textMuted }]}>Open a file to start editing</Text>
          <Text style={[s.emptyHint, { color: colors.surfaceHighlight }]}>Use the explorer or Cmd+P to find files</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 6, borderBottomWidth: 1 },
  topBarBtn: { padding: 8, minWidth: 36, alignItems: 'center', flexDirection: 'row' },
  topBarTitle: { flex: 1, fontSize: 15, fontWeight: '600', marginHorizontal: 4 },
  topBarRight: { flexDirection: 'row', alignItems: 'center' },
  saveDot: { width: 5, height: 5, borderRadius: 3, position: 'absolute', top: 6, right: 6, zIndex: 1 },

  // Search
  searchBar: { paddingHorizontal: 10, paddingVertical: 6, gap: 4, borderBottomWidth: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  searchInput: { flex: 1, height: 30, borderRadius: 4, paddingHorizontal: 8, fontSize: 13 },
  matchCount: { fontSize: 11, minWidth: 50, textAlign: 'right' },
  replaceBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  replaceBtnText: { fontSize: 12, fontWeight: '600' },

  // File Tabs
  fileTabs: { maxHeight: 34, borderBottomWidth: 1 },
  fileTab: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, gap: 6, borderBottomWidth: 2 },
  fileTabText: { fontSize: 12 },

  // Breadcrumbs
  breadcrumbs: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, borderBottomWidth: 1, gap: 2 },
  breadcrumbItem: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  breadcrumbText: { fontSize: 11 },
  breadcrumbRight: { flex: 1, alignItems: 'flex-end' },
  langBadge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, overflow: 'hidden' },

  // Code Editor
  editorContainer: { flex: 1 },
  codeWrapper: { flex: 1, position: 'relative' },
  codeScroll: { flex: 1 },
  editorRow: { flexDirection: 'row', minHeight: 300 },
  gutter: { width: 44, alignItems: 'flex-end', paddingRight: 8, paddingTop: 8, borderRightWidth: 1 },
  lineNumber: { fontSize: 12, lineHeight: 20 },
  codeContent: { flex: 1, position: 'relative', minWidth: 300 },
  syntaxView: { position: 'absolute', top: 0, left: 0, right: 0, padding: 8 },
  codeLine: { lineHeight: 20, minHeight: 20, fontSize: 13, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  codeInput: {
    fontSize: 13, lineHeight: 20, padding: 8,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    textAlignVertical: 'top', minHeight: 300, minWidth: 300,
  },

  // Empty
  emptyEditor: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontSize: 16, fontWeight: '500' },
  emptyHint: { fontSize: 13 },
});
