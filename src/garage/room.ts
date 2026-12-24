import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { snapshot } from '../labs/house/standIns';
import { addInk, toonMaterial } from '../look/toon';
import { DESK, DOOR, garageCamera, PICTURE, RACK, ROOM, SCREEN, SPOTS, TABLE } from './place';

/**
 * The garage, built once in 3D from the numbers in place.ts and drawn once from the painter's eye. The same shapes make
 * two pictures:
 *
 *   the guide     every shape in plain grey with a thin line round it: the block-out the owner paints over
 *   the stand-in  the same shapes in colour, lit by the room's lamps: what is shown until he has painted it
 *
 * Because it is one set of shapes, whatever is right in the stand-in is right in the guide, and in a painting that
 * keeps to the guide. The places things are put in later (the rack's shelves, the hooks, the poster's place, the floor
 * corner) are left empty in both.
 */

const PX = 150;
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
function sheet(wide: number, high: number, paint: Paint): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(8, Math.round(wide * PX));
  canvas.height = Math.max(8, Math.round(high * PX));
  paint(canvas.getContext('2d')!, canvas.width, canvas.height);
  return canvas;
}
function randoms(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Ribbed steel sheet standing upright, painted, with a darker band along the bottom and a few runs of rust. */
function ribbed(wide: number, high: number, seed: number, upper: string, lower: string): HTMLCanvasElement {
  const rand = randoms(seed);
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = upper;
    g.fillRect(0, 0, w, h);
    const split = h - 1.05 * PX;
    g.fillStyle = lower;
    g.fillRect(0, split, w, h - split);
    const rib = 0.16 * PX;
    for (let x = 0; x < w; x += rib) {
      g.fillStyle = 'rgba(30,28,34,0.16)';
      g.fillRect(x, 0, rib * 0.34, h);
      g.fillStyle = 'rgba(255,250,235,0.13)';
      g.fillRect(x + rib * 0.5, 0, rib * 0.2, h);
      g.fillStyle = 'rgba(26,22,24,0.55)';
      g.fillRect(x, 0, 1.6, h);
    }
    for (let i = 0; i < wide * 2.2; i++) {
      const [x, y, long] = [rand() * w, rand() < 0.5 ? split + rand() * 20 : rand() * h * 0.2, (0.15 + rand() * 0.5) * PX];
      const run = g.createLinearGradient(0, y, 0, y + long);
      run.addColorStop(0, 'rgba(136,82,48,0.5)');
      run.addColorStop(1, 'rgba(136,82,48,0)');
      g.fillStyle = run;
      g.fillRect(x, y, 3 + rand() * 7, long);
    }
    g.fillStyle = 'rgba(26,22,24,0.7)';
    g.fillRect(0, split - 2, w, 3.5);
  });
}

/** The roller door's slats, shut. */
function slats(wide: number, high: number): HTMLCanvasElement {
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = '#9aa7a8';
    g.fillRect(0, 0, w, h);
    const slat = 0.115 * PX;
    for (let y = 0; y < h; y += slat) {
      g.fillStyle = 'rgba(255,255,248,0.2)';
      g.fillRect(0, y + slat * 0.1, w, slat * 0.26);
      g.fillStyle = 'rgba(38,44,52,0.24)';
      g.fillRect(0, y + slat * 0.62, w, slat * 0.38);
      g.fillStyle = 'rgba(24,24,28,0.75)';
      g.fillRect(0, y, w, 2);
    }
    g.fillStyle = '#6d787b';
    g.fillRect(0, h - 0.14 * PX, w, 0.14 * PX);
    g.fillStyle = '#1b1a1e';
    g.fillRect(0, h - 0.14 * PX, w, 2.5);
    g.fillRect(0, h - 5, w, 5);
    for (const x of [0.3, 0.7]) g.fillRect(w * x - 22, h - 0.1 * PX, 44, 8);
  });
}

