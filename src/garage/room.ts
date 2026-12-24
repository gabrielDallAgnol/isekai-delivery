import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import { snapshot } from '../labs/house/standIns';
import { addInk, toonMaterial } from '../look/toon';
import { DESK, DOOR, garageCamera, PICTURE, RACK, ROOM, SCREEN, SPOTS, STEP, TABLE } from './place';

/**
 * The garage, built once in 3D from the numbers in place.ts and drawn once from the painter's eye. The same shapes make
 * two pictures:
 *
 *   the guide     every shape in plain grey with a thin line round it: the block-out the owner paints over
 *   the stand-in  the same shapes in colour, lit by the room's lamps, with the glow of the lamps and a sheen on the floor
 *                 laid over it by hand: what is shown until he has painted it
 *
 * Because it is one set of shapes, whatever is right in the stand-in is right in the guide, and in a painting that
 * keeps to the guide. The places things are put in later (the rack's shelves, the hooks, the poster's place, the floor
 * corner) are left empty in both.
 *
 * It is a workshop and a home: a steel shed on a wooden frame, tools down the right, and on the left a raised floor with
 * paper doors where the mechanic takes their shoes off.
 */

const PX = 170;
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
/** Broad strokes of a brush laid along a surface, in a few tones: what stops a colour from being one flat colour. */
function strokes(g: CanvasRenderingContext2D, w: number, h: number, seed: number, tones: string[], many: number, long: number, thick: number, upright = false): void {
  const rand = randoms(seed);
  g.lineCap = 'round';
  for (let i = 0; i < many; i++) {
    const [x, y, l] = [rand() * w, rand() * h, long * (0.4 + rand())];
    g.strokeStyle = tones[Math.floor(rand() * tones.length)];
    g.lineWidth = thick * (0.4 + rand());
    g.beginPath();
    g.moveTo(x, y);
    if (upright) g.quadraticCurveTo(x + (rand() - 0.5) * thick, y + l / 2, x, y + l);
    else g.quadraticCurveTo(x + l / 2, y + (rand() - 0.5) * thick, x + l, y);
    g.stroke();
  }
}

/** Ribbed steel sheet standing upright, painted, with a darker band along the bottom, screw heads and runs of rust. */
function ribbed(wide: number, high: number, seed: number, upper: string, lower: string | null): HTMLCanvasElement {
  const rand = randoms(seed);
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = upper;
    g.fillRect(0, 0, w, h);
    strokes(g, w, h, seed + 1, ['rgba(255,240,205,0.10)', 'rgba(92,72,60,0.08)', 'rgba(120,130,120,0.08)'], wide * 26, h * 0.45, 26, true);
    const split = lower ? h - 1.1 * PX : h;
    if (lower) {
      g.fillStyle = lower;
      g.fillRect(0, split, w, h - split);
      g.save();
      g.beginPath();
      g.rect(0, split, w, h - split);
      g.clip();
      g.translate(0, split);
      strokes(g, w, h - split, seed + 2, ['rgba(190,220,200,0.09)', 'rgba(20,34,38,0.13)'], wide * 14, 0.6 * PX, 22, true);
      g.restore();
    }
    const rib = 0.17 * PX;
    for (let x = 0; x < w; x += rib) {
      const shade = g.createLinearGradient(x, 0, x + rib, 0);
      shade.addColorStop(0, 'rgba(26,22,28,0.34)');
      shade.addColorStop(0.3, 'rgba(26,22,28,0.05)');
      shade.addColorStop(0.55, 'rgba(255,248,228,0.17)');
      shade.addColorStop(1, 'rgba(26,22,28,0.12)');
      g.fillStyle = shade;
      g.fillRect(x, 0, rib, h);
      g.fillStyle = 'rgba(26,20,24,0.5)';
      g.fillRect(x, 0, 1.8 + (rand() < 0.2 ? 1 : 0), h);
    }
    for (const y of [h * 0.12, split - 0.16 * PX, h * 0.52]) for (let x = rib * 0.5; x < w; x += rib * 3) {
      g.fillStyle = 'rgba(40,32,32,0.6)';
      g.beginPath();
      g.arc(x, y, 2.6, 0, 6.29);
      g.fill();
    }
    for (let i = 0; i < wide * 2.6; i++) {
      const [x, y, long] = [Math.round(rand() * (w / rib)) * rib, rand() < 0.6 ? split - 4 + rand() * 10 : rand() * h * 0.5, (0.15 + rand() * 0.55) * PX];
      const run = g.createLinearGradient(0, y, 0, y + long);
      run.addColorStop(0, 'rgba(142,80,42,0.55)');
      run.addColorStop(1, 'rgba(142,80,42,0)');
      g.fillStyle = run;
      g.fillRect(x, y, 3 + rand() * 9, long);
    }
    if (lower) {
      g.fillStyle = 'rgba(26,22,24,0.75)';
      g.fillRect(0, split - 2, w, 4);
      g.fillStyle = 'rgba(255,244,214,0.25)';
      g.fillRect(0, split + 2, w, 3);
      const damp = g.createLinearGradient(0, h - 0.35 * PX, 0, h);
      damp.addColorStop(0, 'rgba(24,22,28,0)');
      damp.addColorStop(1, 'rgba(24,22,28,0.45)');
      g.fillStyle = damp;
      g.fillRect(0, h - 0.35 * PX, w, 0.35 * PX);
    }
  });
}

/** Planed boards: `along` says the grain runs across the sheet. */
function boards(wide: number, high: number, seed: number, base: string, board: number, along = true): HTMLCanvasElement {
  const rand = randoms(seed);
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const step = board * PX;
    const n = Math.ceil((along ? h : w) / step);
    for (let i = 0; i < n; i++) {
      g.fillStyle = ['rgba(255,226,170,0.12)', 'rgba(60,34,22,0.12)', 'rgba(150,90,50,0.10)', 'rgba(0,0,0,0)'][Math.floor(rand() * 4)];
      if (along) g.fillRect(0, i * step, w, step);
      else g.fillRect(i * step, 0, step, h);
    }
    strokes(g, w, h, seed + 3, ['rgba(70,40,24,0.17)', 'rgba(255,232,180,0.11)'], (wide * high) / board / 1.2, 0.9 * PX, 2.4, !along);
    g.fillStyle = 'rgba(30,18,14,0.72)';
    for (let i = 0; i <= n; i++) along ? g.fillRect(0, i * step - 1.4, w, 2.8) : g.fillRect(i * step - 1.4, 0, 2.8, h);
  });
}

