import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { Terminal, Copy, Check, WrapText, Download, Eye, Play, Square, X } from 'lucide-react';

interface CodeBlockProps {
  language?: string;
  code: string;
}

type CodeTheme = 'dark' | 'slate' | 'light';

interface JsRunLogEntry {
  level: 'log' | 'warn' | 'error' | 'result';
  text: string;
}

interface JsRunOutput {
  logs: JsRunLogEntry[];
  error?: string;
  durationMs?: number;
}

const JS_SANDBOX_SRCDOC = `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
(function () {
  var params = new URLSearchParams(location.search);
  var activeRunId = '';
  function safeFormat(val, depth) {
    if (depth === void 0) depth = 0;
    if (typeof val === 'string') return val;
    if (val === null) return 'null';
    if (val === undefined) return 'undefined';
    if (typeof val === 'bigint') return val.toString() + 'n';
    if (typeof val === 'symbol' || typeof val === 'function') return String(val);
    if (val instanceof Error) return (val.name || 'Error') + ': ' + (val.message || '');
    if (depth > 3) return Object.prototype.toString.call(val);
    try {
      var seen = new WeakSet();
      return JSON.stringify(val, function (_k, v) {
        if (typeof v === 'bigint') return v.toString() + 'n';
        if (typeof v === 'undefined') return 'undefined';
        if (typeof v === 'function') return '[Function]';
        if (v instanceof Map) return Object.fromEntries(v.entries());
        if (v instanceof Set) return Array.from(v.values());
        if (v && typeof v === 'object') {
          if (seen.has(v)) return '[Circular]';
          seen.add(v);
        }
        return v;
      }, 2);
    } catch (e) {
      return String(val);
    }
  }
  var blocked = function (name) {
    return function () { throw new Error(name + ' is disabled in the quick sandbox.'); };
  };
  try {
    window.fetch = blocked('fetch');
    window.XMLHttpRequest = blocked('XMLHttpRequest');
    window.WebSocket = blocked('WebSocket');
    window.EventSource = blocked('EventSource');
    window.open = blocked('window.open');
    window.alert = blocked('alert');
    window.confirm = blocked('confirm');
    window.prompt = blocked('prompt');
  } catch (_) {}

  window.addEventListener('message', async function (event) {
    var data = event.data;
    if (!data || data.type !== 'inans-run-js' || typeof data.runId !== 'string') return;
    activeRunId = data.runId;
    var logs = [];
    var totalChars = 0;
    var truncated = false;
    function pushLog(level, args) {
      if (logs.length >= 120 || totalChars >= 16000) {
        truncated = true;
        return;
      }
      var line = args.map(function (a) { return safeFormat(a, 0); }).join(' ');
      if (line.length > 2000) line = line.slice(0, 2000) + '…';
      totalChars += line.length;
      logs.push({ level: level, text: line });
    }
    var sandboxConsole = {
      log: function () { pushLog('log', Array.prototype.slice.call(arguments)); },
      info: function () { pushLog('log', Array.prototype.slice.call(arguments)); },
      debug: function () { pushLog('log', Array.prototype.slice.call(arguments)); },
      warn: function () { pushLog('warn', Array.prototype.slice.call(arguments)); },
      error: function () { pushLog('error', Array.prototype.slice.call(arguments)); },
      table: function (v) { pushLog('log', [v]); },
      clear: function () { logs.length = 0; totalChars = 0; }
    };
    var started = performance.now();
    try {
      var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      var code = String(data.code || '');
      var trimmed = code.trim();
      var fn = null;
      if (trimmed && trimmed.indexOf('\\n') === -1 && trimmed.indexOf(';') === -1 && !/^(const|let|var|function|class|for|while|if|try|throw|return|switch|do)\\b/.test(trimmed)) {
        try {
          fn = new AsyncFunction('console', '"use strict"; return (' + trimmed + ');');
        } catch (_) {
          fn = null;
        }
      }
      if (!fn) {
        fn = new AsyncFunction('console', '"use strict";\\n' + code);
      }
      var result = await fn(sandboxConsole);
      if (result !== undefined) {
        pushLog('result', [result]);
      }
      if (truncated) {
        logs.push({ level: 'warn', text: '(Output truncated to keep the preview responsive.)' });
      }
      window.parent.postMessage({
        type: 'inans-run-js-done',
        runId: activeRunId,
        logs: logs,
        durationMs: Math.round(performance.now() - started)
      }, '*');
    } catch (err) {
      var msg = err instanceof Error ? ((err.name || 'Error') + ': ' + err.message) : String(err);
      window.parent.postMessage({
        type: 'inans-run-js-done',
        runId: activeRunId,
        logs: logs,
        error: msg,
        durationMs: Math.round(performance.now() - started)
      }, '*');
    }
  });
})();
</script></body></html>`;

