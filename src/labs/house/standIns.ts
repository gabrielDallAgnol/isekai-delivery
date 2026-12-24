import * as THREE from 'three';
import { addDaylight, SUN_OFFSET } from '../../look/daylight';
import { buildGround } from '../../look/ground';
import { AIR, addSky } from '../../look/sky';
import { plantTrees, type TreeModels, type TreeSpot } from '../../look/trees';
import type { Door } from './door';
import { FIT_ASKED, ROAD, type Fit } from './paintedScene';
import { prepare, type Picture, type Slot } from './pictures';
import { buildShell, SHELL_DEFAULTS, type Shell, type ShellPictures } from './shell';

/**
 * Stand-ins: pictures made in code, in the places of the four that are to be drawn, so the lab can be seen working
 * before any drawing exists and checked from a command. They are not art and are never kept as files. Each goes
 * through the same making-ready as a drawn picture (the paper found, the sheet cut into walls), so what works for
 * these works for the real ones.
 *
 * The walls and the thatch are drawn with the 2D canvas. The cut-out and the scene are the painted shell itself,
 * drawn from where the prompts say the painter stands: so a stand-in scene fits the lab's unseen ground exactly,
 * and anything that does not sit right in it is the lab's fault and not the picture's.
 */

const INK = '#1a1412';
const TIMBER = '#3d2c22';
const PLASTER = '#e6dcc4';
const BOARD = ['#7b5e45', '#6e533d', '#84664b'];
const PAPER_SCREEN = '#f0e8d4';

/** One wall, drawn flat at (x, y) with the given width and height in pixels. */
function wall(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, front: boolean): void {
  const beam = h * 0.075;
  const post = h * 0.07;
  g.lineJoin = 'miter';
  g.fillStyle = PLASTER;
  g.fillRect(x, y, w, h);
  // A soft shade low on the plaster, one tone.
  g.fillStyle = 'rgba(120,104,84,0.16)';
  g.fillRect(x, y + h * 0.46, w, h * 0.18);
  // Boards along the bottom.
  const boardsTop = y + h * 0.62;
  const plank = h * 0.12;
  for (let i = 0, bx = x; bx < x + w; i++, bx += plank) {
    g.fillStyle = BOARD[(i * 7) % 3];
    g.fillRect(bx, boardsTop, plank + 1, y + h - boardsTop);
    g.fillStyle = 'rgba(26,20,18,0.55)';
    g.fillRect(bx, boardsTop, Math.max(1.5, h * 0.006), y + h - boardsTop);
  }
  const bays = front ? 6 : 4;
  const bay = (w - post) / bays;
  const frame = (fx: number, fy: number, fw: number, fh: number) => {
    g.fillStyle = TIMBER;
    g.fillRect(fx, fy, fw, fh);
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2, h * 0.012);
    g.strokeRect(fx, fy, fw, fh);
  };
  // Door and screens (front), or a barred window (side).
  if (front) {
    const dx = x + bay * 1 + post;
    const dw = bay * 1.5 - post;
    g.fillStyle = '#5a4332';
    g.fillRect(dx, y + beam, dw, h - beam * 2);
    for (let i = 1; i < 9; i++) {
      g.fillStyle = 'rgba(26,20,18,0.6)';
      g.fillRect(dx + (dw * i) / 9, y + beam, Math.max(1.5, h * 0.008), h - beam * 2);
    }
    for (let s = 0; s < 3; s++) {
      const sx = x + bay * (3 + s) + post;
      const sw = bay - post;
      const sy = y + beam;
      const sh = h * 0.62 - beam;
      g.fillStyle = PAPER_SCREEN;
      g.fillRect(sx, sy, sw, sh);
      g.strokeStyle = TIMBER;
      g.lineWidth = Math.max(2, h * 0.012);
      for (let i = 1; i < 4; i++) {
        g.beginPath();
        g.moveTo(sx + (sw * i) / 4, sy);
        g.lineTo(sx + (sw * i) / 4, sy + sh);
        g.stroke();
      }
      for (let i = 1; i < 5; i++) {
        g.beginPath();
        g.moveTo(sx, sy + (sh * i) / 5);
        g.lineTo(sx + sw, sy + (sh * i) / 5);
        g.stroke();
      }
    }
  } else {
    const wx = x + bay * 1.5 + post;
    const ww = bay - post;
    const wy = y + beam + h * 0.1;
    const wh = h * 0.3;
    g.fillStyle = '#2a211c';
    g.fillRect(wx, wy, ww, wh);
    g.fillStyle = TIMBER;
    for (let i = 0; i < 7; i++) g.fillRect(wx + (ww * (i + 0.3)) / 7, wy, ww / 16, wh);
    g.strokeStyle = INK;
    g.lineWidth = Math.max(2, h * 0.012);
    g.strokeRect(wx, wy, ww, wh);
  }
  // Timber over all of it: posts, the rail over the boards, sill and top beam.
  for (let i = 0; i <= bays; i++) frame(x + bay * i, y, post, h);
  frame(x, boardsTop - beam * 0.5, w, beam * 0.6);
  frame(x, y, w, beam);
  frame(x, y + h - beam, w, beam);
  g.strokeStyle = INK;
  g.lineWidth = Math.max(3, h * 0.02);
  g.strokeRect(x, y, w, h);
}

