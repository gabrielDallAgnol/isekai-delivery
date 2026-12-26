// PLAY_PORT=5613 npm run play -- "?valley&quality=low" size=844x390 run=scripts/runs/valley_pixels.js   What a frame asks of the graphics chip, at the ten heaviest places of the roads: calls and triangles of the picture and of the sun's shadow picture, and how many times each dot of the picture is painted, by what paints it.
// &at=0,-463,0;1091,986,28 for places of your own (metres east, south, degrees); &when=day,dusk,night,morning,winter for the hours; &shots takes each picture too (scratch/shots/pixels_1_day.jpg).
// How it counts: every material is built once more so that it paints a number instead of a colour, added to what is there, with the depth of things as it is. A dot that something nearer hides already is not painted, and not counted. What is cut out of its picture (leaves, grass) is worked out where nothing of it is seen, too: "tried" counts those dots as well.
g.manual = true;
const asked = new URLSearchParams(location.search);
const PLACES = (asked.get('at') ?? '1091,986,28;872,-1760,180;619,-1493,103;240,1359,0;0,-463,0;-1243,991,-68;530,17,70;-1531,128,-97;492,-1589,136;570,-726,102').split(';').map((at) => at.split(',').map(Number));
const WHENS = (asked.get('when') ?? 'day').split(',');
const { renderer, scene, chase } = g;
const gl = renderer.getContext();
const [wide, high] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
const dots = wide * high;

// ---- Who draws: the valley's part, and what it is within it.
const names = new Map();
const nameOf = (object, material) => {
  let part = '';
  for (let o = object; o && o !== scene; o = o.parent) part = o.name || part;
  const own = object.name && object.name !== part ? ` ${object.name.replace(/[\d_:,.-]+/g, ' ').trim()}` : '';
  const how = material.transparent ? ' (seen through)' : material.alphaTest > 0 ? ' (cut out)' : material.side === 1 ? ' (ink)' : '';
  return `${part || object.type}${own}${how}`;
};
let who = '';
let shadow = false;
const direct = renderer.renderBufferDirect;
renderer.renderBufferDirect = (camera, s, geometry, material, object, group) => {
  shadow = camera !== chase.camera && camera.isOrthographicCamera;
  who = camera === chase.camera || shadow ? nameOf(object, material) : '';
  direct(camera, s, geometry, material, object, group);
  who = '';
};

// ---- Every material again, painting a number.
let trying = false;
const source = gl.shaderSource.bind(gl);
gl.shaderSource = (shader, text) => {
  if (/#define COUNTING 1/.test(text) && gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER) {
    text = text.replace(/\bdiscard\b/g, '{ if (uTry < 0.5) discard; }');
    const end = text.lastIndexOf('}');
    // (The words that have to come first in a shader end at the first line about how exact its numbers are.)
    text = `${text.slice(0, end)}\n  gl_FragColor = vec4(1.0 / 255.0);\n}`.replace(/\bprecision \w+ float;/, (line) => `${line}\nuniform float uTry;`);
  }
  source(shader, text);
};
const rebuild = (to) => {
  scene.traverse((o) => {
    for (const m of [o.material ?? []].flat()) {
      if (to) m.defines = { ...m.defines, COUNTING: to };
      else if (m.defines) delete m.defines.COUNTING;
      m.needsUpdate = true;
    }
  });
};
let counted = null; // the four names that are painted now, each into a colour of its own
let sums = null;
for (const draw of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
  const was = gl[draw].bind(gl);
  gl[draw] = (...told) => {
    if (sums && who) {
      const many = draw === 'drawArrays' || draw === 'drawArraysInstanced' ? told[2] : told[1];
      const sum = (sums[shadow ? 'shadow' : 'seen'][who] ??= { calls: 0, triangles: 0 });
      sum.calls++;
      sum.triangles += (many / 3) * (draw === 'drawElementsInstanced' ? told[4] : draw === 'drawArraysInstanced' ? told[3] : 1);
    }
    if (!counted || shadow || !who) return was(...told);
    const k = counted.indexOf(who);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.colorMask(k === 0, k === 1, k === 2, k === 3);
    // (What is cut out is painted whole first, over the depth as it is, and then as it is seen, for its depth alone. Of what
    // is drawn in one go all of it counts as in front, so this is the most it can be.)
    if (trying && k >= 0 && who.endsWith('(cut out)')) {
      const say = gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM), 'uTry');
      const kept = gl.getParameter(gl.DEPTH_WRITEMASK);
      gl.uniform1f(say, 1);
      gl.depthMask(false);
      was(...told);
      gl.uniform1f(say, 0);
      gl.depthMask(kept);
      gl.colorMask(false, false, false, false);
    }
    was(...told);
    gl.colorMask(true, true, true, true);
  };
}
const read = new Uint8Array(dots * 4);
/** How often each of these names paints a dot, on the whole. */
const paints = (all) => {
  const out = {};
  for (let from = 0; from < all.length; from += 4) {
    counted = all.slice(from, from + 4);
    renderer.resetState();
    renderer.setRenderTarget(null);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, chase.camera);
    gl.readPixels(0, 0, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, read);
    const sum = [0, 0, 0, 0];
    for (let i = 0; i < read.length; i++) sum[i & 3] += read[i];
    counted.forEach((name, k) => (out[name] = sum[k] / dots));
  }
  counted = null;
  renderer.resetState();
  return out;
};

