// What the ground costs for each dot it paints, counted and not timed (docs/look.md): how many times its shader looks
// into a picture, and how often it works a soft noise out, at the twelve places of valley_look.js and a few more.
//   PLAY_PORT=5613 npm run play -- "?valley&quality=low" size=844x390 run=scripts/runs/ground_looks.js
// How it counts: the ground is drawn alone, into a picture of its own, once more with every look counted instead of a
// colour. (The looks for the sun's shadow are three's and not counted.) `ms` is how long this machine took to draw the
// ground by itself, the middle of five: only good for setting a before beside an after on the same quiet machine.
g.manual = true;
const PLACES = [
  ['The great avenue', 40], ['Long Street', 420], ['The old main street', 300], ['Fan Island street', 485], ['The white mountain road', 1060], ['The white mountain road', 4560], ['The maple hairpins', 230], ['The valley ring', 2080],
  ['Quay Street', 200], ['Over the sand', 500], ['The old main street', 40], ['The cliff road', 500], ['The dike road', 400], ['The moor road', 1500], ['The great avenue', 700], ['The west highway', 600],
];
const { renderer, scene, chase } = g;
const gl = renderer.getContext();
let terrain;
scene.traverse((o) => o.name === 'Terrain' && (terrain = o));
const [wide, high] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
const own = terrain.material;
const counting = own.clone();
counting.onBeforeCompile = (shader, r) => {
  own.onBeforeCompile(shader, r);
  let text = shader.fragmentShader.replace(/\btexture2D\s*\(/g, 'LOOK2(').replace(/\btextureGrad\s*\(/g, 'LOOKG(').replace(/float skyNoise\(vec2 p\) \{/, 'float skyNoise(vec2 p) {\n  noises += 1.0;');
  const end = text.lastIndexOf('}');
  text = `${text.slice(0, end)}\n  gl_FragColor = vec4(looks / 255.0, noises / 255.0, 1.0, 1.0);\n}`;
  shader.fragmentShader = `float looks = 0.0;\nfloat noises = 0.0;\n#define LOOK2(a, b) (looks += 1.0, texture(a, b))\n#define LOOKG(a, b, c, d) (looks += 1.0, textureGrad(a, b, c, d))\n${text}`;
};
counting.customProgramCacheKey = () => `counted-${own.customProgramCacheKey()}`;
const bytes = new Uint8Array(wide * high * 4);
const out = {};
const all = [];
for (const [title, metres] of PLACES) {
  const road = g.land.roads.find((r) => r.name === title);
  let [far, i] = [0, 1];
  for (; i < road.x.length - 1 && far < metres; i++) far += Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
  g.place(road.x[i], road.z[i], (Math.atan2(road.x[i - 1] - road.x[i], road.z[i - 1] - road.z[i]) * 180) / Math.PI);
  for (let n = 0; n < 3; n++) g.step(1 / 60, false);
  // Everything else out of the way for a moment.
  const hidden = [];
  scene.traverse((o) => {
    if (o !== terrain && (o.isMesh || o.isPoints || o.isLine) && o.layers.mask) hidden.push([o, o.layers.mask]), (o.layers.mask = 0);
  });
  const draw = () => {
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = false;
    renderer.setClearColor(0, 1);
    renderer.clear();
    renderer.render(scene, chase.camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  };
  draw();
  const took = [];
  for (let n = 0; n < 5; n++) {
    const from = performance.now();
    draw();
    took.push(performance.now() - from);
  }
  terrain.material = counting;
  draw();
  gl.readPixels(0, 0, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  terrain.material = own;
  for (const [o, mask] of hidden) o.layers.mask = mask;
  renderer.shadowMap.autoUpdate = true;
  let [dots, looks, noises, most] = [0, 0, 0, 0];
  for (let k = 0; k < bytes.length; k += 4) if (bytes[k + 2] > 200) (dots++, (looks += bytes[k]), (noises += bytes[k + 1]), (most = Math.max(most, bytes[k])));
  const row = { looks: +(looks / dots).toFixed(2), most, noises: +(noises / dots).toFixed(2), share: +(dots / (wide * high)).toFixed(2), ms: Math.round(took.sort((a, b) => a - b)[2]) };
  out[`${title} ${metres}`] = JSON.stringify(row);
  all.push(row);
}
const mean = (key) => +(all.reduce((sum, row) => sum + row[key], 0) / all.length).toFixed(2);
out.mean = JSON.stringify({ looks: mean('looks'), noises: mean('noises'), ms: mean('ms') });
return out;
