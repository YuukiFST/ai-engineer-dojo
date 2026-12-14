export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderInline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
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