/** The sheet of walls: the front above, the side below, on white. */
function wallsSheet(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 2048, 2048);
  const h = 500;
  wall(g, (2048 - h * 3.4) / 2, 330, h * 3.4, h, true);
  wall(g, (2048 - h * 2.3) / 2, 1180, h * 2.3, h, false);
  return canvas;
}

/** Thatch that repeats: courses one below another, straw running down. */
function thatchTile(): HTMLCanvasElement {
  const px = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const g = canvas.getContext('2d')!;
  let seed = 9173;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#a08a66';
  g.fillRect(0, 0, px, px);
  const courses = 6;
  const tall = px / courses;
  for (let c = 0; c < courses; c++) {
    const y0 = c * tall;
    const shade = g.createLinearGradient(0, y0, 0, y0 + tall);
    shade.addColorStop(0, 'rgba(60,46,34,0.34)');
    shade.addColorStop(0.35, 'rgba(60,46,34,0)');
    shade.addColorStop(1, 'rgba(214,190,140,0.14)');
    g.fillStyle = shade;
    g.fillRect(0, y0, px, tall);
    for (let i = 0; i < 520; i++) {
      const x = rand() * px;
      const y = y0 + rand() * tall * 0.8;
      const len = tall * (0.25 + rand() * 0.5);
      g.strokeStyle = ['rgba(74,58,42,0.5)', 'rgba(196,172,124,0.5)', 'rgba(132,112,80,0.55)'][Math.floor(rand() * 3)];
      g.lineWidth = 1.5 + rand() * 2;
      // (Drawn again a tile to the side, so a straw that crosses the edge comes in at the other.)
      for (const ox of [0, x < 8 ? px : x > px - 8 ? -px : 0]) {
        g.beginPath();
        g.moveTo(x + ox, y);
        g.lineTo(x + ox + (rand() - 0.5) * 6, Math.min(y + len, y0 + tall));
        g.stroke();
      }
    }
    // The course's ragged lower edge, in ink.
    g.strokeStyle = INK;
    g.lineWidth = 3.5;
    g.beginPath();
    const steps = 48;
    const wobble = Array.from({ length: steps }, () => (rand() - 0.5) * 9);
    for (let i = 0; i <= steps; i++) g[i ? 'lineTo' : 'moveTo']((i / steps) * px, y0 + tall - 5 + wobble[i % steps]);
    g.stroke();
  }
  return canvas;
}