/** A concrete floor: poured in squares, brushed, with old oil. */
function concrete(wide: number, deep: number): HTMLCanvasElement {
  const rand = randoms(911);
  return sheet(wide, deep, (g, w, h) => {
    g.fillStyle = '#8d8a84';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 210; i++) {
      g.fillStyle = ['rgba(162,157,148,0.18)', 'rgba(112,110,108,0.17)', 'rgba(146,140,128,0.16)'][Math.floor(rand() * 3)];
      g.beginPath();
      g.ellipse(rand() * w, rand() * h, 70 + rand() * 210, 8 + rand() * 26, 0, 0, 6.29);
      g.fill();
    }
    for (let i = 0; i < 9; i++) {
      const [x, y] = [rand() * w, rand() * h];
      for (let k = 0; k < 3; k++) {
        g.fillStyle = 'rgba(58,54,54,0.13)';
        g.beginPath();
        g.ellipse(x + rand() * 26, y + rand() * 16, 26 + rand() * 44, 14 + rand() * 24, rand() * 3, 0, 6.29);
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(40,38,40,0.55)';
    g.lineWidth = 2.5;
    for (const x of [w * 0.12, w * 0.88]) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (const y of [h * 0.12, h * 0.62]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  });
}

/** The turntable's top: only rings, so that it looks the same however far it has turned. */
function plate(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  const ring = (r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(512, 512, r * 512, 0, 6.29);
    g.fill();
  };
  ring(1, '#2a2b30');
  ring(0.985, '#6f767b');
  ring(0.945, '#2a2b30');
  ring(0.937, '#868d90');
  ring(0.71, '#5f666b');
  ring(0.703, '#7f868a');
  ring(0.37, '#5f666b');
  ring(0.363, '#878e91');
  ring(0.05, '#2a2b30');
  ring(0.04, '#5f666b');
  return canvas;
}

/** The town at night in the window: dark blue, roofs, a few lit panes. */
function nightWindow(wide: number, high: number): HTMLCanvasElement {
  const rand = randoms(53);
  return sheet(wide, high, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#22315a');
    sky.addColorStop(1, '#5b5f8c');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let x = -20, i = 0; x < w; i++) {
      const [bw, bh] = [40 + rand() * 60, h * (0.25 + rand() * 0.3)];
      g.fillStyle = i % 2 ? '#1d2544' : '#262f52';
      g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = '#f2c777';
      if (rand() < 0.7) g.fillRect(x + bw * 0.3, h - bh * 0.7, 9, 12);
      x += bw;
    }
  });
}

