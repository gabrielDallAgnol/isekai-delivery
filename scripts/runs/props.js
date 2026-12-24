// npm run play -- "?town&quality=low&blind" run=scripts/runs/props.js   The small things of the town from a command: the same places from the same eye each time, so a change to them can be set beside what was there before ("&tag=before" in the switches names the pictures before_*.jpg; without it they are props_*.jpg), then some of the things from close by. Pictures in scratch/shots. What is returned is what a frame costs from the car in the middle of the main street. (docs/town.md, "The small things".)
const asks = new URLSearchParams(location.search);
const tag = asks.get('tag') ?? 'props';
const places = {
  // The six that are looked at first: the main street, a shop front, the square, an inn's door, a farmyard, a storehouse in a back lane.
  street: [1.2, 2.0, 34, -1.5, 1.6, 8],
  shop: [-0.5, 1.6, 15.5, -7, 1.6, 10.5],
  square: [7, 2.4, -19, 24, 2.0, -40],
  inn: [22.5, 1.7, -39.5, 27.5, 1.9, -47],
  yard: [-8.5, 2.2, -136, -11.5, 1.0, -148],
  stores: [46.5, 1.8, 32, 38, 1.3, 22],
  // And more of the same.
  farm: [96, 2.2, -3, 108, 1.2, -11],
  lane: [-40.3, 1.8, 29, -42, 1.5, 15],
  gate: [1.5, 2.0, 119, 0, 2.6, 106],
  merchant: [-0.5, 1.6, 39, -6, 1.4, 33],
  tea: [26, 1.7, -27, 35, 1.3, -32.5],
  tower: [16, 1.8, -42, 10, 4.5, -52],
  rowhouse: [0.5, 1.6, 84, -5, 1.3, 76],
};
const close = {
  well: [16.5, 1.7, -27.5, 20, 1.0, -31.5],
  notice: [4.6, 1.7, -32.4, 8.2, 1.7, -36],
  cart: [31, 1.5, -38.5, 34, 0.7, -42],
  storehouse: [32, 1.7, 19, 36, 1.0, 13],
  rack: [-39, 1.7, 35, -44, 1.5, 30.5],
  rainbarrel: [-38.5, 1.6, 33.5, -36.3, 0.8, 30],
  casks: [-0.5, 1.6, 8, -6, 1.0, 4],
  crates: [-0.5, 1.6, 59, -6, 1.0, 55],
  gatelantern: [3, 1.8, 112, 4.2, 3.0, 106],
  bell: [10, 1.7, -44, 10, 7.4, -51.4],
};
g.names(false);
for (const [name, eye] of Object.entries(places)) {
  g.view(eye);
  await shot(`${tag}_${name}`);
}
// (From close by there is nothing to set them beside: before, most of these were not there.)
if (tag === 'props') {
  for (const [name, eye] of Object.entries(close)) {
    g.view(eye);
    await shot(`close_${name}`);
  }
}
g.view(null);
g.place(0, 8, 0);
for (let i = 0; i < 20; i++) g.step(1 / 60, false);
g.step(1 / 60);
const { meshes, calls, triangles } = g.state();
return { meshes, calls, triangles };
