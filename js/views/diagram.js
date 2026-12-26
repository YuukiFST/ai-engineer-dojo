import { escapeHtml } from '../rich-text.js';

// Draws a study diagram from a declarative spec, so every diagram shares the
// app's palette, radius and type:
// { alt, width, height, groups?: [{x,y,w,h,label}], boxes: [{id,x,y,w,h,label,tone?}],
//   arrows?: [{from,to,label?,dashed?}], notes?: [{x,y,text,anchor?,tone?}] }
// Tones: accent (unit color), primary, good, bad, warn, neutral. "\n" breaks a label.
// Line spacing in em, so multi-line labels stay apart when the type grows on phones.
const LINE_HEIGHT_EM = 1.15;
// The arrowhead tip lands this far from the box edge, so it never sits on the border.
const ARROW_GAP = 4;

function textLines(label, x, y, className) {
  const lines = String(label).split('\n');
  const firstOffset = -((lines.length - 1) * LINE_HEIGHT_EM) / 2;
  const spans = lines
    .map((line, i) => `<tspan x="${x}" dy="${i === 0 ? firstOffset : LINE_HEIGHT_EM}em">${escapeHtml(line)}</tspan>`)
    .join('');
  return `<text class="${className}" x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${spans}</text>`;
}

// Point where the segment from the box center toward (tx, ty) leaves the box.
function edgePoint(box, tx, ty) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const scale = Math.min(dx === 0 ? Infinity : box.w / 2 / Math.abs(dx), dy === 0 ? Infinity : box.h / 2 / Math.abs(dy));
  return { x: cx + dx * scale, y: cy + dy * scale };
}

function arrowPath(arrow, boxesById, markerId) {
  const from = boxesById[arrow.from];
  const to = boxesById[arrow.to];
  const start = edgePoint(from, to.x + to.w / 2, to.y + to.h / 2);
  const edge = edgePoint(to, from.x + from.w / 2, from.y + from.h / 2);
  const length = Math.hypot(edge.x - start.x, edge.y - start.y) || 1;
  const end = { x: edge.x - ((edge.x - start.x) / length) * ARROW_GAP, y: edge.y - ((edge.y - start.y) / length) * ARROW_GAP };
  const dash = arrow.dashed ? ' stroke-dasharray="5 5"' : '';
  const line = `<line class="d-arrow" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}"${dash} marker-end="url(#${markerId})"/>`;
  if (!arrow.label) return line;
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  // Mostly vertical arrows have little room above their midpoint, so the
  // label sits beside the line instead.
  const vertical = Math.abs(end.y - start.y) > Math.abs(end.x - start.x);
  const position = vertical
    ? `x="${midX + 8}" y="${midY}" text-anchor="start" dominant-baseline="central"`
    : `x="${midX}" y="${midY - 7}" text-anchor="middle"`;
  return `${line}<text class="d-arrow-label" ${position}>${escapeHtml(arrow.label)}</text>`;
}

export function renderDiagram(spec, diagramId) {
  const markerId = `arrowhead-${diagramId}`;
  const boxesById = Object.fromEntries(spec.boxes.map((box) => [box.id, box]));
  const groups = (spec.groups ?? [])
    .map((group) => `<g class="d-group"><rect x="${group.x}" y="${group.y}" width="${group.w}" height="${group.h}" rx="14"/>
      <text class="d-group-label" x="${group.x + 12}" y="${group.y + 16}">${escapeHtml(group.label ?? '')}</text></g>`)
    .join('');
  const boxes = spec.boxes
    .map((box) => `<g class="d-box tone-${box.tone ?? 'neutral'}"><rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="10"/>
      ${textLines(box.label, box.x + box.w / 2, box.y + box.h / 2, 'd-label')}</g>`)
    .join('');
  const arrows = (spec.arrows ?? []).map((arrow) => arrowPath(arrow, boxesById, markerId)).join('');
  const notes = (spec.notes ?? [])
    .map((note) => `<text class="d-note tone-${note.tone ?? 'neutral'}" x="${note.x}" y="${note.y}" text-anchor="${note.anchor ?? 'middle'}">${escapeHtml(note.text)}</text>`)
    .join('');
  return `
    <svg class="diagram" viewBox="0 0 ${spec.width} ${spec.height}" role="img" aria-label="${escapeHtml(spec.alt)}">
      <defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" class="d-arrowhead"/></marker></defs>
      ${groups}${arrows}${boxes}${notes}
    </svg>`;
}

const MIN_FONT_PX = 9;

// Shrinks labels that would overflow their box or the canvas at the current (CSS-driven) font
// size. Text width scales linearly with font size, so it measures once and computes the size:
// Chrome does not refresh getBBox() of SVG text right after an inline font-size change, which
// rules out a measure-and-retry loop. Labels of one kind share one size, so a diagram never
// mixes sizes. Runs after the SVG is in the document.
export function fitDiagramText(root) {
  for (const svg of root.querySelectorAll('svg.diagram')) {
    if (!svg.checkVisibility()) continue;
    for (const text of svg.querySelectorAll('text')) text.style.fontSize = '';
    const [, , width] = svg.getAttribute('viewBox').split(' ').map(Number);
    const boxRatios = [...svg.querySelectorAll('.d-box')].map((box) => {
      const rect = box.querySelector('rect').getBBox();
      const text = box.querySelector('text').getBBox();
      return [box.querySelector('text'), Math.min((rect.width - 10) / text.width, (rect.height - 4) / text.height)];
    });
    applyShared(boxRatios);
    for (const kind of ['.d-note', '.d-arrow-label', '.d-group-label']) {
      applyShared([...svg.querySelectorAll(kind)].map((text) => [text, canvasRatio(text, width)]));
    }
  }
}

// How much a free-standing label may scale and still stay inside the canvas width, given
// which point its text-anchor pins in place.
function canvasRatio(text, width) {
  const box = text.getBBox();
  const anchor = text.getAttribute('text-anchor') ?? 'start';
  let room;
  if (anchor === 'middle') room = 2 * Math.min(box.x + box.width / 2, width - box.x - box.width / 2);
  else if (anchor === 'end') room = box.x + box.width;
  else room = width - box.x;
  return room / box.width;
}

function applyShared(items) {
  if (items.length === 0) return;
  const ratio = Math.min(...items.map(([, r]) => r));
  if (ratio >= 1) return;
  const current = parseFloat(getComputedStyle(items[0][0]).fontSize);
  const size = Math.max(MIN_FONT_PX, Math.floor(current * ratio * 2) / 2);
  for (const [text] of items) text.style.fontSize = `${size}px`;
}
