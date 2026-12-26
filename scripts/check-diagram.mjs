// Geometry rules of a diagram spec: known tones, boxes inside the canvas, arrows between real boxes.
export const TONES = new Set(['accent', 'primary', 'good', 'bad', 'warn', 'neutral']);
// Every diagram is drawn on the width of a phone, so its text never shrinks.
const CANVAS_WIDTH = 320;
const isNum = (value) => typeof value === 'number' && Number.isFinite(value);
const fits = (item, spec) => isNum(item.x) && isNum(item.y) && item.x >= 0 && item.y >= 0
  && (item.w === undefined || (isNum(item.w) && item.x + item.w <= spec.width))
  && (item.h === undefined || (isNum(item.h) && item.y + item.h <= spec.height));

export function checkDiagram(spec, fail) {
  if (!spec.alt) fail('diagrama sem alt');
  if (spec.width !== CANVAS_WIDTH || !isNum(spec.height)) fail(`diagrama precisa de width ${CANVAS_WIDTH} e height`);
  if (!Array.isArray(spec.boxes) || spec.boxes.length === 0) {
    fail('diagrama sem boxes');
    return;
  }
  const ids = new Set();
  for (const box of spec.boxes) {
    if (ids.has(box.id)) fail(`box id duplicado "${box.id}"`);
    ids.add(box.id);
    if (!box.label) fail(`box "${box.id}" sem label`);
    if (!isNum(box.w) || !isNum(box.h) || !fits(box, spec)) fail(`box "${box.id}" fora do canvas`);
    if (box.tone && !TONES.has(box.tone)) fail(`box "${box.id}" tone inválido`);
  }
  for (const group of spec.groups ?? []) {
    if (!fits(group, spec)) fail(`group "${group.label}" fora do canvas`);
  }
  for (const arrow of spec.arrows ?? []) {
    if (!ids.has(arrow.from) || !ids.has(arrow.to)) fail(`seta ${arrow.from}->${arrow.to} aponta para box inexistente`);
  }
  for (const note of spec.notes ?? []) {
    if (!note.text || !fits(note, spec) || note.x > spec.width || note.y > spec.height) fail('note fora do canvas');
    if (note.tone && !TONES.has(note.tone)) fail('note tone inválido');
  }
}