/** Draw a scene with the lab's own renderer at a size of its own, and hand the picture back as a canvas. */
export function snapshot(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, width: number, height: number): HTMLCanvasElement {
  const was = { size: renderer.getSize(new THREE.Vector2()), ratio: renderer.getPixelRatio(), tone: renderer.toneMapping, target: renderer.getRenderTarget() };
  renderer.setRenderTarget(null);
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  // A drawing is not developed twice: it is taken as the light leaves it, and the lab develops it when it shows it.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.render(scene, camera);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
  renderer.toneMapping = was.tone;
  renderer.setPixelRatio(was.ratio);
  renderer.setSize(was.size.x, was.size.y, false);
  renderer.setRenderTarget(was.target);
  return canvas;
}

/** Even light for a drawing: bright enough that a wall in the sun comes out its own colour. */
function drawingLight(scene: THREE.Scene, from: THREE.Vector3): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb4aca4, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.copy(from);
  scene.add(sun);
}

/**
 * The house from its front-right corner on white, as the cut-out's prompt asks: the front wall on the left taking
 * two thirds of the width, from a standing person's eyes. `plain` gives pale shapes with no drawing on them.
 */
export function cutoutView(renderer: THREE.WebGLRenderer, pictures: ShellPictures, plain = false, size = 1536): HTMLCanvasElement {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  const shell = buildShell(pictures, { plain });
  scene.add(shell.group);
  // In the world the house's front faces the road and the sun stands behind the viewer's left shoulder: here the
  // front faces +z, so that sun is at the front right.
  drawingLight(scene, new THREE.Vector3(SUN_OFFSET.z, SUN_OFFSET.y, -SUN_OFFSET.x));
  const angle = THREE.MathUtils.degToRad(36.6);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  // (Far enough back for the lens to hold the whole roof, eaves and all, seen from the corner.)
  const far = (shell.reach + 1) / Math.tan(THREE.MathUtils.degToRad(13));
  camera.position.set(Math.sin(angle) * far, 1.7, Math.cos(angle) * far);
  camera.lookAt(0, shell.height * 0.45, 0);
  const canvas = snapshot(renderer, scene, camera, size, size);
  dispose(shell.group);
  return canvas;
}

/** The ground of the painted scene as the lab's prompt lays it out: the road across, the yard, the house beyond. */
export const SCENE_HOUSE = { x: 0, z: -31 };

/**
 * Where the stand-in wall (wall(), above) draws its door, as shares of the front wall: its two sides from the wall's
 * left end, its top from the wall's top. (One bay and a post in, to two and a half bays in; under the top beam.)
 */
const DOOR_DRAWN = { left: 0.625 / 3.4, right: 1.3875 / 3.4, top: 0.075 };

/**
 * The door of the stand-in scene's house, on the plane of its front wall, in the scene's own metres. A scene made
 * here knows its own door exactly; a drawn scene's door is measured on the picture (door.ts).
 */
export function sceneDoor(pictures: ShellPictures): Door {
  const shell = buildShell(pictures, { plain: true });
  const from = SCENE_HOUSE.x - shell.width / 2;
  return { z: SCENE_HOUSE.z + shell.depth / 2, left: from + DOOR_DRAWN.left * shell.width, right: from + DOOR_DRAWN.right * shell.width, top: SHELL_DEFAULTS.wallHeight * (1 - DOOR_DRAWN.top) };
}

/**
 * The yard and the road from the painter's eye, as the scene's prompt asks. `plain` gives the guide to paint over:
 * flat pale ground, the road as a plain band, the house as pale shapes, an empty sky.
 */
