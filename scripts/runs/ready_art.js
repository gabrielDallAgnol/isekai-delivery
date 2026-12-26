// The owner's pictures made ready by the page's own code. Not run by itself: scripts/ready_art.mjs runs it and writes the
// files. Each of the garage's sheets comes back as one picture with its pieces side by side.
const { SLOTS, cutUp } = await import('/src/garage/art.ts');
const { WAYS } = await import('/src/garage/sheets.ts');
/** Dots left empty between two pieces: a format that loses a little lets one colour run into what is beside it. */
const GAP = 8;
const WIDE = 2048;
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.max(1, width), height: Math.max(1, height) });
const png = (canvas) => canvas.toDataURL('image/png').split(',')[1];
const out = { sheets: {} };
for (const slot of SLOTS) {
  if (slot === 'room') continue;
  const { pieces, says } = await cutUp(slot, '/');
  // (Row by row, the tallest first.)
  const order = [...pieces].sort((a, b) => b[1].height - a[1].height);
  const at = new Map();
  let [x, y, row, far] = [0, 0, 0, 0];
  for (const [name, piece] of order) {
    if (x && x + piece.width > WIDE) (x = 0), (y += row + GAP), (row = 0);
    at.set(name, [x, y]);
    x += piece.width + GAP;
    far = Math.max(far, x - GAP);
    row = Math.max(row, piece.height);
  }
  const all = canvasOf(far, y + row);
  const g = all.getContext('2d', { willReadFrequently: true });
  for (const [name, piece] of pieces) g.drawImage(piece, ...at.get(name));
  out.sheets[slot] = { names: WAYS[slot].names, says, pieces: pieces.map(([name, piece]) => [name, ...at.get(name), piece.width, piece.height]), png: pieces.length ? png(all) : null };
}
// Half as large, as src/valley/wallKit.ts makes them.
for (const [name, file] of [['wall_sheet', 'walls.jpg'], ['straw', 'roof.jpg']]) {
  const whole = await createImageBitmap(await (await fetch(`/art/house/${file}`)).blob());
  const half = canvasOf(Math.round(whole.width / 2), Math.round(whole.height / 2));
  half.getContext('2d', { willReadFrequently: true }).drawImage(whole, 0, 0, half.width, half.height);
  out[name] = png(half);
}
return JSON.stringify(out);
