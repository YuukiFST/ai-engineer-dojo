import { escapeHtml, renderInline, renderRichText } from '../rich-text.js';
import { ICONS } from './ui.js';

// Figures drawn from data. Study cards use them as specs and labs call them with live numbers.
export const toneClass = (tone) => `tone-${tone ?? 'neutral'}`;

const CHAT_ROLES = { system: 'Instruções do sistema', user: 'Usuário', model: 'Modelo', tool: 'Ferramenta' };
export const chat = ({ messages }) => `<ol class="v-chat">${messages.map(({ role, text, tone, note }) => `
    <li class="chat-${role} ${tone ? toneClass(tone) : ''}">
      <span class="chat-role">${CHAT_ROLES[role]}</span>
      <div class="chat-bubble">${renderRichText([text].flat())}</div>
      ${note ? `<span class="v-note ${toneClass(tone)}">${renderInline(note)}</span>` : ''}
    </li>`).join('')}</ol>`;

export const tokens = ({ rows }) => `<div class="v-tokens">${rows.map(({ label, items }) => `
    <div class="token-row">${label ? `<span class="v-label">${escapeHtml(label)}</span>` : ''}
      <span class="token-list">${items.map((item, i) => `<span class="token token-${i % 4}"><b>${escapeHtml(item.text)}</b>${item.id === undefined ? '' : `<small>${escapeHtml(item.id)}</small>`}</span>`).join('')}</span>
    </div>`).join('')}</div>`;

export function bars({ items, max = Math.max(...items.map((item) => item.value)) }) {
  return `<ul class="v-bars">${items.map(({ label, value, display, tone }) => `
    <li><span class="bar-label">${renderInline(label)}</span>
      <span class="bar-track"><span class="bar-fill ${toneClass(tone ?? 'accent')}" data-morph style="width:${Math.max(0, Math.min(100, (value / max) * 100))}%"></span></span>
      <b class="bar-value">${escapeHtml(display ?? value)}</b></li>`).join('')}</ul>`;
}

const COLUMN_ICON = { good: ICONS.check, bad: ICONS.cross };
export const compare = ({ columns }) => `<div class="v-compare columns-${columns.length}">${columns.map(({ title, tone, lines }) => `
    <section class="compare-column ${toneClass(tone)}">
      <h3>${COLUMN_ICON[tone] ?? ''}${escapeHtml(title)}</h3>
      <div class="rich">${renderRichText(lines)}</div>
    </section>`).join('')}</div>`;

// Parts of a whole, drawn to scale: free room up to `capacity` stays empty. The number ties each
// block to its line in the list; blocks too thin for a number follow the same order.
const MIN_NUMBERED_SHARE = 0.09;
export function stack({ parts, capacity }) {
  const used = parts.reduce((sum, part) => sum + part.size, 0);
  const total = Math.max(capacity ?? used, used);
  const free = total - used;
  const block = (size, tone, text) => `<span class="${tone}" style="flex:${size / total} 0 0">${text}</span>`;
  const blocks = parts.map((part, i) => block(part.size, toneClass(part.tone ?? 'accent'), part.size / total >= MIN_NUMBERED_SHARE ? i + 1 : ''));
  const lines = parts.map((part) => `<li class="${toneClass(part.tone ?? 'accent')}"><div><b>${renderInline(part.label)}</b>${part.note ? `<span>${renderInline(part.note)}</span>` : ''}</div></li>`);
  if (free > 0) {
    blocks.push(block(free, 'stack-free', ''));
    lines.push('<li class="stack-free"><div><b>Espaço livre</b></div></li>');
  }
  return `<div class="v-stack"><div class="stack-column" aria-hidden="true">${blocks.join('')}</div><ol class="stack-list">${lines.join('')}</ol></div>`;
}

const NUMERIC_CELL = /^[^\p{L}]*\d[^\p{L}]*$/u;
export const grid = ({ corner = '', columns, rows }) => `<div class="v-grid-scroll"><table class="v-grid">
    <thead><tr><th scope="col">${escapeHtml(corner)}</th>${columns.map((column) => `<th scope="col">${renderInline(column)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(({ label, cells }) => `<tr><th scope="row">${renderInline(label)}</th>${cells.map((cell) => {
    const { text, heat, tone } = typeof cell === 'object' ? cell : { text: cell };
    return `<td class="${toneClass(tone)} ${NUMERIC_CELL.test(text) ? 'num' : ''}" ${heat === undefined ? '' : `style="--heat:${heat}"`}>${renderInline(String(text))}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div>`;

export const timeline = ({ items }) => `<ol class="v-timeline">${items.map(({ title, text, tone }, i) => `
    <li class="${toneClass(tone ?? 'accent')}"><span class="timeline-mark" aria-hidden="true">${i + 1}</span><div><b>${renderInline(title)}</b><p>${renderInline(text)}</p></div></li>`).join('')}</ol>`;
