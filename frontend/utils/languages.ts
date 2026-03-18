// Language detection and syntax keyword maps
export function detectLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
    py: 'python', rb: 'ruby', java: 'java', kt: 'kotlin', swift: 'swift',
    go: 'go', rs: 'rust', c: 'c', cpp: 'cpp', h: 'c', hpp: 'cpp',
    css: 'css', scss: 'css', html: 'html', xml: 'xml', json: 'json',
    md: 'markdown', yaml: 'yaml', yml: 'yaml', sh: 'bash', sql: 'sql',
    php: 'php', dart: 'dart', lua: 'lua', r: 'r',
  };
  return map[ext] || 'plaintext';
}

export const KEYWORDS: Record<string, string[]> = {
  javascript: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'class', 'import', 'export', 'default', 'from', 'async', 'await', 'new', 'this', 'try', 'catch', 'throw', 'switch', 'case', 'break', 'continue', 'typeof', 'instanceof', 'null', 'undefined', 'true', 'false', 'of', 'in'],
  typescript: ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'class', 'import', 'export', 'default', 'from', 'async', 'await', 'new', 'this', 'try', 'catch', 'throw', 'switch', 'case', 'break', 'continue', 'typeof', 'instanceof', 'null', 'undefined', 'true', 'false', 'interface', 'type', 'enum', 'implements', 'extends', 'of', 'in'],
  python: ['def', 'class', 'import', 'from', 'return', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally', 'with', 'as', 'raise', 'pass', 'break', 'continue', 'and', 'or', 'not', 'is', 'in', 'None', 'True', 'False', 'lambda', 'yield', 'async', 'await', 'self'],
  html: ['html', 'head', 'body', 'div', 'span', 'p', 'a', 'img', 'script', 'style', 'link', 'meta', 'title', 'h1', 'h2', 'h3', 'ul', 'li', 'form', 'input', 'button'],
  css: ['display', 'flex', 'grid', 'margin', 'padding', 'border', 'color', 'background', 'font', 'width', 'height', 'position', 'top', 'left', 'right', 'bottom', 'z-index', 'overflow', 'transition', 'transform', 'animation'],
  json: [],
  markdown: [],
  plaintext: [],
};

export const LANG_ICONS: Record<string, { icon: string; color: string }> = {
  javascript: { icon: 'logo-javascript', color: '#f7df1e' },
  typescript: { icon: 'logo-javascript', color: '#3178c6' },
  python: { icon: 'logo-python', color: '#3776ab' },
  html: { icon: 'logo-html5', color: '#e34c26' },
  css: { icon: 'logo-css3', color: '#264de4' },
  json: { icon: 'code-slash', color: '#a1a1aa' },
  markdown: { icon: 'document-text', color: '#a1a1aa' },
  plaintext: { icon: 'document', color: '#a1a1aa' },
};
