// Turns a left-to-right diagram spec into a top-to-bottom one for narrow screens: each column
// of boxes becomes a row and each row becomes a lane. Returns null when the turned diagram
// would not be better (already narrow, too many lanes, text pinned to a spot, a crossed box),
// and the caller keeps the original.
const WIDTH = 360;
const MARGIN = 10;
const MIN_COLUMNS = 3;
const MAX_LANES = 3;
const SINGLE_LANE_W = 190;
const LANE_W = 150;
const LANE_GAP = 16;
const ARROW_LANE_GAP = 32;
const LABELLED_LANE_GAP = 72;
const ROW_GAP = 32;
const LABELLED_DIAGONAL_ROW_GAP = 52;
const GROUP_PAD = 10;
const GROUP_LABEL_H = 22;
const LABEL_LINE_H = 17;
const LABEL_CHAR_W = 8;
const LABEL_PAD = 10;
const NOTE_LINE_H = 18;
const NOTE_CHAR_W = 7;
const NOTE_GAP = 12;
const CAPTION_CHARS = 46;

const inside = (box, group) => box.x >= group.x && box.y >= group.y
  && box.x + box.w <= group.x + group.w && box.y + box.h <= group.y + group.h;
const overlaps = (box, group) => box.x < group.x + group.w && box.x + box.w > group.x
  && box.y < group.y + group.h && box.y + box.h > group.y;

// Groups boxes whose spans overlap along one axis, in order: columns along x, lanes along y.
function clusters(boxes, start, size) {
  const found = [];
  for (const box of [...boxes].sort((a, b) => a[start] - b[start])) {
    const last = found.at(-1);
    if (last && box[start] < last.end) {
      last.ids.push(box.id);
      last.end = Math.max(last.end, box[start] + box[size]);
    } else {
      found.push({ ids: [box.id], end: box[start] + box[size] });
    }
  }
  return found.map((cluster) => cluster.ids);
}

function wrap(text, maxChars) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines.at(-1);
    if (line && line.length + word.length + 1 > maxChars) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

function wrapLabel(label, boxW) {
  const maxChars = Math.floor((boxW - LABEL_PAD) / LABEL_CHAR_W);
  return String(label).split('\n').flatMap((line) => wrap(line, maxChars));
}

// Whether the straight line between two box centers touches a third box (Liang-Barsky clip).
function crosses(from, to, box) {
  const x = from.x + from.w / 2;
  const y = from.y + from.h / 2;
  const dx = to.x + to.w / 2 - x;
  const dy = to.y + to.h / 2 - y;
  let enter = 0;
  let leave = 1;
  for (const [delta, low, high] of [[dx, box.x - x, box.x + box.w - x], [dy, box.y - y, box.y + box.h - y]]) {
    if (delta === 0) {
      if (low > 0 || high < 0) return false;
      continue;
    }
    enter = Math.max(enter, Math.min(low / delta, high / delta));
    leave = Math.min(leave, Math.max(low / delta, high / delta));
  }
  return enter < leave;
}

// Notes that point at a box sit beside it, and a note between two boxes sits beside the gap, on
// two lines at most. One too long for that room, or with its spot taken, becomes a caption.
function placeBoxNotes(notes, boxes, turned) {
  const beside = [];
  const captions = [];
  const taken = new Set();
  const middleY = (box) => box.y + box.h / 2;
  const distance = (box, note) => Math.abs(box.x + box.w / 2 - note.x);
  for (const note of notes) {
    const [nearest, second] = [...boxes].sort((a, b) => distance(a, note) - distance(b, note));
    const pointsAtBox = note.x >= nearest.x && note.x <= nearest.x + nearest.w;
    const box = turned[nearest.id];
    const centerY = pointsAtBox ? middleY(box) : (middleY(box) + middleY(turned[second.id])) / 2;
    const x = box.x + box.w + NOTE_GAP;
    const lines = wrap(note.text, Math.floor((WIDTH - x) / NOTE_CHAR_W));
    if (lines.length > 2 || taken.has(centerY)) {
      captions.push(note);
      continue;
    }
    taken.add(centerY);
    const firstY = centerY + 4 - ((lines.length - 1) * NOTE_LINE_H) / 2;
    beside.push(...lines.map((text, i) => ({ text, tone: note.tone, x, y: firstY + i * NOTE_LINE_H, anchor: 'start' })));
  }
  return { beside, captions };
}

function placeCaptions(notes, top) {
  let y = top;
  return notes.flatMap((note) => wrap(note.text, CAPTION_CHARS).map((text) => {
    y += NOTE_LINE_H;
    return { x: WIDTH / 2, y, text, tone: note.tone };
  }));
}