// ---- The places. (All of them for one kind of counting, and then for the next: it is the building of the materials that takes long.)
const told = {};
const round = (n, d = 2) => +n.toFixed(d);
const looks = WHENS.flatMap((when) => PLACES.map((place, k) => ({ when, place, k })));
const go = ({ when, place }) => {
  g.season(when === 'winter' ? 'winter' : when === 'autumn' ? 'autumn' : 'summer');
  g.hour({ dusk: 1, night: 2, morning: 3 }[when] ?? 0);
  g.place(...place);
  g.step(1 / 60, false);
};
for (const look of looks) {
  go(look);
  g.step(1 / 60);
  if (asked.has('shots')) await shot(`pixels_${look.k + 1}_${look.when}`);
  sums = { seen: {}, shadow: {} };
  renderer.render(scene, chase.camera);
  Object.assign(look, sums);
  sums = null;
}
rebuild(1);
for (const look of looks) {
  go(look);
  const all = Object.keys(look.seen);
  look.once = paints(all);
  trying = true;
  look.tried = paints(all.filter((name) => name.endsWith('(cut out)')));
  trying = false;
}
rebuild(0);
const total = (o, what) => Object.values(o).reduce((sum, one) => sum + one[what], 0);
for (const { when, place, seen, shadow: shade, once, tried = {} } of looks) {
  const all = Object.keys(seen);
  told[`${when} ${place.join(', ')}`] = {
    picture: `${total(seen, 'calls')} calls, ${Math.round(total(seen, 'triangles')).toLocaleString('en')} triangles`,
    shadows: `${total(shade, 'calls')} calls, ${Math.round(total(shade, 'triangles')).toLocaleString('en')} triangles`,
    'times each dot is painted': round(Object.values(once).reduce((a, b) => a + b, 0)),
    'and with what is cut out': round(all.reduce((sum, name) => sum + (tried[name] ?? once[name]), 0)),
    by: Object.fromEntries(all.sort((a, b) => (tried[b] ?? once[b]) - (tried[a] ?? once[a])).map((name) => [name, `${round(once[name], 3)}${name in tried ? ` (tried ${round(tried[name], 3)})` : ''}, ${seen[name].calls} calls, ${Math.round(seen[name].triangles)}`])),
    'by, shadows': Object.fromEntries(Object.entries(shade).sort((a, b) => b[1].triangles - a[1].triangles).map(([name, { calls, triangles }]) => [name, `${calls}, ${Math.round(triangles)}`])),
  };
}
return told;
