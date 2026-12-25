/**
 * The house look test: `?house` (add `&standins` to see it working before anything is drawn).
 *
 * One farmhouse shown four ways beside the car, to judge which ways of making buildings from drawn pictures hold up:
 * a generated shape (made from the one drawing by an image-to-3D service, and painted with that drawing), a painted
 * shell (drawn walls and thatch on a simple solid), a cut-out (one flat picture standing in the world), and a painted
 * scene (one whole picture behind a camera that never moves, with the car driving in it). The pictures are looked for
 * in public/art/house, or dropped on the page. What to draw, and what to look at: docs/house-look-test.md.
 *
 * From a script: `__HOUSE__` (see the end of this file).
 */
import * as THREE from 'three';
import { chosenHandling, setHandling } from '../car/handling';
import { LabDrive, type Post } from '../car/labDrive';
import { loadCar } from '../car/car';
import { makeDust } from '../car/dust';
import { poseCar } from '../car/pose';
import { Input, wantsTouch } from '../input';
import { addDaylight, developPicture, TOWARD_SUN } from '../look/daylight';
import { Grade } from '../look/grade';
import { buildGround } from '../look/ground';
import { mountains } from '../look/horizon';
import { AIR, addSky } from '../look/sky';
import { loadTrees, plantTrees, swayTrees, type TreeModels, type TreeSpot } from '../look/trees';
import { buildCutout } from './house/cutout';
import { readDoor, type DoorNumbers } from './house/door';
import { loadGeneratedHouse } from './house/generated';
import { INSIDE_ASKED, insideView } from './house/insideRoom';
import { FIT_ASKED, PaintedScene, ROAD, type Fit } from './house/paintedScene';
import { keepInFolder, keepNumbers, loadFolder, loadNumbers, readPicture, removeFromFolder, SLOT_NAMES, SLOTS, type Picture, type Slot } from './house/pictures';
import { Rooms, type Room } from './house/rooms';
import { buildShell, type Shell } from './house/shell';
import { makeStandIns, sceneView } from './house/standIns';

type Mode = 'road' | 'scene';
/** The painted scene's two pictures, by their slots: the yard and the inside of the house. */
type Scene = 'scene' | 'inside';

/** The road runs along z through x = 0; the car starts at its near end and drives toward -z. */
const ROAD_WIDTH = 5;
const START = { x: 0, z: 66 };
/** The houses stand to the right of the road, fronts to it. Near ones are passed closely; far ones are across a field. */
const NEAR_X = 14.5;
const FAR_X = 78;
const PLACES = {
  generated: { x: NEAR_X + 1.5, z: 26, says: 'generated shape' },
  shell: { x: NEAR_X, z: -16, says: 'painted shell' },
  cutout: { x: NEAR_X, z: -56, says: 'cut-out' },
  farGenerated: { x: FAR_X, z: -92, says: 'far: generated shape' },
  farShell: { x: FAR_X, z: -128, says: 'far: painted shell' },
  farCutout: { x: FAR_X, z: -160, says: 'far: cut-out' },
};
/**
 * A house's front faces the road, turned a little toward whoever drives up it: houses seldom stand square to a road,
 * and turned so the front catches the sun, where square on it lies in the shade of its own eaves.
 */
const FRONT_TO_ROAD = -Math.PI / 2 + THREE.MathUtils.degToRad(32);
/**
 * The cut-out is drawn from the house's front-right corner with the front taking two thirds of the width; for a house
 * of these proportions that is 36.6 degrees off the front. The card stands square to that line of sight.
 */
const CARD_TURN = FRONT_TO_ROAD + THREE.MathUtils.degToRad(36.6);
const LIMITS = { minX: -85, maxX: 112, minZ: -200, maxZ: 90 };

interface Settings {
  standIns: boolean;
  turning: boolean;
  labels: boolean;
  cutoutSize: number;
  fit: Fit;
  /** The fit of the inside of the house, the painted scene's second picture. */
  fitInside: Fit;
}
const KEPT = 'house-lab';
function kept(): Settings {
  const plain: Settings = { standIns: false, turning: false, labels: true, cutoutSize: 1, fit: { ...FIT_ASKED }, fitInside: { ...INSIDE_ASKED } };
  try {
    const saved = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Partial<Settings>;
    return { ...plain, ...saved, fit: { ...plain.fit, ...(saved.fit ?? {}) }, fitInside: { ...plain.fitInside, ...(saved.fitInside ?? {}) } };
  } catch {
    return plain;
  }
}