/**
 * Tokenize and highlight common programming languages with high-contrast, beautiful syntax colors.
 */
function highlightSyntax(code: string, language: string, wrapCode: boolean, theme: CodeTheme, showLineNumbers = true): React.ReactNode[] {
  const lang = (language || 'code').toLowerCase().trim();
  const lines = code.split('\n');

  const textColor = theme === 'light' ? '#1e293b' : '#f8fafc';
  const numColor = theme === 'light' ? '#94a3b8' : '#64748b';
  const borderColor = theme === 'light' ? 'rgba(226, 232, 240, 0.9)' : 'rgba(51, 65, 85, 0.6)';

  return lines.map((line, lineIndex) => {
    if (line.length === 0) {
      return (
        <div key={lineIndex} className="table-row leading-relaxed">
          {showLineNumbers && (
            <span 
              className="table-cell select-none px-2 sm:px-3 text-right font-mono text-[11px] align-top pt-0.5 whitespace-nowrap tabular-nums"
              style={{ color: numColor, borderRight: `1px solid ${borderColor}`, minWidth: '2.5rem' }}
            >
              {lineIndex + 1}
            </span>
          )}
          <span 
            className="table-cell font-mono text-xs sm:text-[13px] pl-3 sm:pl-4"
            style={{ color: textColor }}
          >
            &#8203;
          </span>
        </div>
      );
    }

    let tokens: React.ReactNode[] = [];

    if (lang === 'html' || lang === 'xml' || lang === 'svg' || lang === 'markup') {
      tokens = tokenizeHtml(line, lineIndex, theme);
    } else if (lang === 'css' || lang === 'scss' || lang === 'less') {
      tokens = tokenizeCss(line, lineIndex, theme);
    } else if (['javascript', 'js', 'typescript', 'ts', 'jsx', 'tsx'].includes(lang)) {
      tokens = tokenizeJsTs(line, lineIndex, theme);
    } else if (['python', 'py'].includes(lang)) {
      tokens = tokenizePython(line, lineIndex, theme);
    } else if (['json', 'jsonc'].includes(lang)) {
      tokens = tokenizeJson(line, lineIndex, theme);
    } else if (['bash', 'sh', 'zsh', 'shell'].includes(lang)) {
      tokens = tokenizeBash(line, lineIndex, theme);
    } else if (['sql', 'postgresql', 'mysql'].includes(lang)) {
      tokens = tokenizeSql(line, lineIndex, theme);
    } else {
      tokens = tokenizeGeneric(line, lineIndex, theme);
    }

    return (
      <div 
        key={lineIndex} 
        className="table-row leading-relaxed hover:bg-white/5 transition-colors"
      >
        {showLineNumbers && (
          <span 
            className="table-cell select-none px-2 sm:px-3 text-right font-mono text-[11px] align-top pt-0.5 whitespace-nowrap tabular-nums"
            style={{ color: numColor, borderRight: `1px solid ${borderColor}`, minWidth: '2.5rem' }}
          >
            {lineIndex + 1}
          </span>
        )}
        <span 
          className={`table-cell pl-3 sm:pl-4 font-mono text-xs sm:text-[13px] min-w-0 align-top ${
            wrapCode ? 'whitespace-pre-wrap break-words [overflow-wrap:anywhere]' : 'whitespace-pre'
          }`}
          style={{ color: textColor }}
        >
          {tokens}
        </span>
      </div>
    );
  });
}

function wrapPlain(text: string, key: string, theme: CodeTheme): React.ReactNode {
  const color = theme === 'light' ? '#1e293b' : '#f8fafc';
  return <span key={key} style={{ color }}>{text}</span>;
}

