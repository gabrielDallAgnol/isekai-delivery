// The car in the valley's own light, square, for the picture on a phone's home screen. scripts/icons.mjs runs this and cuts it
// to the sizes that are needed; by itself, to look for a better place or light:
//   npm run play -- "?valley&quality=high&hour=evening" size=1024x1024 run=scripts/runs/icon.js
// In the switches: `&road=Long Street&along=420&aside=2` is where she stands, `&turn=30` how far she is turned off the road,
// `&round=35&up=9` from how far round her nose and from how high she is seen, `&wide=6` how many metres the picture is wide.
const asked = new URLSearchParams(location.search);
const number = (name, or) => Number(asked.get(name) ?? or);
// (Chosen by looking: the low sun lies on her bonnet there, and a hill stands behind her against the sky.)
const road = g.land.roads.find((r) => r.name === (asked.get('road') ?? 'The white mountain road'));
const along = number('along', 1036);
let [far, i] = [0, 1];
for (; i < road.x.length - 1 && far < along; i++) far += Math.hypot(road.x[i] - road.x[i - 1], road.z[i] - road.z[i - 1]);
const heading = Math.atan2(-(road.x[i] - road.x[i - 1]), -(road.z[i] - road.z[i - 1])) + (number('turn', 86) * Math.PI) / 180;
const aside = number('aside', -3);
g.place(road.x[i] + Math.cos(heading) * aside, road.z[i] - Math.sin(heading) * aside, (heading * 180) / Math.PI);
const { chase, drive } = g;
const follow = chase.update.bind(chase);
const [round, up, wide, lens] = [(number('round', -38) * Math.PI) / 180, (number('up', 3.5) * Math.PI) / 180, number('wide', 5.7), number('lens', 34)];
chase.update = (dt) => {
  follow(dt);
  const { camera } = chase;
  camera.fov = lens;
  const off = wide / 2 / Math.tan((lens * Math.PI) / 360);
  // (Her nose looks along her heading: the eye stands so far round from it.)
  const at = heading + round;
  camera.position.set(drive.x - Math.sin(at) * off * Math.cos(up), drive.y + number('look', 0.95) + Math.sin(up) * off, drive.z - Math.cos(at) * off * Math.cos(up));
  camera.lookAt(drive.x, drive.y + number('look', 0.95), drive.z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
};
for (let n = 0; n < 40; n++) g.step(1 / 60, n > 36);
await shot(asked.get('name') ?? 'icon');
return { road: road.name, x: Math.round(drive.x), z: Math.round(drive.z) };