/** Where the trees stand: thick to the left of the road, behind the houses, and clear where the far houses must be seen. */
function treeSpots(light: boolean): TreeSpot[] {
  let seed = 2027;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots: TreeSpot[] = [];
  const count = light ? 46 : 96;
  for (let i = 0; i < count * 6 && spots.length < count; i++) {
    const x = LIMITS.minX - 20 + rand() * (LIMITS.maxX - LIMITS.minX + 60);
    const z = LIMITS.minZ - 20 + rand() * (LIMITS.maxZ - LIMITS.minZ + 40);
    if (Math.abs(x) < ROAD_WIDTH / 2 + 3.5) continue;
    // The near houses and their yards.
    if (x > 0 && x < NEAR_X + 15 && [PLACES.generated, PLACES.shell, PLACES.cutout].some((p) => z > p.z - 15 && z < p.z + 15)) continue;
    // The open field across which the far houses are seen.
    if (x > 0 && x < FAR_X + 14 && z < PLACES.farGenerated.z + 34 && z > PLACES.farCutout.z - 24) continue;
    const low = rand() < 0.22;
    if (low) spots.push({ kind: rand() < 0.5 ? 'bush_a' : rand() < 0.6 ? 'bush_b' : 'tree_sapling', x, z, scale: 1.2 + rand() * 1.4, turn: rand() * 6.28 });
    else spots.push({ kind: rand() < 0.62 ? 'tree_pine_b' : 'tree_pine_a', x, z, scale: 0.9 + rand() * 0.7, turn: rand() * 6.28 });
  }
  return spots;
}

