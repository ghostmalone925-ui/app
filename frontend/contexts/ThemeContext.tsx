import React, { createContext, useContext, useState, ReactNode } from 'react';

type ThemeMode = 'dark' | 'light';

const COLORS = {
  dark: {
    background: '#09090b',
    surface: '#18181b',
    surfaceHighlight: '#27272a',
    border: '#3f3f46',
    text: '#f4f4f5',
    textMuted: '#a1a1aa',
    primary: '#3b82f6',
    secondary: '#a855f7',
    accent: '#22c55e',
    error: '#ef4444',
    warning: '#eab308',
    terminalBg: '#000000',
    terminalText: '#00ff00',
    keyword: '#c678dd',
    string: '#98c379',
    comment: '#5c6370',
    fnColor: '#61afef',
    number: '#d19a66',
  },
  light: {
    background: '#ffffff',
    surface: '#f4f4f5',
    surfaceHighlight: '#e4e4e7',
    border: '#d4d4d8',
    text: '#18181b',
    textMuted: '#71717a',
    primary: '#2563eb',
    secondary: '#9333ea',
    accent: '#16a34a',
    error: '#dc2626',
    warning: '#ca8a04',
    terminalBg: '#f4f4f5',
    terminalText: '#18181b',
    keyword: '#a626a4',
    string: '#50a14f',
    comment: '#a0a1a7',
    fnColor: '#4078f2',
    number: '#986801',
  },
};

interface ThemeContextType {
  mode: ThemeMode;
  colors: typeof COLORS.dark;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  mode: 'dark',
  colors: COLORS.dark,
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('dark');
  const toggleTheme = () => setMode(m => (m === 'dark' ? 'light' : 'dark'));
  return (
    <ThemeContext.Provider value={{ mode, colors: COLORS[mode], toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
