export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// [[term]] or [[term|shown words]]: a glossary term the reader can tap. A span, because a <button>
// is laid out as a block and lets the punctuation after it fall alone on the next line.
const TERM = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const CODE_SPAN = /`([^`]+)`/g;

// Code spans leave the text before bold and italic run, so an asterisk inside code stays an
// asterisk and bold text can still contain code. \u0000 cannot appear in the question bank.
export function renderInline(text) {
  const spans = [];
  return escapeHtml(text)
    .replace(CODE_SPAN, (_, code) => `\u0000${spans.push(code) - 1}\u0000`)
    .replace(TERM, (_, term, shown) => `<span class="term" role="button" tabindex="0" data-term="${term.toLowerCase()}">${shown ?? term}</span>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, index) => `<code>${spans[index]}</code>`);
}

const LIST_PATTERNS = [
  { tag: 'ul', pattern: /^- (.*)$/ },
  { tag: 'ol', pattern: /^\d+\. (.*)$/ },
];

function listItem(line) {
  for (const { tag, pattern } of LIST_PATTERNS) {
    const match = line.match(pattern);
    if (match) return { tag, text: match[1] };
  }
  return null;
}

// Renders the small Markdown subset used in the question bank:
// paragraphs, "- " and "1. " lists, ``` code blocks, **bold**, *italic*, `code`.
export function renderRichText(lines) {
  const html = [];
  let openList = null;
  let codeLines = null;
  const closeList = () => {
    if (openList) html.push(`</${openList}>`);
    openList = null;
  };

  for (const line of lines) {
    if (line.startsWith('```')) {
      if (codeLines) {
        html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = null;
      } else {
        closeList();
        codeLines = [];
      }
      continue;
    }
    if (codeLines) {
      codeLines.push(line);
      continue;
    }
    const item = listItem(line);
    if (item) {
      if (openList !== item.tag) {
        closeList();
        html.push(`<${item.tag}>`);
        openList = item.tag;
      }
      html.push(`<li>${renderInline(item.text)}</li>`);
      continue;
    }
    closeList();
    if (line.trim()) html.push(`<p>${renderInline(line)}</p>`);
  }
  closeList();
  return html.join('');
}