/** The roller door's slats, shut. */
function slats(wide: number, high: number): HTMLCanvasElement {
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = '#8fa0a3';
    g.fillRect(0, 0, w, h);
    strokes(g, w, h, 71, ['rgba(220,232,228,0.10)', 'rgba(40,52,62,0.10)', 'rgba(150,96,60,0.07)'], 90, 0.8 * PX, 20);
    const slat = 0.115 * PX;
    for (let y = 0; y < h; y += slat) {
      const shade = g.createLinearGradient(0, y, 0, y + slat);
      shade.addColorStop(0, 'rgba(255,255,246,0.10)');
      shade.addColorStop(0.28, 'rgba(255,255,246,0.32)');
      shade.addColorStop(0.6, 'rgba(38,44,56,0.08)');
      shade.addColorStop(1, 'rgba(38,44,56,0.42)');
      g.fillStyle = shade;
      g.fillRect(0, y, w, slat);
      g.fillStyle = 'rgba(24,24,30,0.78)';
      g.fillRect(0, y, w, 2.2);
    }
    // (Three stripes of a painter's hand, worn: the garage's own mark, and no writing.)
    g.save();
    g.globalAlpha = 0.5;
    g.fillStyle = '#c8412f';
    g.beginPath();
    g.arc(w / 2, h * 0.43, 0.46 * PX, 0, 6.29);
    g.fill();
    g.fillStyle = '#8fa0a3';
    g.beginPath();
    g.moveTo(w / 2 - 0.46 * PX, h * 0.43 + 0.2 * PX);
    g.lineTo(w / 2 - 0.1 * PX, h * 0.43 - 0.14 * PX);
    g.lineTo(w / 2 + 0.06 * PX, h * 0.43 + 0.02 * PX);
    g.lineTo(w / 2 + 0.16 * PX, h * 0.43 - 0.08 * PX);
    g.lineTo(w / 2 + 0.46 * PX, h * 0.43 + 0.2 * PX);
    g.lineTo(w / 2 + 0.46 * PX, h * 0.43 + 0.27 * PX);
    g.lineTo(w / 2 - 0.46 * PX, h * 0.43 + 0.27 * PX);
    g.fill();
    g.restore();
    for (let y = 0; y < h; y += slat) (g.fillStyle = 'rgba(24,24,30,0.5)'), g.fillRect(0, y, w, 2);
    g.fillStyle = '#5f6c70';
    g.fillRect(0, h - 0.15 * PX, w, 0.15 * PX);
    g.fillStyle = '#1b1a1e';
    g.fillRect(0, h - 0.15 * PX, w, 3);
    g.fillRect(0, h - 5, w, 5);
    for (const x of [0.3, 0.7]) g.fillRect(w * x - 24, h - 0.1 * PX, 48, 8);
  });
}

/** A concrete floor: poured in squares, sealed, scuffed, with old oil and the marks of tyres. */
function concrete(wide: number, deep: number): HTMLCanvasElement {
  const rand = randoms(911);
  return sheet(wide, deep, (g, w, h) => {
    g.fillStyle = '#827d78';
    g.fillRect(0, 0, w, h);
    strokes(g, w, h, 912, ['rgba(178,166,150,0.14)', 'rgba(88,86,92,0.14)', 'rgba(150,132,112,0.12)', 'rgba(104,112,118,0.12)'], 620, 1.3 * PX, 46);
    strokes(g, w, h, 913, ['rgba(214,202,182,0.12)', 'rgba(56,52,58,0.12)'], 260, 0.5 * PX, 5);
    for (let i = 0; i < 16; i++) {
      const [x, y] = [rand() * w, rand() * h];
      for (let k = 0; k < 4; k++) {
        g.fillStyle = 'rgba(44,38,42,0.12)';
        g.beginPath();
        g.ellipse(x + rand() * 34, y + rand() * 20, 18 + rand() * 46, 12 + rand() * 26, rand() * 3, 0, 6.29);
        g.fill();
      }
    }
    // The way in and out, worn dark by tyres.
    g.strokeStyle = 'rgba(38,34,38,0.17)';
    g.lineWidth = 0.2 * PX;
    for (const x of [-0.8, 0.8]) for (const off of [0, 0.05]) {
      g.beginPath();
      g.moveTo(w / 2 + (x + off) * PX, 0);
      g.quadraticCurveTo(w / 2 + (x + off * 4) * PX, h * 0.5, w / 2 + (x * 1.1 + off) * PX, h);
      g.stroke();
    }
    g.lineWidth = 3;
    for (const [x0, y0, x1, y1] of [[0.13, 0, 0.13, 1], [0.87, 0, 0.87, 1], [0, 0.12, 1, 0.12], [0, 0.6, 1, 0.6]]) {
      g.strokeStyle = 'rgba(34,30,34,0.62)';
      g.beginPath();
      g.moveTo(w * x0, h * y0);
      g.lineTo(w * x1, h * y1);
      g.stroke();
      g.strokeStyle = 'rgba(230,218,196,0.2)';
      g.beginPath();
      g.moveTo(w * x0 + 4, h * y0 + 4);
      g.lineTo(w * x1 + 4, h * y1 + 4);
      g.stroke();
    }
    // Yellow lines that keep the turntable clear, half worn away.
    g.save();
    g.strokeStyle = 'rgba(224,170,60,0.62)';
    g.lineWidth = 0.09 * PX;
    g.setLineDash([0.5 * PX, 0.06 * PX, 0.9 * PX, 0.03 * PX]);
    g.beginPath();
    g.arc(w / 2, (TABLE.z - ROOM.far) * PX, (TABLE.radius + 0.24) * PX, 0, 6.29);
    g.stroke();
    g.restore();
  });
}