/** Draw the room. `plain` gives the guide. */
export function garageView(renderer: THREE.WebGLRenderer, plain: boolean): HTMLCanvasElement {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(plain ? 0xd7d7d7 : 0x16141a);
  const inkWide = plain ? 0.011 : 0.02;
  /** A colour in the stand-in; in the guide the grey it is given, or one worked out from how light the colour is. */
  const colour = (hex: number, grey?: number): THREE.Material => {
    if (!plain) return toonMaterial({ color: hex, rimStrength: 0.06 });
    const c = new THREE.Color(hex);
    const g = grey ?? 0.42 + 0.5 * Math.sqrt(0.3 * c.r + 0.6 * c.g + 0.1 * c.b);
    return new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(g, g, g, THREE.SRGBColorSpace) });
  };
  const worn = (make: () => HTMLCanvasElement, grey: number): THREE.Material => (plain ? colour(0, grey) : toonMaterial({ map: pictureTexture(make()), rimStrength: 0 }));
  /** Something that gives light: as bright as it is painted. */
  const lit = (hex: number): THREE.Material => (plain ? colour(0xffffff, 0.95) : new THREE.MeshBasicMaterial({ color: hex }));
  const put = <T extends THREE.Mesh>(mesh: T, x: number, y: number, z: number, ink = inkWide): T => {
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    if (ink) addInk(mesh, ink);
    return mesh;
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, ink = inkWide) => put(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, ink);
  const rod = (r: number, long: number, x: number, y: number, z: number, m: THREE.Material, ink = inkWide * 0.7, r2 = r) => put(new THREE.Mesh(new THREE.CylinderGeometry(r2, r, long, 22), m), x, y, z, ink);
  const flat = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material, turn = 0) => {
    const mesh = put(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, 0);
    mesh.rotation.y = turn;
    return mesh;
  };
  const { left: L, right: R, far: F, near: N, wall: W } = ROOM;
  const wide = R - L;
  const deep = N - F;
  const midZ = (F + N) / 2;
  const steel = colour(0x5c666e);
  const dark = colour(0x2f3036, 0.45);
  const wood = colour(0xa9835a);
  const pale = colour(0xd8cfb6);

  // ---- Light: two tubes along the ceiling, the desk's lamp, the glow of the screen.
  if (plain) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa0a0a0, 2.6));
    const from = new THREE.DirectionalLight(0xffffff, 1.0);
    from.position.set(-3, 9, 7);
    scene.add(from);
  } else {
    scene.add(new THREE.HemisphereLight(0xe6ecf2, 0x6a5d52, 1.75));
    const lamp = new THREE.DirectionalLight(0xfff1da, 1.9);
    lamp.position.set(0.8, 9, TABLE.z + 4.2);
    lamp.target.position.set(0, 0, TABLE.z - 1);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    Object.assign(lamp.shadow.camera, { near: 5.6, far: 16, left: -7, right: 7, top: 7, bottom: -7 });
    lamp.shadow.radius = 5;
    lamp.shadow.bias = -0.0006;
    lamp.shadow.normalBias = 0.03;
    scene.add(lamp, lamp.target);
    const desk = new THREE.PointLight(0xffb562, 2.6, 3.4, 1.6);
    desk.position.set(DESK.x - 0.5, 1.35, DESK.z + 0.5);
    const glow = new THREE.PointLight(0x8fe0b8, 0.9, 1.8, 1.6);
    glow.position.set(SCREEN.x, SCREEN.y, SCREEN.z + 0.5);
    scene.add(desk, glow);
  }

  // ---- Floor, turntable, walls.
  const floor = flat(wide, deep, 0, 0, midZ, worn(() => concrete(wide, deep), 0.72));
  floor.rotation.set(-Math.PI / 2, 0, 0);
  const table = put(new THREE.Mesh(new THREE.CircleGeometry(TABLE.radius, 72), worn(plate, 0.8)), TABLE.x, 0.006, TABLE.z, 0);
  table.rotation.x = -Math.PI / 2;
  if (plain) {
    for (const r of [TABLE.radius, TABLE.radius * 0.94]) {
      const ring = put(new THREE.Mesh(new THREE.RingGeometry(r - 0.02, r, 96), colour(0, 0.3)), TABLE.x, 0.01, TABLE.z, 0);
      ring.rotation.x = -Math.PI / 2;
    }
  }
  const far = (x0: number, x1: number, y0: number, y1: number) => flat(x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, F, worn(() => ribbed(x1 - x0, y1 - y0, Math.round(x1 * 100 + 900), '#c6c0a8', '#6f8a84'), 0.83));
  far(L, DOOR.left, 0, W);
  far(DOOR.right, R, 0, W);
  if (plain) flat(DOOR.right - DOOR.left, W - DOOR.top, 0, (W + DOOR.top) / 2, F, colour(0, 0.83));
  else flat(DOOR.right - DOOR.left, W - DOOR.top, 0, (W + DOOR.top) / 2, F, worn(() => sheet(2.8, 0.65, (g, w, h) => ((g.fillStyle = '#c6c0a8'), g.fillRect(0, 0, w, h))), 0.83));
  for (const [x, turn, seed] of [[L, Math.PI / 2, 5], [R, -Math.PI / 2, 9]] as const) flat(deep, W, x, W / 2, midZ, worn(() => ribbed(deep, W, seed * 31, '#bdb79f', '#66807b'), 0.77), turn);

  // ---- The roller door, shut; its two rails, and the long box its curtain winds up into.
  flat(DOOR.right - DOOR.left, DOOR.top, 0, DOOR.top / 2, F + 0.004, worn(() => slats(DOOR.right - DOOR.left, DOOR.top), 0.9));
  if (plain) for (let y = 0.23; y < DOOR.top; y += 0.23) box(DOOR.right - DOOR.left, 0.012, 0.004, 0, y, F + 0.01, colour(0, 0.6), 0);
  for (const s of [-1, 1]) box(0.13, DOOR.top, 0.1, s * (DOOR.right + 0.065), DOOR.top / 2, F + 0.05, steel);
  box(DOOR.right - DOOR.left + 0.5, 0.4, 0.42, 0, DOOR.top + 0.2, F + 0.21, colour(0x7f8c8e));

  // ---- The steel frame and the roof: two pairs of posts, a beam across each pair, sheets above. (None of it
  // throws a shadow: the lamps hang under it.)
  for (const z of [F + 0.1, F + 3.1]) {
    for (const s of [-1, 1]) box(0.16, W, 0.16, s > 0 ? R - 0.08 : L + 0.08, W / 2, z, steel);
    box(wide, 0.2, 0.14, 0, W - 0.02, z, steel).castShadow = false;
  }
  const roof = flat(wide, deep, 0, W + 0.42, midZ, worn(() => ribbed(wide, deep, 77, '#7d7a72', '#7d7a72'), 0.66));
  roof.rotation.set(Math.PI / 2, 0, 0);
  roof.castShadow = false;
  for (const s of [-1, 1]) flat(deep, 0.5, s > 0 ? R : L, W + 0.22, midZ, colour(0x6d6a62, 0.6), s > 0 ? -Math.PI / 2 : Math.PI / 2);
  flat(wide, 0.5, 0, W + 0.22, F, colour(0x6d6a62, 0.6));
  for (const x of [-1.6, 0, 1.6]) box(0.08, 0.12, deep, x, W + 0.24, midZ, steel, inkWide * 0.7).castShadow = false;
  for (const s of [-1, 1]) {
    box(0.2, 0.07, 2.5, s * 1.25, W - 0.2, TABLE.z + 0.4, pale).castShadow = false;
    const tube = rod(0.034, 2.36, s * 1.25, W - 0.26, TABLE.z + 0.4, lit(0xfffbe8), 0);
    tube.rotation.x = Math.PI / 2;
    tube.castShadow = false;
  }

  // ---- The desk and the old computer: a deep pale box of a screen on a flat case, keys, a mouse, a lamp, a mug.
  const { x: dx, z: dz, wide: dw, deep: dd, high: dh } = DESK;
  box(dw, 0.05, dd, dx, dh - 0.025, dz, wood);
  for (const s of [-1, 1]) box(0.05, dh - 0.05, dd - 0.06, dx + s * (dw / 2 - 0.05), (dh - 0.05) / 2, dz, wood);
  box(0.42, dh - 0.12, dd - 0.1, dx + dw / 2 - 0.3, (dh - 0.05) / 2, dz, colour(0x7c8a8c));
  for (let i = 0; i < 3; i++) box(0.38, 0.17, 0.01, dx + dw / 2 - 0.3, 0.14 + i * 0.2, dz + dd / 2 - 0.045, colour(0x8c9a9b), inkWide * 0.6);
  const beige = colour(0xd9d0b4);
  box(0.56, 0.12, 0.46, SCREEN.x, dh + 0.06, dz - 0.04, beige);
  box(0.24, 0.02, 0.01, SCREEN.x + 0.12, dh + 0.07, dz + 0.195, dark, 0);
  box(0.58, 0.46, 0.4, SCREEN.x, SCREEN.y, SCREEN.z - 0.215, beige);
  box(SCREEN.wide + 0.05, SCREEN.high + 0.05, 0.012, SCREEN.x, SCREEN.y + 0.015, SCREEN.z - 0.012, dark, 0);
  flat(SCREEN.wide, SCREEN.high, SCREEN.x, SCREEN.y + 0.015, SCREEN.z, plain ? colour(0, 0.35) : new THREE.MeshBasicMaterial({ color: 0x2a5a48 }));
  box(0.46, 0.03, 0.17, SCREEN.x - 0.02, dh + 0.016, dz + 0.26, beige, inkWide * 0.7);
  box(0.4, 0.012, 0.11, SCREEN.x - 0.02, dh + 0.036, dz + 0.255, pale, 0);
  box(0.06, 0.03, 0.09, SCREEN.x + 0.33, dh + 0.016, dz + 0.26, beige, inkWide * 0.6);
  rod(0.075, 0.025, dx - 0.66, dh + 0.013, dz - 0.05, dark);
  rod(0.011, 0.44, dx - 0.66, dh + 0.22, dz - 0.05, dark, 0.006);
  const shade = rod(0.12, 0.13, dx - 0.6, dh + 0.45, dz + 0.02, colour(0x3f7d6c), inkWide * 0.8, 0.05);
  shade.rotation.set(0.25, 0, -0.35);
  rod(0.036, 0.085, dx - 0.4, dh + 0.043, dz + 0.24, colour(0xc4543c), inkWide * 0.6);
  // (A stool, pushed in at the desk's near side.)
  rod(0.17, 0.06, dx - 0.2, 0.47, dz + 0.72, colour(0xb5483a));
  rod(0.025, 0.44, dx - 0.2, 0.22, dz + 0.72, dark);
  rod(0.2, 0.03, dx - 0.2, 0.015, dz + 0.72, dark);

  // ---- The poster's place: only two dark clips on the wall. The hooks: a short bar and a peg each.
  const place = SPOTS.poster.at;
  for (const s of [-1, 1]) box(0.05, 0.03, 0.02, place.x + s * 0.2, place.y + 0.46, F + 0.02, dark, 0);
  for (const hook of [SPOTS.hook_a, SPOTS.hook_b]) {
    box(0.03, 0.09, 0.26, L + 0.03, hook.at.y + 0.05, hook.at.z, wood, inkWide * 0.6);
    rod(0.012, 0.12, L + 0.09, hook.at.y + 0.04, hook.at.z, dark, 0.005).rotation.z = Math.PI / 2;
  }

  // ---- The rack: four posts, two shelves and a top board, all empty.
  const { x: rx, z: rz, wide: rw, deep: rd } = RACK;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, RACK.top, 0.05, rx + sx * (rw / 2 - 0.025), RACK.top / 2, rz + sz * (rd / 2 - 0.025), steel, inkWide * 0.8);
  for (const y of RACK.shelves) box(rw - 0.06, 0.04, rd, rx, y - 0.02, rz, wood, inkWide * 0.8);
  box(rw + 0.06, 0.05, rd + 0.04, rx, RACK.top + 0.005, rz, wood);

  // ---- What is always there. Left wall, near the eye: a tall red chest of drawers. Right wall: a window, a bench with
  // a vice, a board of tools. An oil drum. All of it against the walls, clear of the turntable.
  const red = colour(0xb8432f);
  box(0.5, 0.92, 0.9, L + 0.3, 0.52, -5.55, red);
  for (let i = 0; i < 5; i++) {
    box(0.012, 0.13, 0.82, L + 0.556, 0.2 + i * 0.165, -5.55, colour(0xcb5540), inkWide * 0.5);
    box(0.02, 0.018, 0.5, L + 0.57, 0.235 + i * 0.165, -5.55, pale, 0);
  }
  for (const s of [-1, 1]) rod(0.05, 0.06, L + 0.45, 0.05, -5.55 + s * 0.36, dark).rotation.x = Math.PI / 2;
  const benchZ = -6.15;
  box(0.6, 0.06, 1.9, R - 0.32, 0.86, benchZ, wood);
  for (const s of [-1, 1]) box(0.5, 0.8, 0.06, R - 0.3, 0.42, benchZ + s * 0.85, steel);
  box(0.5, 0.04, 1.7, R - 0.3, 0.3, benchZ, wood, inkWide * 0.7);
  box(0.16, 0.12, 0.2, R - 0.48, 0.95, benchZ - 0.6, colour(0x3f6f74));
  box(0.05, 0.1, 0.16, R - 0.6, 0.98, benchZ - 0.6, steel);
  for (const [z, c] of [[-0.1, 0xd9a441], [0.14, 0x4f7f86], [0.36, 0xb8432f]] as const) rod(0.07, 0.17, R - 0.2, 0.975, benchZ + z, colour(c), inkWide * 0.7);
  box(0.03, 0.74, 1.6, R - 0.02, 1.62, benchZ, colour(0x8a6a48));
  for (let i = 0; i < 7; i++) box(0.018, 0.24 + ((i * 5) % 4) * 0.06, 0.05, R - 0.05, 1.7 - ((i * 5) % 4) * 0.03, benchZ - 0.66 + i * 0.22, i % 3 ? steel : colour(0xd9a441), inkWide * 0.5);
  const WINDOW = -8.75;
  flat(1.1, 0.7, R - 0.02, 1.95, WINDOW, plain ? colour(0, 0.55) : new THREE.MeshBasicMaterial({ map: pictureTexture(nightWindow(1.1, 0.7)) }), -Math.PI / 2);
  for (const s of [-1, 1]) {
    box(0.05, 0.05, 1.2, R - 0.03, 1.95 + s * 0.36, WINDOW, pale, inkWide * 0.6);
    box(0.05, 0.76, 0.05, R - 0.03, 1.95, WINDOW + s * 0.57, pale, inkWide * 0.6);
  }
  box(0.05, 0.7, 0.04, R - 0.03, 1.95, WINDOW, pale, inkWide * 0.6);
  rod(0.27, 0.82, L + 0.42, 0.42, -6.75, colour(0x3f6f8a));
  for (const y of [0.28, 0.56]) rod(0.28, 0.025, L + 0.42, y, -6.75, colour(0x4f83a0), 0);
  const canvas = snapshot(renderer, scene, garageCamera(), PICTURE.width, PICTURE.height);
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      (m as THREE.MeshToonMaterial).map?.dispose();
      m.dispose();
    }
  });
  return canvas;
}