function tokenizeHtml(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const regex = /(<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?[a-zA-Z0-9:-]+|[a-zA-Z0-9:-]+=(?:"[^"]*"|'[^']*')|"[^"]*"|'[^']*'|\/?>|=|[a-zA-Z0-9:-]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const tagColor = isLight ? '#0284c7' : '#38bdf8'; // Sky
  const bracketColor = isLight ? '#64748b' : '#94a3b8'; // Slate
  const attrNameColor = isLight ? '#d97706' : '#fbbf24'; // Amber
  const attrValColor = isLight ? '#16a34a' : '#4ade80'; // Emerald
  const commentColor = isLight ? '#94a3b8' : '#64748b'; // Slate muted
  const doctypeColor = isLight ? '#9333ea' : '#c084fc'; // Purple
  const plainColor = isLight ? '#1e293b' : '#f8fafc';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('<!--')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.toUpperCase().startsWith('<!DOCTYPE')) {
      parts.push(<span key={key} style={{ color: doctypeColor, fontWeight: 'bold' }}>{token}</span>);
    } else if (token.startsWith('</') || token.startsWith('<')) {
      const isClosing = token.startsWith('</');
      const tagContent = isClosing ? token.slice(2) : token.slice(1);
      parts.push(
        <span key={key}>
          <span style={{ color: bracketColor }}>{isClosing ? '</' : '<'}</span>
          <span style={{ color: tagColor, fontWeight: 600 }}>{tagContent}</span>
        </span>
      );
    } else if (token === '>' || token === '/>') {
      parts.push(<span key={key} style={{ color: bracketColor }}>{token}</span>);
    } else if (token.includes('=')) {
      const [attr, ...valParts] = token.split('=');
      const val = valParts.join('=');
      parts.push(
        <span key={key}>
          <span style={{ color: attrNameColor }}>{attr}</span>
          <span style={{ color: bracketColor }}>=</span>
          <span style={{ color: attrValColor }}>{val}</span>
        </span>
      );
    } else if ((token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))) {
      parts.push(<span key={key} style={{ color: attrValColor }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: plainColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizeCss(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const regex = /(\/\*[\s\S]*?\*\/|(?:\.[a-zA-Z0-9_-]+|#[a-zA-Z0-9_-]+|[a-zA-Z0-9_-]+)(?=\s*\{)|[a-zA-Z0-9_-]+(?=\s*:)|:\s*[^;{}]+|[{}]|;)/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const propColor = isLight ? '#0284c7' : '#38bdf8';
  const valColor = isLight ? '#16a34a' : '#4ade80';
  const selectorColor = isLight ? '#d97706' : '#fbbf24';
  const bracketColor = isLight ? '#64748b' : '#94a3b8';
  const commentColor = isLight ? '#94a3b8' : '#64748b';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('/*')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.startsWith(':')) {
      const val = token.slice(1).trim();
      parts.push(
        <span key={key}>
          <span style={{ color: bracketColor }}>: </span>
          <span style={{ color: valColor }}>{val}</span>
        </span>
      );
    } else if (token === '{' || token === '}' || token === ';') {
      parts.push(<span key={key} style={{ color: bracketColor }}>{token}</span>);
    } else if (line.includes(':') && match.index < line.indexOf(':')) {
      parts.push(<span key={key} style={{ color: propColor, fontWeight: 500 }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: selectorColor, fontWeight: 600 }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizeJsTs(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const keywords = new Set([
    'const', 'let', 'var', 'function', 'return', 'import', 'export', 'default', 'from', 'as',
    'if', 'else', 'switch', 'case', 'break', 'for', 'while', 'do', 'continue',
    'try', 'catch', 'finally', 'throw', 'async', 'await', 'class', 'extends', 'new', 'this',
    'super', 'interface', 'type', 'enum', 'implements', 'public', 'private', 'protected',
    'readonly', 'static', 'typeof', 'instanceof', 'void', 'null', 'undefined', 'true', 'false'
  ]);

  const regex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`[^`]*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_$][a-zA-Z0-9_$]*\b|[+\-*/%=!&|^~<>?:]+|[{}()[\],;.])/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const kwColor = isLight ? '#9333ea' : '#c084fc';
  const strColor = isLight ? '#16a34a' : '#4ade80';
  const numColor = isLight ? '#ea580c' : '#fb923c';
  const fnColor = isLight ? '#0284c7' : '#38bdf8';
  const typeColor = isLight ? '#d97706' : '#fbbf24';
  const commentColor = isLight ? '#94a3b8' : '#64748b';
  const plainColor = isLight ? '#1e293b' : '#f8fafc';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('//') || token.startsWith('/*')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.startsWith('`') || token.startsWith('"') || token.startsWith("'")) {
      parts.push(<span key={key} style={{ color: strColor }}>{token}</span>);
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      parts.push(<span key={key} style={{ color: numColor }}>{token}</span>);
    } else if (keywords.has(token)) {
      parts.push(<span key={key} style={{ color: kwColor, fontWeight: 600 }}>{token}</span>);
    } else if (['console', 'window', 'document', 'React', 'Math', 'JSON', 'Promise', 'Array', 'Object'].includes(token)) {
      parts.push(<span key={key} style={{ color: fnColor, fontWeight: 500 }}>{token}</span>);
    } else if (/^[A-Z][a-zA-Z0-9_$]*$/.test(token)) {
      parts.push(<span key={key} style={{ color: typeColor, fontWeight: 500 }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: plainColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizePython(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const pyKeywords = new Set([
    'def', 'class', 'import', 'from', 'as', 'return', 'if', 'elif', 'else',
    'for', 'while', 'in', 'is', 'not', 'and', 'or', 'try', 'except', 'finally',
    'raise', 'with', 'pass', 'break', 'continue', 'lambda', 'yield', 'global',
    'nonlocal', 'assert', 'async', 'await', 'True', 'False', 'None'
  ]);

  const regex = /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b|[+\-*/%=!&|^~<>:]+|[{}()[\],;.])/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const kwColor = isLight ? '#9333ea' : '#c084fc';
  const strColor = isLight ? '#16a34a' : '#4ade80';
  const numColor = isLight ? '#ea580c' : '#fb923c';
  const commentColor = isLight ? '#94a3b8' : '#64748b';
  const plainColor = isLight ? '#1e293b' : '#f8fafc';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('#')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(<span key={key} style={{ color: strColor }}>{token}</span>);
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      parts.push(<span key={key} style={{ color: numColor }}>{token}</span>);
    } else if (pyKeywords.has(token)) {
      parts.push(<span key={key} style={{ color: kwColor, fontWeight: 600 }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: plainColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizeJson(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const regex = /("(?:[^"\\]|\\.)*")\s*(:)?|\b(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b|\b(true|false|null)\b|([{}[\]:,])/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const keyColor = isLight ? '#0284c7' : '#38bdf8';
  const strColor = isLight ? '#16a34a' : '#4ade80';
  const numColor = isLight ? '#ea580c' : '#fb923c';
  const kwColor = isLight ? '#9333ea' : '#c084fc';
  const bracketColor = isLight ? '#64748b' : '#94a3b8';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (match[1]) {
      if (match[2]) {
        parts.push(<span key={key} style={{ color: keyColor, fontWeight: 600 }}>{match[1]}</span>);
        parts.push(<span key={`${key}-colon`} style={{ color: bracketColor }}>: </span>);
      } else {
        parts.push(<span key={key} style={{ color: strColor }}>{match[1]}</span>);
      }
    } else if (match[3]) {
      parts.push(<span key={key} style={{ color: numColor }}>{match[3]}</span>);
    } else if (match[4]) {
      parts.push(<span key={key} style={{ color: kwColor, fontWeight: 600 }}>{match[4]}</span>);
    } else {
      parts.push(<span key={key} style={{ color: bracketColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizeBash(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const regex = /(#[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\$[a-zA-Z_0-9]+|\b(?:sudo|npm|npx|yarn|pnpm|git|cd|ls|mkdir|rm|cp|mv|curl|wget|chmod|chown|echo|cat|grep|sed|awk|docker|node|python|pip|export)\b|[|&;><]+|[a-zA-Z0-9_\-./]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const cmdColor = isLight ? '#ea580c' : '#fb923c';
  const varColor = isLight ? '#0284c7' : '#38bdf8';
  const strColor = isLight ? '#16a34a' : '#4ade80';
  const commentColor = isLight ? '#94a3b8' : '#64748b';
  const plainColor = isLight ? '#1e293b' : '#f8fafc';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('#')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(<span key={key} style={{ color: strColor }}>{token}</span>);
    } else if (token.startsWith('$')) {
      parts.push(<span key={key} style={{ color: varColor, fontWeight: 600 }}>{token}</span>);
    } else if (['sudo', 'npm', 'npx', 'yarn', 'pnpm', 'git', 'cd', 'ls', 'mkdir', 'rm', 'cp', 'mv', 'curl', 'wget', 'chmod', 'chown', 'echo', 'cat', 'grep', 'sed', 'awk', 'docker', 'node', 'python', 'pip', 'export'].includes(token)) {
      parts.push(<span key={key} style={{ color: cmdColor, fontWeight: 700 }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: plainColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizeSql(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const sqlKw = new Set([
    'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'UPDATE', 'DELETE', 'JOIN', 'LEFT', 'RIGHT',
    'INNER', 'OUTER', 'ON', 'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'CREATE',
    'TABLE', 'ALTER', 'DROP', 'INDEX', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'VALUES',
    'SET', 'AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'LIKE', 'AS', 'DISTINCT', 'COUNT', 'SUM',
    'AVG', 'MIN', 'MAX', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'
  ]);

  const regex = /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b|[=<>!]+|[(),;])/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const kwColor = isLight ? '#0284c7' : '#38bdf8';
  const strColor = isLight ? '#16a34a' : '#4ade80';
  const numColor = isLight ? '#ea580c' : '#fb923c';
  const commentColor = isLight ? '#94a3b8' : '#64748b';
  const plainColor = isLight ? '#1e293b' : '#f8fafc';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('--') || token.startsWith('/*')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.startsWith("'") || token.startsWith('"')) {
      parts.push(<span key={key} style={{ color: strColor }}>{token}</span>);
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      parts.push(<span key={key} style={{ color: numColor }}>{token}</span>);
    } else if (sqlKw.has(token.toUpperCase())) {
      parts.push(<span key={key} style={{ color: kwColor, fontWeight: 700 }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: plainColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function tokenizeGeneric(line: string, lineIdx: number, theme: CodeTheme): React.ReactNode[] {
  const regex = /(\/\/[^\n]*|#[^\n]*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b|[+\-*/%=!&|^~<>?:]+|[{}()[\],;.])/g;
  const parts: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  const isLight = theme === 'light';
  const strColor = isLight ? '#16a34a' : '#4ade80';
  const numColor = isLight ? '#ea580c' : '#fb923c';
  const commentColor = isLight ? '#94a3b8' : '#64748b';
  const plainColor = isLight ? '#1e293b' : '#f8fafc';

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIdx) {
      parts.push(wrapPlain(line.substring(lastIdx, match.index), `${lineIdx}-p-${lastIdx}`, theme));
    }
    const token = match[0];
    const key = `${lineIdx}-${match.index}`;

    if (token.startsWith('//') || token.startsWith('#')) {
      parts.push(<span key={key} style={{ color: commentColor, fontStyle: 'italic' }}>{token}</span>);
    } else if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(<span key={key} style={{ color: strColor }}>{token}</span>);
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      parts.push(<span key={key} style={{ color: numColor }}>{token}</span>);
    } else {
      parts.push(<span key={key} style={{ color: plainColor }}>{token}</span>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    parts.push(wrapPlain(line.substring(lastIdx), `${lineIdx}-p-${lastIdx}`, theme));
  }
  return parts.length > 0 ? parts : [wrapPlain(line, `${lineIdx}-fallback`, theme)];
}

function getFileExtension(language: string): string {
  const map: Record<string, string> = {
    html: 'html',
    xml: 'xml',
    svg: 'svg',
    css: 'css',
    scss: 'scss',
    javascript: 'js',
    js: 'js',
    typescript: 'ts',
    ts: 'ts',
    jsx: 'jsx',
    tsx: 'tsx',
    python: 'py',
    py: 'py',
    json: 'json',
    bash: 'sh',
    sh: 'sh',
    shell: 'sh',
    sql: 'sql',
    rust: 'rs',
    go: 'go',
    markdown: 'md',
    md: 'md'
  };
  return map[language.toLowerCase()] || 'txt';
}

export function CodeBlock({ language = 'code', code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [wrapCode, setWrapCode] = useState(false);
  const [theme, setTheme] = useState<CodeTheme>('dark');
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [isRunningJs, setIsRunningJs] = useState(false);
  const [jsOutput, setJsOutput] = useState<JsRunOutput | null>(null);
  const activeRunCleanupRef = useRef<(() => void) | null>(null);

  const cleanCode = useMemo(() => (code || '').trim(), [code]);

  const isPreviewable = useMemo(() => {
    const l = (language || '').toLowerCase().trim();
    return ['html', 'svg', 'xml', 'markup'].includes(l) || (cleanCode.startsWith('<') && cleanCode.includes('>'));
  }, [language, cleanCode]);

  const isRunnableJs = useMemo(() => {
    const l = (language || '').toLowerCase().trim();
    return (l === 'javascript' || l === 'js') && !isPreviewable;
  }, [language, isPreviewable]);

  const stopJsRun = useCallback(() => {
    if (activeRunCleanupRef.current) {
      activeRunCleanupRef.current();
      activeRunCleanupRef.current = null;
    }
    setIsRunningJs(false);
  }, []);

  useEffect(() => {
    return () => {
      if (activeRunCleanupRef.current) {
        activeRunCleanupRef.current();
        activeRunCleanupRef.current = null;
      }
    };
  }, []);

  const handleRunJs = useCallback(() => {
    stopJsRun();
    const runId = `js-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.className = 'hidden';
    iframe.srcdoc = JS_SANDBOX_SRCDOC;

    let finished = false;
    let timerId: number | undefined;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.removeEventListener('message', onMessage);
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      if (activeRunCleanupRef.current === cleanup) {
        activeRunCleanupRef.current = null;
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const payload = event.data;
      if (!payload || payload.type !== 'inans-run-js-done' || payload.runId !== runId) return;
      cleanup();
      setIsRunningJs(false);
      setJsOutput({
        logs: Array.isArray(payload.logs) ? payload.logs : [],
        error: typeof payload.error === 'string' ? payload.error : undefined,
        durationMs: typeof payload.durationMs === 'number' ? payload.durationMs : undefined,
      });
    };

    activeRunCleanupRef.current = cleanup;
    window.addEventListener('message', onMessage);
    setIsRunningJs(true);
    setJsOutput(null);

    timerId = window.setTimeout(() => {
      cleanup();
      setIsRunningJs(false);
      setJsOutput({
        logs: [],
        error: 'Execution stopped after 2.5s timeout.',
        durationMs: 2500,
      });
    }, 2500);

    iframe.addEventListener('load', () => {
      if (finished) return;
      iframe.contentWindow?.postMessage({ type: 'inans-run-js', runId, code: cleanCode }, '*');
    });

    document.body.appendChild(iframe);
  }, [cleanCode, stopJsRun]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code', err);
    }
  };

  const handleDownload = () => {
    try {
      const ext = getFileExtension(language);
      const filename = `code-snippet-${Date.now()}.${ext}`;
      const blob = new Blob([cleanCode], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2000);
    } catch (err) {
      console.error('Failed to download code file', err);
    }
  };

  const lineCount = useMemo(() => cleanCode ? cleanCode.split('\n').length : 0, [cleanCode]);

  const renderedLines = useMemo(() => {
    return highlightSyntax(cleanCode, language, wrapCode, theme, true);
  }, [cleanCode, language, wrapCode, theme]);

  if (!cleanCode) {
    return null;
  }

  // Theme visual styles
  const themeContainerStyles: Record<CodeTheme, {
    bg: string;
    headerBg: string;
    border: string;
    text: string;
    headerText: string;
  }> = {
    dark: {
      bg: '#0f172a',
      headerBg: '#1e293b',
      border: '#334155',
      text: '#f8fafc',
      headerText: '#e2e8f0'
    },
    slate: {
      bg: '#18181b',
      headerBg: '#27272a',
      border: '#3f3f46',
      text: '#fafafa',
      headerText: '#f4f4f5'
    },
    light: {
      bg: '#f8fafc',
      headerBg: '#f1f5f9',
      border: '#cbd5e1',
      text: '#0f172a',
      headerText: '#334155'
    }
  };

  const currentThemeStyle = themeContainerStyles[theme];

  return (
    <div 
      className="code-block-root my-3 w-full max-w-full overflow-hidden rounded-xl sm:rounded-2xl shadow-lg border transition-all"
      style={{
        backgroundColor: currentThemeStyle.bg,
        borderColor: currentThemeStyle.border,
        color: currentThemeStyle.text,
        isolation: 'isolate'
      }}
    >
      {/* Code Header Bar */}
      <div 
        className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs select-none border-b transition-colors overflow-x-auto no-scrollbar"
        style={{
          backgroundColor: currentThemeStyle.headerBg,
          borderColor: currentThemeStyle.border,
          color: currentThemeStyle.headerText
        }}
      >
        {/* Language Badge */}
        <div className="flex items-center gap-2 shrink-0">
          <div 
            className="flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-mono font-bold tracking-wider uppercase shadow-2xs"
            style={{
              backgroundColor: 'rgba(249, 115, 22, 0.15)',
              border: '1px solid rgba(249, 115, 22, 0.35)',
              color: '#ea580c'
            }}
          >
            <Terminal className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-orange-500 shrink-0" />
            <span className="truncate max-w-[100px]">{language || 'code'}</span>
          </div>
          <span className="text-[10px] sm:text-[11px] opacity-75 font-mono hidden xs:inline">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'}
          </span>
        </div>

        {/* Controls Toolbar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Theme switcher */}
          <div 
            className="hidden sm:flex items-center rounded-lg p-0.5 border"
            style={{
              borderColor: currentThemeStyle.border,
              backgroundColor: theme === 'light' ? '#e2e8f0' : 'rgba(0,0,0,0.25)'
            }}
          >
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-all cursor-pointer ${
                theme === 'dark' ? 'bg-orange-500 text-white font-bold shadow-xs' : 'opacity-70 hover:opacity-100'
              }`}
              title="Midnight Dark theme"
            >
              Dark
            </button>
            <button
              type="button"
              onClick={() => setTheme('slate')}
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-all cursor-pointer ${
                theme === 'slate' ? 'bg-orange-500 text-white font-bold shadow-xs' : 'opacity-70 hover:opacity-100'
              }`}
              title="Zinc Slate theme"
            >
              Zinc
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-all cursor-pointer ${
                theme === 'light' ? 'bg-orange-500 text-white font-bold shadow-xs' : 'opacity-70 hover:opacity-100'
              }`}
              title="Paper Light theme"
            >
              Light
            </button>
          </div>

          {/* Safe In-Browser JavaScript Runner */}
          {isRunnableJs && (
            <button
              type="button"
              onClick={isRunningJs ? stopJsRun : handleRunJs}
              className={`flex items-center gap-1 px-2 py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer border shadow-2xs ${
                isRunningJs
                  ? 'border-rose-500/70 bg-rose-500/20 text-rose-300'
                  : theme === 'light'
                    ? 'border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
              }`}
              title={isRunningJs ? 'Stop JavaScript execution' : 'Run JavaScript in an isolated sandbox'}
            >
              {isRunningJs ? (
                <>
                  <Square className="h-2.5 w-2.5 fill-current" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  <span>Run</span>
                </>
              )}
            </button>
          )}

          {/* Live Preview Toggle (HTML/SVG/UI) */}
          {isPreviewable && (
            <button
              type="button"
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-1 px-2 py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer border shadow-2xs"
              style={{
                borderColor: showPreview ? '#ea580c' : currentThemeStyle.border,
                backgroundColor: showPreview ? 'rgba(234, 88, 12, 0.2)' : (theme === 'light' ? '#ffffff' : 'rgba(255,255,255,0.06)'),
                color: showPreview ? '#ea580c' : currentThemeStyle.headerText
              }}
              title={showPreview ? 'Hide live preview' : 'Show live preview'}
            >
              <Eye className="h-3 w-3 text-orange-500" />
              <span>{showPreview ? 'Hide Preview' : 'Preview'}</span>
            </button>
          )}

          {/* Line Wrap Toggle */}
          <button
            type="button"
            onClick={() => setWrapCode(!wrapCode)}
            className="flex items-center gap-1 px-2 py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer border shadow-2xs"
            style={{
              borderColor: currentThemeStyle.border,
              backgroundColor: wrapCode ? 'rgba(249, 115, 22, 0.2)' : (theme === 'light' ? '#ffffff' : 'rgba(255,255,255,0.06)'),
              color: wrapCode ? '#ea580c' : currentThemeStyle.headerText
            }}
            title={wrapCode ? 'Disable word wrap' : 'Enable word wrap'}
          >
            <WrapText className="h-3 w-3" />
            <span className="hidden md:inline">{wrapCode ? 'Wrapped' : 'Wrap'}</span>
          </button>

          {/* Download File */}
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1 px-2 py-1 rounded-md sm:rounded-lg text-[10px] sm:text-[11px] font-medium transition-colors cursor-pointer border shadow-2xs"
            style={{
              borderColor: currentThemeStyle.border,
              backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(255,255,255,0.06)',
              color: currentThemeStyle.headerText
            }}
            title="Download file snippet"
          >
            {downloadSuccess ? (
              <Check className="h-3 w-3 text-emerald-500" />
            ) : (
              <Download className="h-3 w-3" />
            )}
            <span className="hidden md:inline">{downloadSuccess ? 'Saved' : 'Save'}</span>
          </button>

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-md sm:rounded-lg px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold transition-all active:scale-95 cursor-pointer shadow-xs border"
            style={{
              backgroundColor: copied ? '#16a34a' : '#ea580c',
              borderColor: copied ? '#15803d' : '#c2410c',
              color: '#ffffff'
            }}
            title="Copy code to clipboard"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Body Container */}
      <div 
        className={`code-scrollbar w-full max-w-full p-2.5 sm:p-4 font-mono text-xs sm:text-[13px] leading-relaxed selection:bg-orange-500/40 selection:text-white ${
          wrapCode ? 'overflow-x-hidden' : 'overflow-x-auto'
        }`}
        style={{
          backgroundColor: currentThemeStyle.bg,
          color: currentThemeStyle.text
        }}
      >
        <div className="table min-w-full border-collapse">
          {renderedLines}
        </div>
      </div>

      {/* Isolated JavaScript Output Console */}
      {isRunnableJs && (isRunningJs || jsOutput) && (
        <div
          className={`border-t px-3 py-2.5 font-mono text-[12px] ${
            theme === 'light'
              ? 'border-slate-200 bg-slate-100/90 text-slate-800'
              : 'border-slate-700/80 bg-black/35 text-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-1.5 font-sans text-[11px]">
            <span className={theme === 'light' ? 'text-slate-500 font-medium' : 'text-slate-400 font-medium'}>
              {isRunningJs
                ? 'Running in sandbox…'
                : jsOutput?.durationMs !== undefined
                  ? `Output · ${jsOutput.durationMs}ms`
                  : 'Output'}
            </span>
            {!isRunningJs && (
              <button
                type="button"
                onClick={() => setJsOutput(null)}
                className={`inline-flex items-center gap-0.5 cursor-pointer ${
                  theme === 'light' ? 'text-slate-400 hover:text-slate-700' : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Clear output"
              >
                <X className="h-3 w-3" />
                <span>Clear</span>
              </button>
            )}
          </div>
          {jsOutput && (
            <div className="space-y-1 max-h-52 overflow-y-auto whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {jsOutput.logs.map((entry, idx) => (
                <div
                  key={idx}
                  className={
                    entry.level === 'error'
                      ? 'text-rose-400'
                      : entry.level === 'warn'
                        ? theme === 'light'
                          ? 'text-amber-700'
                          : 'text-amber-300'
                        : entry.level === 'result'
                          ? theme === 'light'
                            ? 'text-emerald-700'
                            : 'text-emerald-300'
                          : undefined
                  }
                >
                  {entry.level === 'result' ? `← ${entry.text}` : entry.text}
                </div>
              ))}
              {jsOutput.error && (
                <div className={theme === 'light' ? 'text-rose-600' : 'text-rose-400'}>
                  {jsOutput.error}
                </div>
              )}
              {!jsOutput.error && jsOutput.logs.length === 0 && (
                <div className={theme === 'light' ? 'text-slate-500 italic' : 'text-slate-400 italic'}>
                  (No output)
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Interactive Sandbox Live Preview */}
      {showPreview && isPreviewable && (
        <div className="border-t p-3 bg-white dark:bg-stone-900" style={{ borderColor: currentThemeStyle.border }}>
          <div className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-orange-600" />
            <span>Interactive Sandbox Render</span>
          </div>
          <iframe
            srcDoc={cleanCode}
            sandbox="allow-scripts"
            className="w-full h-72 rounded-xl border border-stone-200 dark:border-stone-800 bg-white shadow-inner"
            title="Code Preview Sandbox"
          />
        </div>
      )}
    </div>
  );
}