export async function startHouseLab(asks: URLSearchParams, change: (lab: string) => void = () => {}): Promise<void> {
  document.title = 'House look test';
  document.body.style.cssText = 'margin:0;overflow:hidden;background:#8a93a6;touch-action:none;user-select:none;-webkit-user-select:none';
  const light = asks.get('quality') === 'low' || (asks.get('quality') !== 'high' && wantsTouch());
  const settings = kept();
  if (asks.has('standins')) settings.standIns = asks.get('standins') !== '0';
  const keep = () => {
    try {
      localStorage.setItem(KEPT, JSON.stringify(settings));
    } catch {
      // (Private browsing: nothing is kept, and nothing is lost by that.)
    }
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  developPicture(renderer);
  // (Counted over a whole frame, the grade's own pass included.)
  renderer.info.autoReset = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, light ? 1 : 2));
  renderer.domElement.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
  document.body.appendChild(renderer.domElement);
  const input = new Input(renderer.domElement);
  const grade = new Grade();

  // ------------------------------------------------------------------------------------------------------------
  // The road: a stretch of valley to drive along, with the houses beside it.
  // ------------------------------------------------------------------------------------------------------------
  const world = new THREE.Scene();
  world.fog = new THREE.Fog(AIR, 60, 520);
  const sky = addSky(world);
  world.add(mountains({ x: 0, z: -40 }));
  const daylight = addDaylight(world, light ? 30 : 38, light ? 1024 : 2048);
  const chase = new THREE.PerspectiveCamera(52, 16 / 9, 0.3, 7000);
  const spots = treeSpots(light);
  world.add(
    buildGround({
      x: 12,
      z: -58,
      size: 330,
      pixels: light ? 1024 : 2048,
      roads: [{ points: [{ x: 0, z: 125 }, { x: 0, z: -235 }], width: ROAD_WIDTH }],
      yards: [PLACES.generated, PLACES.shell, PLACES.cutout].map((p) => ({ x: (p.x + ROAD_WIDTH / 2) / 2 + 2, z: p.z, halfX: (p.x - ROAD_WIDTH / 2) / 2 + 4, halfZ: 9 })),
      trees: spots,
    })
  );

  const [car, trees, generated] = await Promise.all([
    loadCar(import.meta.env.BASE_URL, asks.get('car')),
    loadTrees(import.meta.env.BASE_URL).catch(() => null as TreeModels | null),
    loadGeneratedHouse(import.meta.env.BASE_URL),
  ]);
  // The generated house is a model, not made from the pictures on the page: it stands where it is whatever is dropped.
  const generatedPosts: Post[] = [];
  if (generated) {
    for (const place of [PLACES.generated, PLACES.farGenerated]) {
      const house = place === PLACES.generated ? generated.group : generated.group.clone();
      house.position.set(place.x, 0, place.z);
      house.rotation.y = FRONT_TO_ROAD;
      world.add(house);
      generatedPosts.push({ x: place.x, z: place.z, radius: generated.reach * 0.8 });
    }
  }
  if (trees) world.add(plantTrees(trees, spots));
  const treePosts: Post[] = spots.filter((s) => s.kind.startsWith('tree_pine')).map((s) => ({ x: s.x, z: s.z, radius: 0.35 * s.scale }));
  const drive = new LabDrive(treePosts, LIMITS);
  drive.easy = chosenHandling(asks);
  const dust = makeDust();
  world.add(dust.mesh);

  // ------------------------------------------------------------------------------------------------------------
  // The painted scene: its own small world, a backdrop and unseen ground.
  // ------------------------------------------------------------------------------------------------------------
  const painted = new PaintedScene(light ? 1024 : 2048);
  // The house can be driven into: behind the door of that picture is a second one, the inside (house/rooms.ts).
  const rooms = new Rooms(painted, car, light ? 1024 : 2048, (wears) => insideView(renderer, wears));
  // How the scene is fitted belongs to its picture and is kept beside it (scene.json); failing that, what this
  // browser last had; failing that, what the prompt asks for.
  // A scene made in code (a stand-in) is made from the prompt's eye and is always seen from it.
  const drawn = await loadFolder();
  const fitted = drawn.has('scene') ? await loadNumbers('scene') : null;
  if (fitted) for (const key of ['height', 'pitch', 'fov'] as const) if (typeof fitted[key] === 'number') settings.fit[key] = fitted[key];
  const fittedInside = drawn.has('inside') ? await loadNumbers('inside') : null;
  if (fittedInside) for (const key of ['height', 'pitch', 'fov'] as const) if (typeof fittedInside[key] === 'number') settings.fitInside[key] = fittedInside[key];
  /** Where the door is on each of the two pictures: four numbers kept beside its fit, or null where none are. */
  const doors: Record<Scene, DoorNumbers | null> = { scene: readDoor(fitted), inside: readDoor(fittedInside) };
  const useFit = () => {
    painted.setFit(drawn.has('scene') ? settings.fit : FIT_ASKED);
    rooms.inside.setFit(drawn.has('inside') ? settings.fitInside : INSIDE_ASKED);
  };
  useFit();

  // ------------------------------------------------------------------------------------------------------------
  // The pictures, and the houses made from them.
  // ------------------------------------------------------------------------------------------------------------
  /** Kept in the folder (true), or here for this visit only. */
  const inFolder = new Map<Slot, boolean>([...drawn.keys()].map((slot) => [slot, true]));
  let standIns: Map<Slot, Picture> | null = null;
  const picture = (slot: Slot): Picture | undefined => drawn.get(slot) ?? (settings.standIns ? (standIns ??= makeStandIns(renderer, trees)).get(slot) : undefined);

  const houses = new THREE.Group();
  houses.name = 'Houses';
  world.add(houses);
  let shell: Shell | null = null;
  const cards: THREE.Mesh[] = [];
  const labels: Array<{ el: HTMLDivElement; at: THREE.Vector3 }> = [];
  const labelLayer = document.createElement('div');
  labelLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;font:600 13px/1.2 ui-sans-serif,system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8)';
  document.body.appendChild(labelLayer);

  /** Give the painted scene's two pictures to their scenes, each with its door. (A scene made in code knows its own.) */
  const showScenes = () => {
    const scene = picture('scene');
    painted.setPicture(scene, drawn.has('scene') ? doors.scene : (scene?.door ?? null));
    rooms.setInside(drawn.get('inside'), doors.inside, picture('walls')?.walls?.side ?? null);
  };
  const rebuild = () => {
    useFit();
    for (const child of [...houses.children]) {
      houses.remove(child);
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          (m as THREE.MeshToonMaterial).map?.dispose();
          m.dispose();
        }
      });
    }
    cards.length = 0;
    labelLayer.replaceChildren();
    labels.length = 0;
    const walls = picture('walls')?.walls;
    const wears = { front: walls?.front, side: walls?.side, thatch: picture('roof')?.canvas };
    const posts: Post[] = [...treePosts, ...generatedPosts];
    const label = (says: string, x: number, y: number, z: number) => {
      const el = document.createElement('div');
      el.textContent = says;
      el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);white-space:nowrap;padding:2px 7px;border-radius:4px;background:rgba(20,18,24,.55)';
      labelLayer.appendChild(el);
      labels.push({ el, at: new THREE.Vector3(x, y, z) });
    };
    if (generated) for (const place of [PLACES.generated, PLACES.farGenerated]) label(place.says, place.x, generated.height + 0.8, place.z);
    for (const place of [PLACES.shell, PLACES.farShell]) {
      const built = buildShell(wears);
      built.group.position.set(place.x, 0, place.z);
      built.group.rotation.y = FRONT_TO_ROAD;
      houses.add(built.group);
      posts.push({ x: place.x, z: place.z, radius: built.reach * 0.82 });
      label(place.says, place.x, built.height + 0.8, place.z);
      shell = built;
    }
    const height = (shell?.height ?? 6.4) * settings.cutoutSize;
    for (const place of [PLACES.cutout, PLACES.farCutout]) {
      const card = buildCutout(picture('cutout'), height, TOWARD_SUN);
      card.mesh.position.set(place.x, 0, place.z);
      card.mesh.rotation.y = CARD_TURN;
      houses.add(card.mesh);
      cards.push(card.mesh);
      posts.push({ x: place.x, z: place.z, radius: card.width * 0.34 });
      label(place.says, place.x, height + 0.8, place.z);
    }
    drive.posts = mode === 'road' ? posts : [];
    roadPosts = posts;
    showScenes();
    showPictures();
    showInfo();
  };
  let roadPosts: Post[] = [];

  // ------------------------------------------------------------------------------------------------------------
  // The page: a bar of buttons, the pictures, a line of words.
  // ------------------------------------------------------------------------------------------------------------
  const bar = document.createElement('div');
  bar.id = 'house-bar';
  bar.style.cssText = 'position:fixed;left:0;top:0;padding:8px;display:flex;flex-wrap:wrap;gap:5px;font:13px/1.2 ui-sans-serif,system-ui,sans-serif;color:#fff;z-index:3;max-width:calc(100vw - 16px)';
  document.body.appendChild(bar);
  const button = (label: string, act: () => void, lit?: () => boolean) => {
    const b = document.createElement('button');
    b.textContent = label;
    const paint = () => (b.style.cssText = `font:inherit;padding:5px 10px;border-radius:5px;border:0;background:${lit?.() ? '#c98a2b' : '#2a2f3a'};color:#fff;cursor:pointer`);
    paint();
    b.onclick = () => {
      act();
      for (const each of repaint) each();
      b.blur(); // or Space, which brakes, would press it again
    };
    repaint.push(paint);
    bar.appendChild(b);
    return b;
  };
  const repaint: Array<() => void> = [];
  const info = document.createElement('div');
  info.style.cssText = 'position:fixed;left:8px;bottom:8px;right:8px;z-index:3;font:12px/1.4 ui-sans-serif,system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.85);pointer-events:none';
  // (On a phone the words go up under the buttons: at the foot they ran under the pedals.)
  if (wantsTouch()) Object.assign(info.style, { bottom: 'auto', top: '118px', fontSize: '11px' });
  document.body.appendChild(info);
  const panel = document.createElement('div');
  panel.id = 'house-pictures';
  panel.style.cssText = 'position:fixed;right:8px;top:48px;width:min(300px,calc(100vw - 16px));max-height:calc(100vh - 110px);overflow:auto;z-index:3;font:12px/1.35 ui-sans-serif,system-ui,sans-serif;color:#efe7d6;background:rgba(20,18,24,.82);border-radius:8px;padding:8px;display:none';
  document.body.appendChild(panel);
  const sliders = document.createElement('div');
  sliders.style.cssText = 'position:fixed;left:8px;top:48px;z-index:3;font:12px/1.35 ui-sans-serif,system-ui,sans-serif;color:#efe7d6;background:rgba(20,18,24,.82);border-radius:8px;padding:8px;display:none;width:min(280px,calc(100vw - 16px))';
  document.body.appendChild(sliders);
  const slider = (into: HTMLElement, name: string, min: number, max: number, step: number, get: () => number, set: (v: number) => void, unit = '') => {
    const row = document.createElement('label');
    row.style.cssText = 'display:block;margin:4px 0';
    const words = document.createElement('div');
    const range = document.createElement('input');
    range.type = 'range';
    range.min = String(min);
    range.max = String(max);
    range.step = String(step);
    range.style.cssText = 'width:100%';
    const show = () => {
      range.value = String(get());
      words.textContent = `${name}: ${get().toFixed(step < 1 ? 1 : 0)}${unit}`;
    };
    range.oninput = () => {
      set(Number(range.value));
      show();
      keep();
    };
    // (Let go once the drag is done, so the keys drive the car again.)
    range.onchange = () => range.blur();
    show();
    row.append(words, range);
    into.appendChild(row);
    return show;
  };

  let mode: Mode = asks.get('house') === 'scene' ? 'scene' : 'road';
  let gradeOn = true;
  /** The fit's sliders are out: at first only for a scene that has not been fitted yet, on a page with room for them. */
  let fitting = !fitted && !wantsTouch();
  /** Put the sliders and the pictures under the bar, however many rows the bar takes on this page. */
  const layOut = () => {
    const under = `${Math.round(bar.getBoundingClientRect().bottom + 4)}px`;
    panel.style.top = sliders.style.top = under;
    sliders.style.display = mode === 'scene' && fitting ? 'block' : 'none';
  };
  /** A fixed place to look from, set by a script; null follows the car. */
  let view: number[] | null = null;
  /** The way the road camera looks, which trails the car's heading. */
  let behind = 0;
  const setMode = (to: Mode) => {
    mode = to;
    input.rest();
    if (to === 'road') {
      drive.posts = roadPosts;
      drive.limits = LIMITS;
      drive.place(START.x, START.z, 0);
      behind = 0;
      world.add(car.group);
      chase.position.set(START.x, 2.4, START.z + 7);
    } else {
      drive.posts = [];
      const had = rooms.standIn;
      rooms.enter('yard');
      // (The inside's stand-in is made the first time the painted scene is opened: its row can show it now.)
      if (rooms.standIn !== had) showPictures();
      sceneLimits();
      drive.place(-Math.min(8, painted.halfWidthAt(ROAD.near) * 0.5), -(ROAD.near + ROAD.far) / 2, -Math.PI / 2);
    }
    layOut();
    labelLayer.style.display = to === 'road' && settings.labels ? 'block' : 'none';
    showInfo();
  };
  /** In the painted scene the car is kept where the page can show it. */
  const sceneLimits = () => {
    const half = Math.max(6, painted.halfWidthAt(ROAD.near) - 1.5);
    drive.limits = rooms.room === 'inside' ? rooms.insideLimits() : { minX: -half, maxX: half, minZ: -70, maxZ: -7.5 };
  };
  /** The car has driven through the door, into the other picture. */
  const roomChanged = () => {
    sceneLimits();
    for (const show of showFit) show();
    showInfo();
  };

  button('town', () => change('town'));
  button('road', () => setMode('road'), () => mode === 'road');
  button('painted scene', () => setMode('scene'), () => mode === 'scene');
  button('cut-out turns to face you', () => ((settings.turning = !settings.turning), keep()), () => settings.turning);
  button('names', () => ((settings.labels = !settings.labels), keep(), (labelLayer.style.display = mode === 'road' && settings.labels ? 'block' : 'none')), () => settings.labels);
  button('grade', () => ((gradeOn = !gradeOn), (grade.on = gradeOn)), () => gradeOn);
  button('drift handling', () => setHandling(drive, drive.easy ? 'drift' : 'easy'), () => !drive.easy);
  button('fit', () => ((fitting = !fitting), layOut()), () => fitting);
  button('grid', () => (rooms.inside.grid.visible = painted.grid.visible = !painted.grid.visible), () => painted.grid.visible);
  button('stand-ins', () => ((settings.standIns = !settings.standIns), keep(), rebuild()), () => settings.standIns);
  button('pictures', () => ((panel.style.display = panel.style.display === 'none' ? 'block' : 'none'), layOut()), () => panel.style.display !== 'none');

  const showFit: Array<() => void> = [];
  const fitWords = document.createElement('div');
  fitWords.style.cssText = 'margin-bottom:4px;color:#cfc6b3';
  fitWords.textContent = 'Fit the unseen ground to the picture being shown. Turn the grid on: the orange lines are the road\'s edges, the blue ones the door.';
  sliders.appendChild(fitWords);
  const keeping: Record<Scene, number> = { scene: 0, inside: 0 };
  /** The picture being shown, whose fit the sliders move: the yard's, or the inside's once the car has driven in. */
  const showing = (): Scene => (rooms.room === 'inside' ? 'inside' : 'scene');
  const fitOf = (slot: Scene) => (slot === 'inside' ? settings.fitInside : settings.fit);
  const fit = (change: Partial<Fit>, slot = showing()) => {
    Object.assign(fitOf(slot), change);
    useFit();
    // (Only in the scene: on the road these would replace the road's own limits with the scene's small yard.)
    if (mode === 'scene') sceneLimits();
    for (const show of showFit) show();
    keep();
    // (Kept beside the picture once the sliders have rested a moment, not at every step of a drag.)
    clearTimeout(keeping[slot]);
    // (Only beside the folder's own scene: a scene here for this visit must not overwrite the numbers of the one kept there.)
    // (The door's numbers are kept in the same file, and go back into it with the fit.)
    keeping[slot] = window.setTimeout(() => {
      if (inFolder.get(slot)) void keepNumbers(slot, { ...fitOf(slot), ...(doors[slot] ?? {}) });
    }, 400);
  };
  showFit.push(slider(sliders, 'eye height', 1.5, 12, 0.1, () => fitOf(showing()).height, (v) => fit({ height: v }), ' m'));
  showFit.push(slider(sliders, 'looking down', 0, 35, 0.1, () => fitOf(showing()).pitch, (v) => fit({ pitch: v }), '°'));
  showFit.push(slider(sliders, 'lens, top to bottom', 20, 75, 0.1, () => fitOf(showing()).fov, (v) => fit({ fov: v }), '°'));
  const sliderButton = (label: string, act: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'font:inherit;margin:4px 4px 0 0;padding:4px 8px;border-radius:5px;border:0;background:#2a2f3a;color:#fff;cursor:pointer';
    b.onclick = () => {
      act();
      b.blur();
    };
    sliders.appendChild(b);
  };
  sliderButton('as the prompt asks', () => fit(showing() === 'inside' ? { ...INSIDE_ASKED } : { ...FIT_ASKED }));
  sliderButton('save a guide to paint over', () => {
    const guide = sceneView(renderer, {}, null, true, FIT_ASKED);
    guide.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'scene_guide.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }, 'image/png');
  });

  const take = async (slot: Slot, file: Blob) => {
    const made = await readPicture(slot, file, 'dropped');
    if (!made) return;
    drawn.set(slot, made);
    inFolder.set(slot, await keepInFolder(slot, file));
    // (A new scene is a new painter's eye: the old picture's fit does not belong to it, and nor does its door.)
    if (slot === 'scene' || slot === 'inside') {
      doors[slot] = null;
      fit(slot === 'inside' ? { ...INSIDE_ASKED } : { ...FIT_ASKED }, slot);
    }
    rebuild();
  };
  const showPictures = () => {
    panel.replaceChildren();
    const head = document.createElement('div');
    head.style.cssText = 'margin-bottom:6px;color:#cfc6b3';
    head.textContent = 'Drop a picture on its row, or tap the row to choose a file.';
    panel.appendChild(head);
    for (const slot of SLOT_NAMES) {
      const has = drawn.get(slot);
      const row = document.createElement('div');
      row.dataset.slot = slot;
      row.style.cssText = 'display:flex;gap:8px;align-items:center;padding:6px;margin:4px 0;border-radius:6px;background:rgba(255,255,255,.06);cursor:pointer;border:1px dashed rgba(255,255,255,.25)';
      const thumb = document.createElement('canvas');
      thumb.width = 96;
      thumb.height = 72;
      thumb.style.cssText = 'flex:none;width:64px;height:48px;border-radius:4px;background:#efe6d2';
      const shown = has ?? (slot === 'inside' ? rooms.standIn?.picture : settings.standIns ? standIns?.get(slot) : undefined);
      if (shown) {
        const g = thumb.getContext('2d')!;
        const scale = Math.min(96 / shown.canvas.width, 72 / shown.canvas.height);
        g.drawImage(shown.canvas, (96 - shown.canvas.width * scale) / 2, (72 - shown.canvas.height * scale) / 2, shown.canvas.width * scale, shown.canvas.height * scale);
      }
      const words = document.createElement('div');
      words.style.cssText = 'flex:1;min-width:0';
      const state = has ? (inFolder.get(slot) ? 'in public/art/house' : 'for this visit only') : settings.standIns || slot === 'inside' ? 'stand-in (not drawn yet)' : 'not drawn yet';
      const name = document.createElement('div');
      name.style.cssText = 'font-weight:600';
      name.textContent = `${slot} · ${state}`;
      const says = document.createElement('div');
      says.style.cssText = 'color:#cfc6b3';
      says.textContent = `${SLOTS[slot].says}. For ${SLOTS[slot].usedBy}.`;
      words.append(name, says);
      if (has?.trouble) {
        const trouble = document.createElement('div');
        trouble.style.cssText = 'color:#ffb347';
        trouble.textContent = `Check: ${has.trouble}.`;
        words.appendChild(trouble);
      }
      row.append(thumb, words);
      if (has) {
        const off = document.createElement('button');
        off.textContent = '×';
        off.title = 'take this picture out';
        off.style.cssText = 'flex:none;font:inherit;padding:2px 8px;border-radius:5px;border:0;background:#4a3030;color:#fff;cursor:pointer';
        off.onclick = async (e) => {
          e.stopPropagation();
          if (slot === 'scene' || slot === 'inside') clearTimeout(keeping[slot]);
          if (inFolder.get(slot)) await removeFromFolder(slot);
          drawn.delete(slot);
          inFolder.delete(slot);
          rebuild();
          if (mode === 'scene') sceneLimits();
        };
        row.appendChild(off);
      }
      const choose = document.createElement('input');
      choose.type = 'file';
      choose.accept = 'image/png,image/jpeg,image/webp';
      choose.style.display = 'none';
      choose.onchange = () => choose.files?.[0] && take(slot, choose.files[0]);
      row.appendChild(choose);
      row.onclick = () => choose.click();
      row.ondragover = (e) => {
        e.preventDefault();
        row.style.background = 'rgba(201,138,43,.35)';
      };
      row.ondragleave = () => (row.style.background = 'rgba(255,255,255,.06)');
      row.ondrop = (e) => {
        e.preventDefault();
        // (The row's alone: the page's own listener would take the same file again, for whichever slot its name begins with.)
        e.stopPropagation();
        row.style.background = 'rgba(255,255,255,.06)';
        const file = e.dataTransfer?.files?.[0];
        if (file) take(slot, file);
      };
      panel.appendChild(row);
    }
  };
  // A picture dropped anywhere else on the page goes by its file's name, and must not make the browser leave the page.
  addEventListener('dragover', (e) => e.preventDefault());
  addEventListener('drop', (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    const slot = file && SLOT_NAMES.find((s) => file.name.toLowerCase().startsWith(s));
    if (file && slot) take(slot, file);
    else panel.style.display = 'block';
  });
  const showInfo = () => {
    // (The inside is not counted with the others: until it is drawn a stand-in is always shown, or there would be nowhere to arrive.)
    const missing = SLOT_NAMES.filter((slot) => !drawn.has(slot) && slot !== 'inside');
    const lines: string[] = [];
    if (missing.length) lines.push(`Not drawn yet: ${missing.join(', ')}${settings.standIns ? ' (stand-ins made in code are shown in their place)' : ' (a paper note stands in its place; "stand-ins" shows the lab working)'}.`);
    lines.push(wantsTouch() ? 'Left thumb steers. Right thumb on the stick: the middle is GAS, down is BRAKE (held: reverse), in is the HANDBRAKE.' : 'Arrows or WASD drive, hold Space with the throttle to slide, R puts the car back.');
    if (mode === 'scene') lines.push('The picture never moves. Drive along the road and into the yard: does the car stand on the ground, at the right size, with its shadow where shadows fall?');
    else lines.push('Drive past the near houses, then round the back of each, then look across the field at the far ones.');
    // (The painted scene has a second picture, behind the house's door.)
    if (mode === 'scene' && rooms.room === 'inside') lines[lines.length - 1] = `Inside the house${drawn.has('inside') ? '' : ' (a stand-in made in code until "inside" is drawn)'}. The picture never moves. The doorway leads back out to the yard.`;
    else if (mode === 'scene' && painted.door) lines.push('The big door slides open for the car: drive in at it, and back out again.');
    info.replaceChildren(...lines.map((line) => Object.assign(document.createElement('div'), { textContent: line })));
  };

  // ------------------------------------------------------------------------------------------------------------
  // A frame.
  // ------------------------------------------------------------------------------------------------------------
  rebuild();
  setMode(mode);
  if (!wantsTouch() && SLOT_NAMES.some((slot) => !drawn.has(slot) && slot !== 'inside')) panel.style.display = 'block';
  for (const each of repaint) each();

  const size = new THREE.Vector2();
  const ahead = new THREE.Vector3();
  const spot = new THREE.Vector3();
  let manual = false;
  const frame = (dt: number, draws = true) => {
    renderer.info.reset();
    const w = innerWidth;
    const h = innerHeight;
    renderer.getSize(size);
    if (size.x !== w || size.y !== h) {
      renderer.setSize(w, h, false);
      chase.aspect = w / h;
      chase.updateProjectionMatrix();
      painted.resize(w / h);
      rooms.inside.resize(w / h);
      if (mode === 'scene') sceneLimits();
      layOut();
    }
    const asked = input.read();
    if (asked.reset) setMode(mode);
    // The car moves in steps of its own length of time, however long a frame took.
    let left = dt;
    while (left > 1e-5) {
      const step = Math.min(left, 1 / 120);
      drive.step(asked, step);
      left -= step;
      // (In the painted scene a wall with a door in it stands in the car's way.)
      if (mode === 'scene') rooms.hold(drive, step);
    }
    if (mode === 'scene' && rooms.step(drive, dt)) roomChanged();
    poseCar(car.group, drive);
    if (mode === 'road') dust.update(drive, dt);
    car.setWheels(drive.steer, drive.speed * dt * car.rollPerMetre);
    car.setLean(drive.lean.side, drive.lean.fore);
    swayTrees(dt);

    if (mode === 'road') {
      // The camera sits behind the car and swings round after it, a little late.
      const lag = 1 - Math.exp(-dt * 3.2);
      let turn = drive.follow - behind;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      behind += turn * lag;
      // On a tall screen (a phone held upright) the view is narrow, and the car would fill it: the camera stands
      // further back and a little higher.
      const tall = Math.min(1.9, Math.max(1, 1 / chase.aspect)) ** 0.85;
      const back = 6.4 * tall;
      if (view) {
        chase.position.set(view[0], view[1], view[2]);
        chase.lookAt(view[3], view[4], view[5]);
      } else {
        spot.set(drive.x + Math.sin(behind) * back, 2.35 * (1 + 0.3 * (tall - 1)), drive.z + Math.cos(behind) * back);
        chase.position.lerp(spot, 1 - Math.exp(-dt * 9));
        ahead.set(drive.x - Math.sin(drive.heading + drive.slip) * 3.2, 1.05, drive.z - Math.cos(drive.heading + drive.slip) * 3.2);
        chase.lookAt(ahead);
      }
      const wide = 52 + 8 * Math.min(1, Math.abs(drive.speed) / 20);
      if (Math.abs(chase.fov - wide) > 0.05) {
        chase.fov += (wide - chase.fov) * Math.min(1, dt * 3);
        chase.updateProjectionMatrix();
      }
      chase.updateMatrixWorld();
      sky.update(dt, chase);
      daylight.follow(drive.x, drive.z);
      for (const card of cards) card.rotation.y = settings.turning ? Math.atan2(chase.position.x - card.position.x, chase.position.z - card.position.z) : CARD_TURN;
      if (settings.labels) {
        for (const { el, at } of labels) {
          spot.copy(at).project(chase);
          // (A name is shown only for what is near enough to be the thing looked at: past that, names pile up on the horizon.)
          const seen = at.distanceTo(chase.position) < 125 && spot.z < 1 && Math.abs(spot.x) < 1.1 && Math.abs(spot.y) < 1.1;
          el.style.display = seen ? 'block' : 'none';
          if (seen) {
            el.style.left = `${(spot.x * 0.5 + 0.5) * w}px`;
            el.style.top = `${(-spot.y * 0.5 + 0.5) * h}px`;
          }
        }
      }
      if (draws) grade.draw(renderer, world, chase);
    } else {
      rooms.shown.daylight.follow(drive.x, drive.z);
      if (draws) grade.draw(renderer, rooms.shown.scene, rooms.shown.camera);
    }
  };
  // (The clock starts at the first frame and never runs backwards: a frame's own time can be earlier than a time
  // read at the end of a long start.)
  let last = -1;
  const tick = (now: number) => {
    if (last < 0) last = now;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!manual) frame(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const lab = {
    /** For `npm run play`: ready, step(seconds), and time only when stepped once `manual` is set. */
    ready: true,
    get manual() {
      return manual;
    },
    set manual(on: boolean) {
      manual = on;
    },
    step: (dt = 1 / 60, draws = true) => frame(dt, draws),
    renderer,
    drive,
    get scene() {
      return mode === 'road' ? world : rooms.shown.scene;
    },
    get camera() {
      return mode === 'road' ? chase : rooms.shown.camera;
    },
    /** 'road' or 'scene'. */
    mode: (to: Mode) => (setMode(to), repaint.forEach((each) => each())),
    /** Put the car somewhere, nose turned so many degrees to the left of -z. */
    place: (x: number, z: number, degrees = 0) => {
      drive.place(x, z, THREE.MathUtils.degToRad(degrees));
      behind = drive.heading;
      chase.position.set(x + Math.sin(behind) * 6.4, 2.35, z + Math.cos(behind) * 6.4);
    },
    /** Look from [x, y, z] at [x, y, z] (six numbers) on the road, or null to follow the car again. */
    view: (to: number[] | null) => (view = to),
    standIns: (on: boolean) => ((settings.standIns = on), rebuild(), repaint.forEach((each) => each())),
    turning: (on: boolean) => (settings.turning = on),
    names: (on: boolean) => ((settings.labels = on), (labelLayer.style.display = mode === 'road' && on ? 'block' : 'none')),
    grid: (on: boolean) => (rooms.inside.grid.visible = painted.grid.visible = on),
    grade: (on: boolean) => (grade.on = gradeOn = on),
    fit: (change: Partial<Fit>) => fit(change),
    /**
     * Which room of the painted scene is shown: 'yard' or 'inside'. Given one, the car is put there first: in the yard
     * as R puts it, inside parked on the floor.
     */
    room: (to?: Room): Room => {
      if (to === 'yard') setMode('scene');
      else if (to === 'inside') {
        if (mode !== 'scene') setMode('scene');
        rooms.enter('inside');
        const at = rooms.parked;
        drive.place(at.x, at.z, at.heading);
        roomChanged();
      }
      if (to) repaint.forEach((each) => each());
      return rooms.room;
    },
    /**
     * Where the door is on the picture being shown: { door_left, door_right, door_top, wall_foot }, each a share of
     * the picture (docs/house-look-test.md says how to measure them); null for no door. Kept beside the picture.
     */
    door: (numbers: Record<string, number> | null) => {
      const slot = showing();
      doors[slot] = readDoor(numbers);
      showScenes();
      fit({}, slot);
      return rooms.shown.door;
    },
    /** The guide to paint the scene over, as a picture's address. */
    guide: () => sceneView(renderer, {}, null, true, FIT_ASKED).toDataURL('image/png'),
    /** What is loaded and what it came to. */
    state: () => ({
      mode,
      room: mode === 'scene' ? rooms.room : null,
      light,
      pictures: Object.fromEntries(SLOT_NAMES.map((slot) => [slot, drawn.get(slot) ? { from: drawn.get(slot)!.from, trouble: drawn.get(slot)!.trouble } : settings.standIns || slot === 'inside' ? { from: 'stand-in', trouble: standIns?.get(slot)?.trouble ?? '' } : null])),
      shell: shell ? { width: +shell.width.toFixed(2), depth: +shell.depth.toFixed(2), height: +shell.height.toFixed(2) } : null,
      generated: generated ? { height: +generated.height.toFixed(2), triangles: generated.triangles } : null,
      car: { which: car.which, x: +drive.x.toFixed(2), z: +drive.z.toFixed(2), speed: +drive.speed.toFixed(2), degrees: +THREE.MathUtils.radToDeg(drive.heading).toFixed(1) },
      door: rooms.shown.door && Object.fromEntries(Object.entries(rooms.shown.door).map(([key, value]) => [key, +value.toFixed(2)])),
      drawn: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles },
    }),
  };
  (window as unknown as Record<string, unknown>).__HOUSE__ = lab;
  (window as unknown as Record<string, unknown>).__LAB__ = lab;
}