// The frame around the turned boxes a group owns.
function frame(label, boxes) {
  const x = Math.min(...boxes.map((box) => box.x)) - GROUP_PAD;
  const y = Math.min(...boxes.map((box) => box.y)) - GROUP_LABEL_H;
  const right = Math.max(...boxes.map((box) => box.x + box.w)) + GROUP_PAD;
  const bottom = Math.max(...boxes.map((box) => box.y + box.h)) + GROUP_PAD;
  return { label, x, y, w: right - x, h: bottom - y };
}

export function verticalSpec({ alt, boxes, arrows = [], groups = [], notes = [] }) {
  const columns = clusters(boxes, 'x', 'w');
  const lanes = clusters(boxes, 'y', 'h');
  if (columns.length < MIN_COLUMNS || lanes.length > MAX_LANES || arrows.length === 0) return null;
  if (columns.some((column) => lanes.some((lane) => lane.filter((id) => column.includes(id)).length > 1))) return null;

  // Several notes point at boxes, and only a single lane leaves room beside each box.
  const besideNotes = notes.length > 1;
  if (besideNotes && lanes.length > 1) return null;

  const members = groups.map((group) => boxes.filter((box) => inside(box, group)).map((box) => box.id));
  if (members.some((ids) => ids.length === 0)) return null;

  const columnOf = (id) => columns.findIndex((column) => column.includes(id));
  const sideways = arrows.filter((arrow) => columnOf(arrow.from) === columnOf(arrow.to));
  const labelledSideways = sideways.some((arrow) => arrow.label);
  if (labelledSideways && lanes.length > 2) return null;

  const laneOf = (id) => lanes.findIndex((lane) => lane.includes(id));
  const labelledDiagonal = arrows.some(({ from, to, label }) => label && columnOf(from) !== columnOf(to) && laneOf(from) !== laneOf(to));
  const rowGap = labelledDiagonal ? LABELLED_DIAGONAL_ROW_GAP : ROW_GAP;
  let laneGap = LANE_GAP;
  if (sideways.length) laneGap = labelledSideways ? LABELLED_LANE_GAP : ARROW_LANE_GAP;
  const edge = groups.length ? MARGIN + GROUP_PAD : MARGIN;
  const roomPerLane = (WIDTH - 2 * edge - laneGap * (lanes.length - 1)) / lanes.length;
  const boxW = Math.min(lanes.length === 1 ? SINGLE_LANE_W : LANE_W, roomPerLane);
  const usedW = boxW * lanes.length + laneGap * (lanes.length - 1);
  const left = besideNotes ? edge : (WIDTH - usedW) / 2;

  // A frame that starts or ends between two rows needs room for its edge and its label.
  const splitsRows = (upper, lower) => members.some((ids) => upper.some((id) => ids.includes(id)) !== lower.some((id) => ids.includes(id)));
  const byId = Object.fromEntries(boxes.map((box) => [box.id, box]));
  const turned = {};
  let y = groups.length ? MARGIN + GROUP_LABEL_H : MARGIN;
  let bottom = y;
  columns.forEach((column, index) => {
    // A box alone in its row takes the free room around it, when its lane is not at the edge.
    const center = left + laneOf(column[0]) * (boxW + laneGap) + boxW / 2;
    const alone = column.length === 1 && groups.length === 0 && Math.min(center, WIDTH - center) >= LANE_W / 2 + MARGIN;
    const w = alone ? Math.max(boxW, LANE_W) : boxW;
    const labels = column.map((id) => wrapLabel(byId[id].label, w));
    const h = Math.max(...labels.map((lines) => lines.length)) * LABEL_LINE_H + 16;
    column.forEach((id, i) => {
      turned[id] = { ...byId[id], label: labels[i].join('\n'), x: left + laneOf(id) * (boxW + laneGap) + (boxW - w) / 2, y, w, h };
    });
    bottom = y + h;
    const split = index + 1 < columns.length && splitsRows(column, columns[index + 1]);
    y = bottom + rowGap + (split ? GROUP_PAD + GROUP_LABEL_H : 0);
  });

  const turnedBoxes = boxes.map((box) => turned[box.id]);
  const isThird = (box, { from, to }) => box.id !== from && box.id !== to;
  if (arrows.some((arrow) => turnedBoxes.some((box) => isThird(box, arrow) && crosses(turned[arrow.from], turned[arrow.to], box)))) return null;

  // A frame that also covers a box it does not own would say something false.
  const frames = groups.map((group, index) => frame(group.label, members[index].map((id) => turned[id])));
  if (frames.some((group, index) => turnedBoxes.some((box) => !members[index].includes(box.id) && overlaps(box, group)))) return null;
  if (groups.length) bottom += GROUP_PAD;

  const { beside, captions } = besideNotes ? placeBoxNotes(notes, boxes, turned) : { beside: [], captions: notes };
  const captionLines = placeCaptions(captions, bottom + 6);
  if (captionLines.length) bottom = captionLines.at(-1).y;

  return { alt, width: WIDTH, height: bottom + MARGIN, boxes: turnedBoxes, arrows, groups: frames, notes: [...beside, ...captionLines] };
}