export function sceneView(renderer: THREE.WebGLRenderer, pictures: ShellPictures, trees: TreeModels | null, plain = false, fit: Fit = FIT_ASKED, width = 1920, height = 1080): HTMLCanvasElement {
  const scene = new THREE.Scene();
  let sky: ReturnType<typeof addSky> | null = null;
  const shell = buildShell(pictures, { plain });
  shell.group.position.set(SCENE_HOUSE.x, 0, SCENE_HOUSE.z);
  scene.add(shell.group);
  drawingLight(scene, SUN_OFFSET);
  const roadZ = -(ROAD.near + ROAD.far) / 2;
  const roadWide = ROAD.far - ROAD.near;
  if (plain) {
    scene.background = new THREE.Color(0xdfe6ee);
    const flat = (w: number, d: number, x: number, z: number, y: number, color: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      scene.add(m);
    };
    flat(4000, 4000, 0, -1900, 0, 0xb9c4a2);
    flat(4000, roadWide, 0, roadZ, 0.01, 0xcbb894);
    flat(46, -SCENE_HOUSE.z - ROAD.far + 8, 0, (SCENE_HOUSE.z - ROAD.far - 8) / 2 + 4, 0.005, 0xd8cdb4);
  } else {
    scene.fog = new THREE.Fog(AIR, 60, 520);
    sky = addSky(scene);
    const spots: TreeSpot[] = [];
    let seed = 311;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 34; i++) {
      const x = (rand() - 0.5) * 150;
      const z = SCENE_HOUSE.z - 6 - rand() * 70;
      if (Math.abs(x - SCENE_HOUSE.x) < 13 && z > SCENE_HOUSE.z - 12) continue;
      spots.push({ kind: rand() < 0.6 ? 'tree_pine_b' : 'tree_pine_a', x, z, scale: 1 + rand() * 0.6, turn: rand() * 6.28 });
    }
    scene.add(
      buildGround(
        {
          x: 0,
          z: -45,
          size: 190,
          pixels: 1024,
          roads: [{ points: [{ x: -95, z: roadZ }, { x: 95, z: roadZ }], width: roadWide }],
          yards: [{ x: SCENE_HOUSE.x, z: (SCENE_HOUSE.z - ROAD.far) / 2 + 1, halfX: 21, halfZ: (-SCENE_HOUSE.z - ROAD.far) / 2 + 5 }],
          trees: spots,
        },
        5501
      )
    );
    if (trees) scene.add(plantTrees(trees, spots));
  }
  const camera = new THREE.PerspectiveCamera(fit.fov, width / height, 0.5, 2000);
  camera.position.set(0, fit.height, 0);
  camera.rotation.set(-THREE.MathUtils.degToRad(fit.pitch), 0, 0);
  camera.updateMatrixWorld();
  sky?.update(0, camera);
  const canvas = snapshot(renderer, scene, camera, width, height);
  dispose(scene);
  return canvas;
}

/** Give back what a thrown-away scene held. (Shared models keep their shapes: only what was made here goes.) */
function dispose(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.shared) return;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const map = (m as THREE.MeshToonMaterial).map;
      if (map && map instanceof THREE.CanvasTexture) map.dispose();
    }
  });
}

/** Every stand-in, made ready as a drawn picture would be. The cut-out and the scene show the stand-in shell. */
export function makeStandIns(renderer: THREE.WebGLRenderer, trees: TreeModels | null): Map<Slot, Picture> {
  const out = new Map<Slot, Picture>();
  const sheet = wallsSheet();
  const walls = prepare('walls', sheet, sheet.width, sheet.height, 'stand-in');
  const thatch = thatchTile();
  out.set('walls', walls);
  out.set('roof', prepare('roof', thatch, thatch.width, thatch.height, 'stand-in'));
  const wears: ShellPictures = { front: walls.walls?.front, side: walls.walls?.side, thatch };
  const cut = cutoutView(renderer, wears);
  out.set('cutout', prepare('cutout', cut, cut.width, cut.height, 'stand-in'));
  const view = sceneView(renderer, wears, trees);
  const scene = prepare('scene', view, view.width, view.height, 'stand-in');
  scene.door = sceneDoor(wears);
  out.set('scene', scene);
  return out;
}

export type { Shell };