/** The turntable's top: only rings and spots evenly round it, so that it looks the same however far it has turned. */
function plate(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1536;
  const g = canvas.getContext('2d')!;
  const m = 768;
  const ring = (r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(m, m, r * m, 0, 6.29);
    g.fill();
  };
  ring(1, '#201f25');
  ring(0.985, '#565d64');
  ring(0.95, '#201f25');
  ring(0.942, '#727a80');
  g.save();
  g.beginPath();
  g.arc(m, m, 0.942 * m, 0, 6.29);
  g.clip();
  // (Turned steel: fine rings, lighter and darker.)
  const rand = randoms(17);
  for (let r = 0.94; r > 0.05; r -= 0.012) {
    g.strokeStyle = rand() < 0.5 ? `rgba(226,232,232,${0.05 + rand() * 0.1})` : `rgba(28,30,38,${0.04 + rand() * 0.08})`;
    g.lineWidth = 3 + rand() * 9;
    g.beginPath();
    g.arc(m, m, r * m, 0, 6.29);
    g.stroke();
  }
  g.restore();
  for (const r of [0.71, 0.37]) {
    g.strokeStyle = '#2b2d34';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(m, m, r * m, 0, 6.29);
    g.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 6.2832;
    g.fillStyle = '#2b2d34';
    g.beginPath();
    g.arc(m + Math.cos(a) * m * 0.967, m + Math.sin(a) * m * 0.967, 6, 0, 6.29);
    g.fill();
  }
  ring(0.05, '#201f25');
  ring(0.04, '#5f666b');
  return canvas;
}

/** The town at night in the window: dark blue, a hill, roofs, a few lit panes, a wire. */
function nightWindow(wide: number, high: number): HTMLCanvasElement {
  const rand = randoms(53);
  return sheet(wide, high, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#1b2a55');
    sky.addColorStop(0.7, '#5a5f94');
    sky.addColorStop(1, '#a57b8e');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4ecd0';
    g.beginPath();
    g.arc(w * 0.74, h * 0.24, h * 0.075, 0, 6.29);
    g.fill();
    g.fillStyle = '#2c3560';
    g.beginPath();
    g.moveTo(0, h * 0.7);
    g.quadraticCurveTo(w * 0.3, h * 0.38, w * 0.62, h * 0.66);
    g.quadraticCurveTo(w * 0.8, h * 0.55, w, h * 0.68);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
    for (let x = -20, i = 0; x < w; i++) {
      const [bw, bh] = [46 + rand() * 60, h * (0.2 + rand() * 0.22)];
      g.fillStyle = i % 2 ? '#161d3a' : '#1f2748';
      g.beginPath();
      g.moveTo(x - 6, h - bh);
      g.lineTo(x + bw / 2, h - bh - 22);
      g.lineTo(x + bw + 6, h - bh);
      g.lineTo(x + bw, h);
      g.lineTo(x, h);
      g.fill();
      g.fillStyle = '#ffd07a';
      if (rand() < 0.75) g.fillRect(x + bw * 0.3, h - bh * 0.7, 12, 12);
      x += bw;
    }
    g.strokeStyle = 'rgba(12,14,30,0.8)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, h * 0.2);
    g.quadraticCurveTo(w * 0.5, h * 0.36, w, h * 0.16);
    g.stroke();
  });
}

/** One paper door, lit from the room behind it. */
function paperDoor(wide: number, high: number, seed: number): HTMLCanvasElement {
  return sheet(wide, high, (g, w, h) => {
    const lit = g.createRadialGradient(w * 0.5, h * 0.62, 10, w * 0.5, h * 0.55, h * 0.75);
    lit.addColorStop(0, '#fff0c4');
    lit.addColorStop(0.6, '#f6cf8c');
    lit.addColorStop(1, '#d99c5c');
    g.fillStyle = lit;
    g.fillRect(0, 0, w, h);
    strokes(g, w, h, seed, ['rgba(255,250,226,0.16)', 'rgba(170,96,48,0.07)'], 70, 0.4 * PX, 14, true);
    const foot = h * 0.76;
    g.fillStyle = '#7c4f30';
    g.fillRect(0, foot, w, h - foot);
    strokes(g, w, h, seed + 1, [], 0, 1, 1);
    g.fillStyle = '#4a2c1e';
    const bar = 9;
    for (let i = 0; i <= 4; i++) g.fillRect((w - bar) * (i / 4), 0, bar, foot);
    for (let i = 0; i <= 6; i++) g.fillRect(0, (foot - bar) * (i / 6), w, bar);
    g.fillRect(0, 0, 18, h);
    g.fillRect(w - 18, 0, 18, h);
    g.fillRect(0, 0, w, 16);
    g.fillRect(0, h - 16, w, 16);
    g.fillStyle = '#2a1a14';
    g.beginPath();
    g.arc(seed % 2 ? w - 34 : 34, h * 0.6, 11, 0, 6.29);
    g.fill();
  });
}
/** Two straw mats, each with a green cloth edge. */
function mats(wide: number, deep: number): HTMLCanvasElement {
  return sheet(wide, deep, (g, w, h) => {
    g.fillStyle = '#c9bd80';
    g.fillRect(0, 0, w, h);
    strokes(g, w, h, 31, ['rgba(255,250,200,0.18)', 'rgba(108,110,60,0.16)'], 500, 0.5 * PX, 3);
    g.fillStyle = '#3f5a48';
    for (const y of [0, h / 2 - 7, h - 14]) g.fillRect(0, y, w, 14);
    g.fillRect(0, 0, 14, h);
    g.fillRect(w - 14, 0, 14, h);
  });
}
/** A cloth hung in a doorway: indigo, slit, with one white ring. */
function doorCloth(wide: number, high: number): HTMLCanvasElement {
  return sheet(wide, high, (g, w, h) => {
    g.fillStyle = '#2f4a78';
    g.fillRect(0, 0, w, h);
    strokes(g, w, h, 41, ['rgba(120,150,200,0.13)', 'rgba(10,18,44,0.18)'], 60, 0.4 * PX, 16, true);
    g.strokeStyle = '#eee4cc';
    g.lineWidth = 15;
    g.beginPath();
    g.arc(w / 2, h * 0.5, h * 0.24, 0, 6.29);
    g.stroke();
    g.fillStyle = '#141a30';
    for (const x of [1 / 3, 2 / 3]) g.fillRect(w * x - 2.5, h * 0.18, 5, h);
  });
}

