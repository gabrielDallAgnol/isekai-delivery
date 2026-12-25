// Is the valley still the very same thing? Everything that was made, as one short number for each part: its shapes, where
// each of its many trees and stones stands, its pictures, and what a car runs into. Before and after a change to HOW it is
// made (not to what), the two lists have to be the same, letter for letter:
//   npm run play -- "?valley&quality=low&without=" run=scripts/runs/valley_same.js
//   npm run play -- "?valley&quality=low&pace=4" run=scripts/runs/valley_same.js      (made a little at a time, as behind the garage)
// With `pace` it also says the longest piece of work of each part, milliseconds: how long a page behind which it is made
// stands still.
g.manual = true;
const PLACES = [[0, 150, 0], [0, -470, 0], [-1250, -900, 40], [900, 300, -90]];
let h = 0;
const eat = (n) => (h = Math.imul(h ^ n, 16777619) >>> 0);
const array = (a) => {
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  eat(bytes.length);
  // (Four bytes at a time; the last few by themselves.)
  const whole = bytes.length >> 2;
  const words = bytes.byteOffset % 4 ? new Uint32Array(bytes.slice(0, whole * 4).buffer) : new Uint32Array(bytes.buffer, bytes.byteOffset, whole);
  for (let i = 0; i < whole; i++) h = Math.imul(h ^ words[i], 16777619) >>> 0;
  for (let i = whole * 4; i < bytes.length; i++) eat(bytes[i]);
};
const pictures = new Map();
const picture = (t) => {
  if (!t?.isTexture || pictures.has(t)) return;
  pictures.set(t, true);
  const im = t.image;
  // (What was painted beside the page comes as bare pixels, and of a lamp only how bright it is: read as what a canvas would say.)
  if (im?.data && t.flipY && im.data.length === im.width * im.height) return array(Uint8Array.from({ length: im.data.length * 4 }, (_, i) => (i % 4 === 3 ? 255 : im.data[i >> 2])));
  if (im?.data) return array(im.data);
  if (im instanceof HTMLCanvasElement || im instanceof ImageBitmap || im instanceof HTMLImageElement) {
    const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    array(x.getImageData(0, 0, im.width, im.height).data);
  }
};
// (The page has gone by its own clock until now, for longer or shorter: from far away everything is built anew.)
g.place(900, -1500, 0);
for (let i = 0; i < 30; i++) g.step(1 / 60, false);
const out = {};
for (const [k, at] of PLACES.entries()) {
  g.place(...at);
  for (let i = 0; i < 4; i++) g.step(1 / 60, false);
  for (const part of g.parts) {
    h = 2166136261;
    part.object.traverse((o) => {
      if (!o.isMesh) return;
      eat(+o.visible);
      const { attributes, index, drawRange } = o.geometry;
      for (const name of Object.keys(attributes).sort()) {
        const a = attributes[name];
        // (Of what stands many times, only as many as there are: the rest of the list is left over from before.)
        if (a.isInstancedBufferAttribute && Number.isFinite(o.geometry.instanceCount)) array(a.array.subarray(0, o.geometry.instanceCount * a.itemSize));
        else array(a.isInterleavedBufferAttribute ? a.data.array : a.array);
      }
      if (index) array(index.array);
      eat(drawRange.start), eat(drawRange.count === Infinity ? 0 : drawRange.count);
      if (o.isInstancedMesh) eat(o.count), array(o.instanceMatrix.array.subarray(0, o.count * 16));
      if (k) return;
      for (const m of [o.material].flat()) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u.value)]) picture(v);
    });
    (out[part.name] ??= []).push(h.toString(36));
  }
  h = 2166136261;
  for (let x = -40; x <= 40; x += 20) for (let z = -40; z <= 40; z += 20) {
    g.obstacles.gather(at[0] + x, at[1] + z);
    for (const p of [...g.obstacles.nearPosts, ...g.obstacles.nearBlocks]) for (const v of Object.values(p)) if (typeof v === 'number') eat(Math.round(v * 1000));
  }
  (out.obstacles ??= []).push(h.toString(36));
}
return { same: Object.fromEntries(Object.entries(out).map(([name, list]) => [name, list.join(' ')])), madeIn: g.madeIn, longestPiece: g.pieces };