/** Draw the room. `plain` gives the guide; `big` draws the stand-in half as large again, for a page that can show it. */
export function garageView(renderer: THREE.WebGLRenderer, plain: boolean, big = false): HTMLCanvasElement {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(plain ? 0xd7d7d7 : 0x16141a);
  const inkWide = plain ? 0.011 : 0.017;
  /** A colour in the stand-in; in the guide the grey it is given, or one worked out from how light the colour is. */
  const colour = (hex: number, grey?: number): THREE.Material => {
    if (!plain) return toonMaterial({ color: hex, rimStrength: 0.08 });
    const c = new THREE.Color(hex);
    const g = grey ?? 0.42 + 0.5 * Math.sqrt(0.3 * c.r + 0.6 * c.g + 0.1 * c.b);
    return new THREE.MeshLambertMaterial({ color: new THREE.Color().setRGB(g, g, g, THREE.SRGBColorSpace) });
  };
  const worn = (make: () => HTMLCanvasElement, grey: number): THREE.Material => (plain ? colour(0, grey) : toonMaterial({ map: pictureTexture(make()), rimStrength: 0 }));
  /** Something that gives light: as bright as it is painted. */
  const lit = (hex: number): THREE.Material => (plain ? colour(0xffffff, 0.95) : new THREE.MeshBasicMaterial({ color: hex }));
  const shown = (make: () => HTMLCanvasElement, grey: number): THREE.Material => (plain ? colour(0, grey) : new THREE.MeshBasicMaterial({ map: pictureTexture(make()) }));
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
  const wheel = (x: number, y: number, z: number, lying: boolean, face: 'x' | 'z' = 'x') => {
    const mesh = put(new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.1, 10, 24), colour(0x2b2a31, 0.45)), x, y, z, inkWide * 0.8);
    if (lying) mesh.rotation.x = Math.PI / 2;
    else if (face === 'x') mesh.rotation.y = Math.PI / 2;
    return mesh;
  };
  const { left: L, right: R, far: F, near: N, wall: W } = ROOM;
  const wide = R - L;
  const deep = N - F;
  const midZ = (F + N) / 2;
  const steel = colour(0x59636c);
  const dark = colour(0x2f3036, 0.45);
  const beam = plain ? colour(0x7a4e33) : toonMaterial({ map: pictureTexture(boards(2, 0.3, 61, '#7a4e33', 0.3)), rimStrength: 0.05 });
  const wood = colour(0xb0824f);
  const pale = colour(0xd8cfb6);

  // ---- Light: the hanging lamps over the car, the desk's lamp, the glow of the screen and of the paper doors.
  const HANG: Array<[number, number, number]> = [[-1.75, 2.95, -6.0], [1.75, 2.95, -6.0], [-1.75, 2.95, -9.1], [1.75, 2.95, -9.1]];
  if (plain) {
    scene.add(new THREE.HemisphereLight(0xffffff, 0xa0a0a0, 2.6));
    const from = new THREE.DirectionalLight(0xffffff, 1.0);
    from.position.set(-3, 9, 7);
    scene.add(from);
  } else {
    scene.add(new THREE.HemisphereLight(0xdfe4f0, 0x6a5348, 1.5));
    const lamp = new THREE.DirectionalLight(0xffe3b8, 2.1);
    lamp.position.set(0.6, 9, TABLE.z + 3.4);
    lamp.target.position.set(0, 0, TABLE.z - 1);
    lamp.castShadow = true;
    lamp.shadow.mapSize.set(2048, 2048);
    Object.assign(lamp.shadow.camera, { near: 5.2, far: 16, left: -9, right: 9, top: 8, bottom: -8 });
    lamp.shadow.radius = 6;
    lamp.shadow.bias = -0.0006;
    lamp.shadow.normalBias = 0.03;
    scene.add(lamp, lamp.target);
    const glow = (hex: number, strong: number, far: number, x: number, y: number, z: number) => {
      const light = new THREE.PointLight(hex, strong, far, 1.6);
      light.position.set(x, y, z);
      scene.add(light);
    };
    glow(0xffb562, 2.4, 3.2, DESK.x - 0.55, 1.4, DESK.z + 0.5);
    glow(0x8fe0b8, 0.9, 1.8, SCREEN.x, SCREEN.y, SCREEN.z + 0.5);
    glow(0xffb866, 3.4, 4.4, L + 1.2, 1.4, (STEP.near + STEP.far) / 2);
    glow(0xffcf8a, 2.2, 4, R - 1.1, 2.0, -6.3);
  }

  // ---- Floor, turntable, walls.
  const floor = flat(wide, deep, 0, 0, midZ, worn(() => concrete(wide, deep), 0.72));
  floor.rotation.set(-Math.PI / 2, 0, 0);
  floor.name = 'sheen';
  const table = put(new THREE.Mesh(new THREE.CircleGeometry(TABLE.radius, 96), worn(plate, 0.8)), TABLE.x, 0.006, TABLE.z, 0);
  table.rotation.x = -Math.PI / 2;
  table.name = 'sheen';
  if (plain) {
    for (const r of [TABLE.radius, TABLE.radius * 0.94]) {
      const ring = put(new THREE.Mesh(new THREE.RingGeometry(r - 0.02, r, 96), colour(0, 0.3)), TABLE.x, 0.01, TABLE.z, 0);
      ring.rotation.x = -Math.PI / 2;
    }
  }
  const far = (x0: number, x1: number, y0: number, y1: number) => flat(x1 - x0, y1 - y0, (x0 + x1) / 2, (y0 + y1) / 2, F, worn(() => ribbed(x1 - x0, y1 - y0, Math.round(x1 * 100 + 900), '#c9bb98', '#4f7670'), 0.83));
  far(L, DOOR.left, 0, W);
  far(DOOR.right, R, 0, W);
  flat(DOOR.right - DOOR.left, W - DOOR.top, 0, (W + DOOR.top) / 2, F, worn(() => ribbed(DOOR.right - DOOR.left, W - DOOR.top, 1201, '#c9bb98', null), 0.83));
  for (const [x, turn, seed] of [[L, Math.PI / 2, 5], [R, -Math.PI / 2, 9]] as const) flat(deep, W, x, W / 2, midZ, worn(() => ribbed(deep, W, seed * 31, '#bfb08e', '#486c67'), 0.77), turn);

  // ---- The roller door, shut; its two rails, and the long box its curtain winds up into.
  flat(DOOR.right - DOOR.left, DOOR.top, 0, DOOR.top / 2, F + 0.004, worn(() => slats(DOOR.right - DOOR.left, DOOR.top), 0.9));
  if (plain) for (let y = 0.23; y < DOOR.top; y += 0.23) box(DOOR.right - DOOR.left, 0.012, 0.004, 0, y, F + 0.01, colour(0, 0.6), 0);
  for (const s of [-1, 1]) box(0.13, DOOR.top, 0.1, s * (DOOR.right + 0.065), DOOR.top / 2, F + 0.05, steel);
  box(DOOR.right - DOOR.left + 0.5, 0.4, 0.42, 0, DOOR.top + 0.2, F + 0.21, colour(0x6f7f83));
  for (const s of [-1, 1]) box(0.05, 0.42, 0.44, s * (DOOR.right + 0.25), DOOR.top + 0.2, F + 0.21, steel, inkWide * 0.6);
  // (Its chain, and a switch box beside it.)
  box(0.018, 1.7, 0.018, DOOR.right + 0.2, 1.65, F + 0.2, dark, 0);
  box(0.13, 0.2, 0.08, DOOR.left - 0.28, 1.35, F + 0.04, colour(0xc9b04a), inkWide * 0.6);
  box(0.05, 0.05, 0.03, DOOR.left - 0.28, 1.39, F + 0.095, colour(0xb8432f), 0);

  // ---- The frame and the roof. Timber posts and trusses, older than the steel sheets that were nailed to them.
  const ridge = W + 1.55;
  const slope = Math.atan2(ridge - W, wide / 2);
  const pitch = Math.hypot(wide / 2, ridge - W);
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(pitch + 0.1, deep), worn(() => ribbed(pitch, deep, 77, '#6f665c', null), 0.62));
    roof.geometry.rotateX(Math.PI / 2);
    put(roof, (s * wide) / 4, (W + ridge) / 2, midZ, 0);
    roof.rotation.z = -s * slope;
    roof.castShadow = false;
  }
  const gable = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(L, W, F), new THREE.Vector3(R, W, F), new THREE.Vector3(0, ridge, F)]);
  gable.computeVertexNormals();
  put(new THREE.Mesh(gable, colour(0x8d8068, 0.68)), 0, 0, 0, 0);
  for (const z of [F + 0.12, F + 3.3, F + 6.5]) {
    for (const s of [-1, 1]) {
      box(0.2, W, 0.2, s > 0 ? R - 0.1 : L + 0.1, W / 2, z, beam).castShadow = false;
      const rafter = box(pitch, 0.16, 0.13, (s * wide) / 4, (W + ridge) / 2 - 0.09, z, beam);
      rafter.rotation.z = -s * slope;
      rafter.castShadow = false;
      const brace = box(1.35, 0.11, 0.1, s * (R - 0.52), W - 0.4, z, beam, inkWide * 0.8);
      brace.rotation.z = -s * 0.78;
      brace.castShadow = false;
      const strut = box(1.5, 0.1, 0.1, s * 1.35, W + 0.5, z, beam, inkWide * 0.8);
      strut.rotation.z = -s * 0.62;
      strut.castShadow = false;
    }
    box(wide, 0.24, 0.17, 0, W - 0.02, z, beam).castShadow = false;
    box(0.13, ridge - W, 0.12, 0, (ridge + W) / 2, z, beam, inkWide * 0.8).castShadow = false;
  }
  for (const x of [-3.6, -1.9, 0, 1.9, 3.6]) box(0.1, 0.12, deep, x, ridge - (Math.abs(x) / (wide / 2)) * (ridge - W) - 0.02, midZ, beam, inkWide * 0.7).castShadow = false;
  // Things kept up in the beams: planks, a ladder, a spare bonnet wrapped in cloth, bumpers that came off.
  const up = W + 0.14;
  for (const [x, w, c] of [[-3.2, 0.22, 0xb98d5c], [-2.94, 0.22, 0xa87c4c], [-3.08, 0.2, 0xc29a68]] as const) box(w, 0.05, 5.4, x, up + (x === -3.08 ? 0.06 : 0), F + 3.2, colour(c), inkWide * 0.6).castShadow = false;
  box(1.5, 0.16, 1.25, 3.0, up + 0.05, F + 1.7, colour(0x5f7f8c), inkWide * 0.8).castShadow = false;
  for (const z of [F + 1.35, F + 2.05]) box(1.54, 0.18, 0.05, 3.0, up + 0.05, z, colour(0xd8c79a), inkWide * 0.4).castShadow = false;
  box(1.7, 0.2, 0.3, 2.9, up + 0.1, F + 4.4, colour(0x9a8a6c), inkWide * 0.8).castShadow = false;

  // ---- Lamps: enamel shades on long cords.
  for (const [x, y, z] of HANG) {
    rod(0.008, W + 0.4 - y, x, (W + 0.4 + y) / 2 + 0.1, z, dark, 0).castShadow = false;
    const shade = rod(0.3, 0.16, x, y + 0.08, z, colour(0x2f6a5c), inkWide * 0.8, 0.09);
    shade.castShadow = false;
    const under = put(new THREE.Mesh(new THREE.CircleGeometry(0.285, 28), lit(0xfff0c8)), x, y - 0.004, z, 0);
    under.rotation.x = Math.PI / 2;
    const bulb = put(new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), lit(0xfffbe6)), x, y - 0.03, z, 0);
    bulb.castShadow = under.castShadow = false;
  }

  // ---- The desk and the old computer: a deep pale box of a screen on a flat case, keys, a mouse, a lamp, a mug.
  const { x: dx, z: dz, wide: dw, deep: dd, high: dh } = DESK;
  const top = plain ? wood : toonMaterial({ map: pictureTexture(boards(dw, dd, 81, '#b98a54', 0.19)), rimStrength: 0.05 });
  box(dw, 0.05, dd, dx, dh - 0.025, dz, top);
  for (const s of [-1, 1]) box(0.05, dh - 0.05, dd - 0.06, dx + s * (dw / 2 - 0.05), (dh - 0.05) / 2, dz, wood);
  box(0.42, dh - 0.12, dd - 0.1, dx + dw / 2 - 0.3, (dh - 0.05) / 2, dz, colour(0x6d8286));
  for (let i = 0; i < 3; i++) {
    box(0.38, 0.17, 0.01, dx + dw / 2 - 0.3, 0.14 + i * 0.2, dz + dd / 2 - 0.045, colour(0x86999b), inkWide * 0.6);
    box(0.12, 0.02, 0.02, dx + dw / 2 - 0.3, 0.17 + i * 0.2, dz + dd / 2 - 0.035, dark, 0);
  }
  const beige = colour(0xdccfa8);
  box(0.6, 0.12, 0.46, SCREEN.x, dh + 0.06, dz - 0.04, beige);
  box(0.24, 0.02, 0.01, SCREEN.x + 0.12, dh + 0.07, dz + 0.195, dark, 0);
  box(0.64, 0.5, 0.42, SCREEN.x, SCREEN.y, SCREEN.z - 0.225, beige);
  box(SCREEN.wide + 0.05, SCREEN.high + 0.05, 0.012, SCREEN.x, SCREEN.y + 0.015, SCREEN.z - 0.012, dark, 0);
  flat(SCREEN.wide, SCREEN.high, SCREEN.x, SCREEN.y + 0.015, SCREEN.z, plain ? colour(0, 0.35) : new THREE.MeshBasicMaterial({ color: 0x2a5a48 }));
  box(0.48, 0.03, 0.17, SCREEN.x - 0.02, dh + 0.016, dz + 0.27, beige, inkWide * 0.7);
  box(0.42, 0.012, 0.11, SCREEN.x - 0.02, dh + 0.036, dz + 0.265, pale, 0);
  box(0.06, 0.03, 0.09, SCREEN.x + 0.35, dh + 0.016, dz + 0.27, beige, inkWide * 0.6);
  for (const [i, c] of [0xb8432f, 0x3f6f74, 0xd9a441, 0x7a5a86].entries()) box(0.05, 0.27, 0.2, dx + 0.62 + i * 0.056, dh + 0.135, dz - 0.18, colour(c), inkWide * 0.5);
  rod(0.075, 0.025, dx - 0.7, dh + 0.013, dz - 0.05, dark);
  rod(0.011, 0.44, dx - 0.7, dh + 0.22, dz - 0.05, dark, 0.006);
  const shade = rod(0.13, 0.14, dx - 0.64, dh + 0.45, dz + 0.02, colour(0xb8432f), inkWide * 0.8, 0.05);
  shade.rotation.set(0.25, 0, -0.35);
  rod(0.036, 0.085, dx - 0.42, dh + 0.043, dz + 0.24, colour(0x4f7f86), inkWide * 0.6);
  for (const [x, y, w, h, c] of [[-0.46, 0.62, 0.17, 0.2, 0xe9dcb4], [-0.24, 0.58, 0.13, 0.13, 0xe7b45a], [0.72, 0.62, 0.15, 0.21, 0xdfe3da]] as const) box(w, h, 0.006, dx + x, dh + y, F + 0.02, colour(c), inkWide * 0.3).rotation.z = x * 0.12;
  // (A stool, pushed in at the desk's near side.)
  rod(0.18, 0.07, dx - 0.2, 0.48, dz + 0.72, colour(0xb5483a));
  rod(0.025, 0.44, dx - 0.2, 0.22, dz + 0.72, dark);
  rod(0.2, 0.03, dx - 0.2, 0.015, dz + 0.72, dark);

  // ---- The poster's place: only two dark clips on the wall. The hooks: a short bar and a peg each.
  const place = SPOTS.poster.at;
  for (const s of [-1, 1]) box(0.05, 0.03, 0.02, place.x + s * 0.2, place.y + 0.46, F + 0.02, dark, 0);
  for (const hook of [SPOTS.hook_a, SPOTS.hook_b]) {
    box(0.03, 0.09, 0.26, L + 0.03, hook.at.y + 0.05, hook.at.z, wood, inkWide * 0.6);
    rod(0.012, 0.12, L + 0.09, hook.at.y + 0.04, hook.at.z, dark, 0.005).rotation.z = Math.PI / 2;
  }

  // ---- The rack: posts, two shelves and a top board, all empty.
  const { x: rx, z: rz, wide: rw, deep: rd } = RACK;
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) if (sx || sz < 0) box(0.05, RACK.top, 0.05, rx + sx * (rw / 2 - 0.025), RACK.top / 2, rz + sz * (rd / 2 - 0.025), steel, inkWide * 0.8);
  for (const y of RACK.shelves) box(rw - 0.06, 0.04, rd, rx, y - 0.02, rz, top, inkWide * 0.8);
  box(rw + 0.06, 0.05, rd + 0.04, rx, RACK.top + 0.005, rz, top);

  // ---- The living corner: mats on a raised floor, paper doors behind, a cushion, a kettle, and shoes left on the stone.
  const { near: sn, far: sf, out: so, high: sh } = STEP;
  const [sm, sl] = [(sn + sf) / 2, sn - sf];
  const front = plain ? wood : toonMaterial({ map: pictureTexture(boards(sl, sh, 91, '#8a5a38', sh)), rimStrength: 0.05 });
  box(so, sh, sl, L + so / 2, sh / 2, sm, front);
  const mat = flat(so - 0.12, sl - 0.1, L + so / 2 - 0.05, sh + 0.004, sm, worn(() => mats(so - 0.12, sl - 0.1), 0.8));
  mat.rotation.set(-Math.PI / 2, 0, 0);
  const doors = sl / 3;
  for (let i = 0; i < 3; i++) flat(doors, 1.86, L + 0.05 + (i === 1 ? 0.05 : 0), sh + 0.93, sf + doors * (i + 0.5), shown(() => paperDoor(doors, 1.86, 7 + i), 0.93), Math.PI / 2);
  box(0.16, 0.13, sl + 0.2, L + 0.09, sh + 1.93, sm, beam);
  box(0.12, 0.06, sl + 0.1, L + 0.08, sh + 0.01, sm, beam, 0);
  for (const z of [sn + 0.06, sf - 0.06]) box(0.16, 2.35, 0.13, L + 0.09, 1.18, z, beam);
  box(0.5, 0.1, 0.5, L + 0.72, sh + 0.05, sm + 0.55, colour(0x8c3f4c), inkWide * 0.7);
  rod(0.26, 0.05, L + 0.62, sh + 0.24, sm - 0.35, wood, inkWide * 0.8);
  rod(0.05, 0.2, L + 0.62, sh + 0.12, sm - 0.35, dark, 0);
  rod(0.09, 0.12, L + 0.56, sh + 0.33, sm - 0.42, dark, inkWide * 0.6, 0.075);
  rod(0.036, 0.06, L + 0.74, sh + 0.3, sm - 0.22, colour(0x6fa39a), inkWide * 0.5);
  box(0.4, 0.13, 0.9, L + so + 0.24, 0.065, sm + 0.1, colour(0x77757a), inkWide * 0.8);
  for (const s of [-1, 1]) box(0.24, 0.05, 0.09, L + so + 0.24, 0.155, sm + 0.1 + s * 0.09, colour(0x9a5b3a), inkWide * 0.5);

  // ---- Left wall, near the eye: the red chest of tools on wheels, a drum, and old tyres in a heap.
  const red = colour(0xb8432f);
  const chest = -4.75;
  box(0.55, 0.95, 0.95, L + 0.34, 0.54, chest, red);
  for (let i = 0; i < 5; i++) {
    box(0.012, 0.13, 0.87, L + 0.62, 0.2 + i * 0.17, chest, colour(0xcd5a42), inkWide * 0.5);
    box(0.02, 0.018, 0.52, L + 0.635, 0.235 + i * 0.17, chest, pale, 0);
  }
  for (const s of [-1, 1]) rod(0.05, 0.06, L + 0.5, 0.05, chest + s * 0.38, dark).rotation.x = Math.PI / 2;
  rod(0.27, 0.86, L + 0.42, 0.43, -9.25, colour(0x3f6f8a));
  for (const y of [0.28, 0.58]) rod(0.28, 0.025, L + 0.42, y, -9.25, colour(0x4f83a0), 0);

  // ---- Right wall: a window, a long bench with a vice, a board of tools, tyres on a rail, a compressor.
  const benchZ = -6.4;
  box(0.68, 0.07, 2.5, R - 0.36, 0.88, benchZ, top);
  for (const s of [-1, 0, 1]) box(0.55, 0.82, 0.07, R - 0.33, 0.43, benchZ + s * 1.12, steel);
  box(0.55, 0.04, 2.3, R - 0.33, 0.3, benchZ, wood, inkWide * 0.7);
  for (const [z, w, c] of [[-0.75, 0.5, 0x8a6a48], [-0.2, 0.42, 0x4f7f86], [0.55, 0.62, 0xb08a4e]] as const) box(0.4, 0.3, w, R - 0.33, 0.48, benchZ + z, colour(c), inkWide * 0.7);
  box(0.18, 0.13, 0.22, R - 0.52, 0.98, benchZ - 0.75, colour(0x3f6f74));
  box(0.06, 0.11, 0.18, R - 0.66, 1.01, benchZ - 0.75, steel);
  rod(0.012, 0.24, R - 0.74, 0.98, benchZ - 0.75, dark, 0);
  for (const [z, c] of [[-0.1, 0xd9a441], [0.16, 0x4f7f86], [0.42, 0xb8432f]] as const) rod(0.075, 0.19, R - 0.2, 1.01, benchZ + z, colour(c), inkWide * 0.7);
  box(0.2, 0.05, 0.34, R - 0.45, 0.94, benchZ + 0.75, colour(0xb8432f), inkWide * 0.6);
  box(0.03, 0.95, 2.2, R - 0.02, 1.76, benchZ, colour(0x8a6a48));
  for (let i = 0; i < 9; i++) {
    const long = 0.26 + ((i * 5) % 4) * 0.07;
    box(0.018, long, 0.045, R - 0.05, 2.0 - long / 2, benchZ - 0.95 + i * 0.235, i % 3 ? steel : colour(0xd9a441), inkWide * 0.5);
    rod(0.045, 0.02, R - 0.05, 2.0 - long, benchZ - 0.95 + i * 0.235, i % 3 ? steel : colour(0xd9a441), inkWide * 0.4).rotation.z = Math.PI / 2;
  }
  for (let i = 0; i < 4; i++) rod(0.06, 0.02, R - 0.05, 1.45, benchZ - 0.8 + i * 0.3, steel, inkWide * 0.4).rotation.z = Math.PI / 2;
  // (A strip lamp over it.)
  box(0.16, 0.06, 1.5, R - 0.2, 2.36, benchZ, pale, inkWide * 0.6).castShadow = false;
  box(0.07, 0.03, 1.4, R - 0.2, 2.315, benchZ, lit(0xfff3d2), 0).castShadow = false;
  // Tyres on a rail, high up, past the bench.
  box(0.06, 0.06, 1.9, R - 0.3, 2.55, -9.0, steel, inkWide * 0.6);
  for (let i = 0; i < 4; i++) wheel(R - 0.3, 2.9, -9.68 + i * 0.44, false, 'z');
  const WINDOW = -9.1;
  flat(1.5, 0.95, R - 0.02, 1.85, WINDOW, shown(() => nightWindow(1.5, 0.95), 0.55), -Math.PI / 2);
  for (const s of [-1, 1]) {
    box(0.07, 0.06, 1.62, R - 0.03, 1.85 + s * 0.49, WINDOW, beam, inkWide * 0.6);
    box(0.07, 1.03, 0.06, R - 0.03, 1.85, WINDOW + s * 0.78, beam, inkWide * 0.6);
  }
  box(0.06, 0.95, 0.045, R - 0.03, 1.85, WINDOW, beam, inkWide * 0.6);
  // A compressor by the wall near the eye, its hose looped over it, and a small heap of tyres.
  const air = put(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.62, 6, 18), colour(0xd08a32)), R - 0.45, 0.42, -4.35);
  air.rotation.x = Math.PI / 2;
  box(0.24, 0.2, 0.3, R - 0.45, 0.72, -4.25, dark, inkWide * 0.8);
  for (const s of [-1, 1]) rod(0.1, 0.05, R - 0.7, 0.1, -4.35 + s * 0.3, dark, inkWide * 0.6).rotation.z = Math.PI / 2;
  // ---- A cloth over the way to the back, high beside the desk.
  const cloth = flat(1.3, 0.62, L + 0.72, 2.62, F + 0.08, worn(() => doorCloth(1.3, 0.62), 0.6));
  cloth.castShadow = false;
  rod(0.014, 1.5, L + 0.72, 2.94, F + 0.08, beam, 0).rotation.z = Math.PI / 2;

  const scale = plain || !big ? 1 : 1.5;
  const [pw, ph] = [Math.round(PICTURE.width * scale), Math.round(PICTURE.height * scale)];
  const eye = garageCamera();
  const canvas = snapshot(renderer, scene, eye, pw, ph);
  if (!plain) finish(renderer, scene, eye, canvas, HANG);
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

/** What a painter would lay over it at the end: a sheen on the floor, the glow of each lamp, darker corners, and the tooth of the paper. */
function finish(renderer: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.PerspectiveCamera, canvas: HTMLCanvasElement, lamps: Array<[number, number, number]>): void {
  const [w, h] = [canvas.width, canvas.height];
  const g = canvas.getContext('2d')!;
  const at = (x: number, y: number, z: number): [number, number] => {
    const p = new THREE.Vector3(x, y, z).project(eye);
    return [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h];
  };
  const piece = (pw: number, ph: number) => {
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(pw), height: Math.round(ph) });
    return [c, c.getContext('2d')!] as const;
  };

  // ---- Where the bare floor is seen: everything else is drawn black in front of it, and a brightness is an opacity.
  const kept = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const [white, black] = [new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshBasicMaterial({ color: 0x000000 })];
  const back = scene.background;
  scene.background = new THREE.Color(0x000000);
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    kept.set(mesh, mesh.material);
    if (mesh.userData.ink) mesh.visible = false;
    else mesh.material = mesh.name === 'sheen' ? white : black;
  });
  const [sw, sh] = [Math.round(w / 3), Math.round(h / 3)];
  const seen = snapshot(renderer, scene, eye, sw, sh);
  scene.background = back;
  for (const [mesh, material] of kept) (mesh.material = material), (mesh.visible = true);
  white.dispose();
  black.dispose();
  const sg = seen.getContext('2d')!;
  const mask = sg.getImageData(0, 0, sw, sh);
  for (let i = 0; i < mask.data.length; i += 4) mask.data[i + 3] = mask.data[i];
  sg.putImageData(mask, 0, 0);

  // ---- The sheen: the room upside down in the floor, long and soft, fading toward the eye.
  const line = at(0, 0, ROOM.far)[1];
  const [mirror, mg] = piece(sw, sh);
  mg.filter = 'blur(7px)';
  mg.save();
  mg.translate(0, (line / h) * sh * (1 + 1.25));
  mg.scale(1, -1.25);
  mg.drawImage(canvas, 0, 0, sw, sh);
  mg.restore();
  mg.filter = 'none';
  mg.globalCompositeOperation = 'destination-in';
  mg.drawImage(seen, 0, 0);
  const fades = mg.createLinearGradient(0, (line / h) * sh, 0, sh);
  fades.addColorStop(0, 'rgba(0,0,0,0.85)');
  fades.addColorStop(0.75, 'rgba(0,0,0,0.12)');
  fades.addColorStop(1, 'rgba(0,0,0,0)');
  mg.fillStyle = fades;
  mg.fillRect(0, 0, sw, sh);
  g.save();
  g.globalAlpha = 0.4;
  g.drawImage(mirror, 0, 0, w, h);
  g.restore();

  // ---- Light. Each lamp has a halo, a cone of lit dust, and a pool under it on the floor.
  g.save();
  g.globalCompositeOperation = 'screen';
  const halo = (x: number, y: number, r: number, colour: string, strong: number, squash = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, squash);
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, `rgba(${colour},${strong})`);
    glow.addColorStop(0.35, `rgba(${colour},${strong * 0.4})`);
    glow.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = glow;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };
  for (const [x, y, z] of lamps) {
    const [px, py] = at(x, y, z);
    const metre = at(x + 1, y, z)[0] - px;
    halo(px, py, metre * 1.15, '255,214,140', 0.62);
    const [ax, ay] = at(x - 0.3, y, z);
    const [bx] = at(x + 0.3, y, z);
    const [cx, cy] = at(x - 1.35, 0, z);
    const [ex] = at(x + 1.35, 0, z);
    const cone = g.createLinearGradient(0, ay, 0, cy);
    cone.addColorStop(0, 'rgba(255,218,150,0.2)');
    cone.addColorStop(1, 'rgba(255,218,150,0)');
    const [soft, cg] = piece(sw, sh);
    cg.scale(sw / w, sh / h);
    cg.filter = 'blur(6px)';
    cg.fillStyle = cone;
    cg.beginPath();
    cg.moveTo(ax, ay);
    cg.lineTo(bx, ay);
    cg.lineTo(ex, cy);
    cg.lineTo(cx, cy);
    cg.fill();
    g.drawImage(soft, 0, 0, w, h);
  }
  const [pool, pg] = piece(sw, sh);
  pg.scale(sw / w, sh / h);
  for (const [x, , z] of lamps) {
    const [fx, fy] = at(x, 0, z);
    const wide = at(x + 1.7, 0, z)[0] - fx;
    pg.save();
    pg.translate(fx, fy);
    pg.scale(1, 0.34);
    const lit = pg.createRadialGradient(0, 0, 0, 0, 0, wide);
    lit.addColorStop(0, 'rgba(255,206,130,0.3)');
    lit.addColorStop(1, 'rgba(255,206,130,0)');
    pg.fillStyle = lit;
    pg.fillRect(-wide, -wide, wide * 2, wide * 2);
    pg.restore();
  }
  pg.setTransform(1, 0, 0, 1, 0, 0);
  pg.globalCompositeOperation = 'destination-in';
  pg.drawImage(seen, 0, 0);
  g.drawImage(pool, 0, 0, w, h);
  const spot = (x: number, y: number, z: number, r: number, colour: string, strong: number) => {
    const [px, py] = at(x, y, z);
    halo(px, py, (at(x + r, y, z)[0] - px), colour, strong);
  };
  spot(DESK.x - 0.62, 1.2, DESK.z, 1.5, '255,178,92', 0.42);
  spot(SCREEN.x, SCREEN.y, SCREEN.z, 0.9, '120,240,180', 0.22);
  spot(ROOM.left + 0.2, 1.3, (STEP.near + STEP.far) / 2, 2.1, '255,186,104', 0.4);
  spot(ROOM.right - 0.2, 2.3, -6.4, 1.5, '255,214,150', 0.4);
  spot(ROOM.right - 0.1, 1.9, -9.1, 1.0, '110,140,230', 0.24);
  g.restore();

  // ---- Darker away from the lamps: up in the roof, at the edges and under the eye.
  g.save();
  g.globalCompositeOperation = 'multiply';
  const roof = g.createLinearGradient(0, 0, 0, h * 0.34);
  roof.addColorStop(0, '#5a5068');
  roof.addColorStop(1, '#ffffff');
  g.fillStyle = roof;
  g.fillRect(0, 0, w, h * 0.34);
  const edge = g.createRadialGradient(w / 2, h * 0.5, h * 0.42, w / 2, h * 0.5, w * 0.64);
  edge.addColorStop(0, '#ffffff');
  edge.addColorStop(1, '#7d7488');
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);
  const near = g.createLinearGradient(0, h * 0.72, 0, h);
  near.addColorStop(0, '#ffffff');
  near.addColorStop(1, '#8b8294');
  g.fillStyle = near;
  g.fillRect(0, h * 0.72, w, h * 0.28);
  g.restore();

  // ---- The paper's tooth.
  const [tooth, tg] = piece(256, 256);
  const dots = tg.createImageData(256, 256);
  const rand = randoms(4242);
  for (let i = 0; i < dots.data.length; i += 4) {
    const v = 116 + rand() * 24;
    dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = v;
    dots.data[i + 3] = 255;
  }
  tg.putImageData(dots, 0, 0);
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.5;
  g.fillStyle = g.createPattern(tooth, 'repeat')!;
  g.fillRect(0, 0, w, h);
  g.restore();
}
