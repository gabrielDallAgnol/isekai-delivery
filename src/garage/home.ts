import * as THREE from 'three';
import type { Car } from '../car/car';
import type { DriveInput } from '../input';
import type { Steps } from '../steps';
import { LabDrive } from '../car/labDrive';
import type { Looks } from '../car/looks';
import type { Opens } from '../car/panels';
import { poseCar } from '../car/pose';
import { byDay, PaintedScene } from '../labs/house/paintedScene';
import { pictureTexture } from '../labs/house/pictures';
import { holdToDoor } from '../labs/house/rooms';
import type { Art, RoomPicture } from './art';
import { Dressing, type Thing } from './dressing';
import { DECOR, decorNamed, KINDS, type Decor, type DecorName, type Hung, type KindName, type Stages } from './goods';
import { DESK, DOOR, footOf, GARAGE_FIT, garageCamera, PICTURE, RACK, rackPlace, SCREEN, SPOT_NAMES, SPOTS, TABLE, type Spot, type SpotName } from './place';
import { SOLIDS, volumeOf, type Volume } from './solid';

/**
 * The garage: one still picture, with the real car standing in it, and a few things put into the picture that can
 * change. From the back forward:
 *
 *   the picture      never moves; the eye never moves. On a phone a window slides over it, as over a large print
 *   the outside      what is seen through the door when it is up: the real pass, drawn once from where the eye would be
 *   the roller door  the door as it is painted, lifted out of the picture and rolled up behind the wall over it
 *   the dressing     parts on the rack, decorations in their places: painted into the picture itself (dressing.ts)
 *   the car          stands on the turntable, and is turned on it
 *
 * The car leaves by being driven, through the same door code as the painted house (rooms.ts, holdToDoor).
 */
export type View = 'all' | 'screen' | 'desk' | 'rack' | 'car' | 'leave' | { car: [number, number, number]; wide: number } | { spot: SpotName };
/** Where the page is not covered by a sheet, in pixels. */
export interface Free { left: number; top: number; right: number; bottom: number }
interface Box { u0: number; v0: number; u1: number; v1: number }

const ROLLS_UP = 1.5;
/** The same when he wants to go: the door flies up while the car is still turning to it, and is driven under as soon as it is so far up. */
const FLIES_UP = 0.5;
const HIGH_ENOUGH = 0.72;
/** How fast the car comes round to the door then (at rest it is TURNS), and the speed it has when it is let go, m/s. */
const TURNS = 4;
const WHIRLS = 11;
const LET_GO_AT = 5;
/** Shares of the picture's width to a pixel of the page, at the closest: the painting is kept 3456 dots wide. (The car may be looked at closer.) */
const CLOSEST = 1 / 3300;
/**
 * How the car stands on the turntable: its nose toward the eye, turned aside to be looked at, less so on a narrow page
 * (which would cut it off), and straight when something behind it is being looked at.
 */
const SHOWN = Math.PI - 0.62;
const NARROW = Math.PI - 0.3;
/** How tall each part is on its shelf, metres. */
const PART_TALL: Record<KindName, number> = { tyres: 0.58, engine: 0.54, turbo: 0.34, brakes: 0.36, springs: 0.46, diff: 0.36, steering: 0.4, shell: 0.6, nitro: 0.62 };
/** A decoration as it is to be put in this place. (What shows its left side is turned over where its right would be seen, and the other way about.) */
export function thingOf(decor: Decor, drawn: HTMLCanvasElement, spot: Spot): Thing {
  const solid = SOLIDS[decor.name];
  const shows = spot.at.x < 0 || Math.abs(Math.sin(spot.turn)) > 0.5 ? 'right' : 'left';
  const drawnSide = solid ? (decor.name === 'sofa' ? 'right' : 'left') : decor.side;
  return { drawn, tall: decor.tall, wide: decor.wide ?? 0.95, deep: decor.deep, solid, lit: decor.lit, over: !!drawnSide && drawnSide !== shows };
}

/** The room's stand-in while nobody is at home, dots across. */
const SMALL_ROOM = 640;

export class Home {
  readonly drive: LabDrive;
  /** The way the car faces on the turntable, and the way it is being turned to. */
  yaw = SHOWN;
  aim = SHOWN;
  /** How far the roller door is up (0 to 1), and whether it is wanted up. */
  up = 0;
  opens = false;
  /** He wants to be out of the door, and nothing is to be waited for. */
  quick = false;
  /** The driver has the car. */
  driving = false;
  /** How far one side is off the floor, on a jack, metres. */
  jack = 0;
  /** The way the car is wanted turned while it is being dressed, or null for the way it usually stands. */
  turned: number | null = null;
  /** How far the lamps are turned down, so that what shines under the car is seen: 0 is as painted. */
  dark = 0;
  private dimmed = 0;
  /** Everything that is a picture, with its colour in full light; and the lamps, with their strength. */
  private pictures: Array<{ paint: THREE.MeshBasicMaterial; full: THREE.Color }> = [];
  private lamps: Array<{ light: THREE.Light; full: number }> = [];
  private jacked = 0;
  private bounce = 0;
  private rolling: { from: number; t: number } | null = null;
  private leaf: THREE.Mesh;
  private outside: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>;
  private outsidePaint = new THREE.MeshBasicMaterial({ color: 0x12121a, fog: false, depthWrite: false });
  private sun: THREE.DirectionalLight;
  private dressing: Dressing;
  private moving = new Map<DecorName, THREE.Mesh>();
  /** The painted top on the turntable, which turns with the car; and the picture on the roller door. */
  private tops: THREE.Object3D[] = [];
  private murals: THREE.Object3D[] = [];
  private screen: { g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; words: string };
  private eye = garageCamera();
  private window: { u: number; v: number; w: number; h: number } | null = null;
  private view: View = 'all';
  private free: Free = { left: 0, top: 0, right: 1, bottom: 1 };
  /** How far the page has been slid sideways over the picture by a thumb, in shares of the picture. */
  slid = 0;
  /** The front wheels are turned, to show the steering; and how far the front left one is wanted off, with what is then seen. */
  steer = 0;
  wheelOff = { want: 0, brakes: 0, springs: 0 };
  private steered = 0;
  private off = 0;
  private shape: number;

  constructor(
    private art: Art,
    room: RoomPicture,
    private car: Car,
    private looks: Looks,
    /** The light and the ground, made before the picture is there (garageLab.ts). */
    readonly painted: PaintedScene,
    renderer: THREE.WebGLRenderer
  ) {
    this.painted.fit = { ...GARAGE_FIT };
    // (The chip's own picture takes the place of this one before anything is drawn.)
    const picture = room.canvas ?? Object.assign(document.createElement('canvas'), { width: PICTURE.width / 8, height: PICTURE.height / 8 });
    this.painted.setPicture({ slot: 'scene', canvas: picture, aspect: room.width / room.height, from: 'file', trouble: '' }, DOOR);
    this.shape = room.width / room.height;
    const { backdrop } = this.painted;
    if (room.chip && backdrop) {
      this.room = room;
      const hand = (chip: ImageBitmap) => {
        // (Handed over once, and then the page lets go of it.)
        Object.assign(backdrop, { image: chip, flipY: false, needsUpdate: true, onUpdate: () => ((backdrop.onUpdate = null), chip.close()) });
      };
      hand(room.chip);
      this.hand = hand;
      // (A phone may take the chip away from a page that lies behind another. Then it has to be handed over anew.)
      // The first picture after that finds only the closed one, for which three.js makes a texture of no size at all: it has
      // to be let go of before the good one is handed over, or the room stays black.
      const anew = async (): Promise<void> => {
        const { away } = this;
        const chip = await room.again(away ? SMALL_ROOM : undefined);
        // (He has gone out or come home meanwhile, and wants the other one.)
        if (away !== this.away) return chip.close(), anew();
        backdrop.dispose();
        hand(chip);
        this.rested = away;
      };
      renderer.domElement.addEventListener('webglcontextrestored', () => void anew());
    }
    this.eye.aspect = this.shape;
    this.eye.updateProjectionMatrix();
    const { scene } = this.painted;
    const day = byDay();

    // ---- The door's opening, twice over: what is seen through it, and in front of that the roller door, which is the
    // painted door laid back on the place it was painted from. Each corner of a sheet takes the bit of the picture that
    // the eye sees there, so either sheet lies on the picture exactly.
    const sheet = (): THREE.PlaneGeometry => {
      const shape = new THREE.PlaneGeometry(DOOR.right - DOOR.left, DOOR.top, 10, 16).translate((DOOR.left + DOOR.right) / 2, DOOR.top / 2, 0);
      const uv = shape.getAttribute('uv') as THREE.BufferAttribute;
      const at = shape.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < at.count; i++) {
        const p = this.onPicture(new THREE.Vector3(at.getX(i), at.getY(i), DOOR.z));
        uv.setXY(i, p.u, 1 - p.v);
      }
      return shape;
    };
    // (It hides nothing: a car that has driven out through it is drawn over it.)
    this.outside = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(sheet(), this.outsidePaint);
    this.outside.position.z = DOOR.z - 0.03;
    this.outside.renderOrder = -4;
    this.leaf = new THREE.Mesh(sheet(), new THREE.MeshBasicMaterial({ map: this.painted.backdrop, color: day, fog: false }));
    this.leaf.renderOrder = -3;
    for (const each of [this.outside, this.leaf]) {
      each.frustumCulled = false;
      scene.add(each);
    }

    // ---- The light: two tubes on the ceiling, over the car and a little toward the eye, brighter than the dim room of
    // the farmhouse that this light was made for.
    this.sun = this.painted.daylight.sun;
    this.sun.color.set(0xfff4e2);
    this.sun.intensity = 1.5;
    this.sun.shadow.radius = 5;
    for (const light of scene.children) {
      if (!(light instanceof THREE.HemisphereLight)) continue;
      light.color.set(0xe9edf0);
      light.groundColor.set(0x77685a);
      light.intensity = 1.4;
    }

    // ---- What is put into the picture: see dressing.ts. Only what moves is still a sheet of its own: the picture on the
    // roller door, which goes up with it, and the painted top on the turntable, which turns with the car.
    this.dressing = new Dressing(room, this.eye, this.painted.camera);

    // ---- The computer's screen: a lit sheet over the painted glass, with words on it.
    const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 240 });
    const tex = pictureTexture(canvas);
    this.screen = { g: canvas.getContext('2d')!, tex, words: '' };
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.wide * 0.94, SCREEN.high * 0.94), new THREE.MeshBasicMaterial({ map: tex, color: day }));
    glass.position.set(SCREEN.x + 0.005, SCREEN.y + 0.006, SCREEN.z + 0.02);
    scene.add(glass);

    this.drive = new LabDrive([], { minX: -2.6, maxX: 2.6, minZ: DOOR.z - 30, maxZ: TABLE.z + 0.6 });
    this.stand();
    const back = this.painted.scene.children.flatMap((c) => ((c as THREE.Mesh).isMesh ? [(c as THREE.Mesh).material as THREE.MeshBasicMaterial] : []));
    for (const paint of back) if (paint.isMeshBasicMaterial && paint.map && paint.map !== tex) this.pictures.push({ paint, full: paint.color.clone() });
    this.painted.camera.traverse((c) => {
      const paint = (c as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
      if (paint?.isMeshBasicMaterial && paint.map) this.pictures.push({ paint, full: paint.color.clone() });
    });
    for (const light of scene.children) if (light instanceof THREE.Light) this.lamps.push({ light, full: light.intensity });
    this.bringMoving();
  }

  /** The room, if it can be had again; how it is handed to the chip; and whether the car is out. */
  private room: RoomPicture | null = null;
  private hand: ((chip: ImageBitmap) => void) | null = null;
  private away = false;
  /**
   * The car is out on the road. The room is a third of all that the graphics chip holds then, and nobody sees it: a small
   * one takes its place, which is there at once should it be needed.
   */
  async rest(): Promise<void> {
    this.away = true;
    const small = await this.room?.again(SMALL_ROOM);
    if (!small) return;
    if (!this.away) return small.close();
    this.painted.backdrop!.dispose();
    this.hand!(small);
    this.rested = true;
  }
  private rested = false;
  /** It is on its way home: the room is wanted as it was. */
  async wake(): Promise<void> {
    this.away = false;
    if (!this.rested) return;
    const whole = await this.room!.again();
    if (this.away) return whole.close();
    this.rested = false;
    this.painted.backdrop!.dispose();
    this.hand!(whole);
  }

  /** What has its picture in use as long as the page is open: the door's and the turntable's. */
  get inUse(): Iterable<string> {
    return this.moving.keys();
  }

  /** What moves (dressing.ts has the rest): those whose pictures are there. Asked again once the last of them have come. */
  bringMoving(): void {
    for (const decor of DECOR) {
      const drawn = this.art.decor.get(decor.name);
      // (Its sheet is not drawn yet, or not there yet.)
      if (!drawn || this.moving.has(decor.name) || (decor.kind !== 'door' && decor.kind !== 'table')) continue;
      const flat = decor.kind === 'table';
      const shape = flat ? new THREE.CircleGeometry(TABLE.radius * 0.93, 72).rotateX(-Math.PI / 2) : new THREE.PlaneGeometry(DOOR.right - DOOR.left, DOOR.top);
      // (A little of the painted steel is left to show through the paint on the turntable: its scratches and shine.)
      const paint = new THREE.MeshBasicMaterial({ map: pictureTexture(drawn), color: byDay().multiplyScalar(0.86), transparent: true, opacity: flat ? 0.88 : 1, depthWrite: false, fog: false });
      const mesh = new THREE.Mesh(shape, paint);
      // Before the unseen floor, which lays the car's shadow over it.
      mesh.renderOrder = -2;
      mesh.frustumCulled = false;
      mesh.visible = false;
      this.painted.scene.add(mesh);
      this.pictures.push({ paint, full: paint.color.clone() });
      (flat ? this.tops : this.murals).push(mesh);
      this.moving.set(decor.name, mesh);
    }
  }

  /** What the computer in the picture shows: its desktop, small, with a word or two in a window. */
  say(lines: string[], wall = '#2f6a86'): void {
    const said = [wall, ...lines].join('|');
    if (said === this.screen.words) return;
    this.screen.words = said;
    const { g, tex } = this.screen;
    g.fillStyle = wall;
    g.fillRect(0, 0, 320, 240);
    g.fillStyle = 'rgba(20,12,8,.22)';
    g.beginPath();
    g.moveTo(0, 240);
    for (const [x, y] of [[0, 190], [70, 140], [130, 180], [210, 120], [320, 190], [320, 240]]) g.lineTo(x, y);
    g.fill();
    g.fillStyle = '#f3e8cf';
    g.fillRect(0, 0, 320, 26);
    ['#c8412f', '#e0a63a', '#3f6b4d', '#574469'].forEach((colour, i) => {
      g.fillStyle = '#231a16';
      g.fillRect(14, 40 + i * 48, 38, 38);
      g.fillStyle = colour;
      g.fillRect(18, 44 + i * 48, 30, 30);
    });
    g.fillStyle = '#231a16';
    g.fillRect(72, 48, 228, 160);
    g.fillStyle = '#f6eedb';
    g.fillRect(78, 54, 216, 148);
    g.fillStyle = '#2c5568';
    g.fillRect(78, 54, 216, 28);
    g.fillStyle = '#231a16';
    g.font = '900 44px "Zen Maru Gothic", sans-serif';
    lines.forEach((line, i) => g.fillText(line, 94, 134 + i * 50, 188));
    tex.needsUpdate = true;
  }

  /** Where in the picture a place in the room is painted, in shares of its width and height from the top left. */
  onPicture(at: THREE.Vector3): { u: number; v: number } {
    const p = at.clone().project(this.eye);
    return { u: p.x * 0.5 + 0.5, v: 0.5 - p.y * 0.5 };
  }
  /** Where on the page it is now, in pixels. */
  onPage(at: THREE.Vector3): { x: number; y: number } {
    const { u, v } = this.onPicture(at);
    const w = this.window!;
    return { x: ((u - w.u) / w.w) * innerWidth, y: ((v - w.v) / w.h) * innerHeight };
  }

  /** What is seen through the door: a picture as wide as the garage's own, or null for the dark. (A texture has been developed already, as the page itself is, and is laid on as it stands. Of it there is only the `part` with the door: garage/way.ts.) */
  setOutside(picture: HTMLCanvasElement | THREE.Texture | null, part = new THREE.Vector4(0, 0, 1, 1)): void {
    if (picture instanceof THREE.Texture) {
      this.developed.uniforms.seen.value = picture;
      this.developed.uniforms.part.value = part;
      this.outside.material = this.developed;
      return;
    }
    const paint = this.outsidePaint;
    this.outside.material = paint;
    paint.map?.dispose();
    paint.map = picture && pictureTexture(picture);
    paint.color.set(picture ? 0xffffff : 0x12121a);
    paint.needsUpdate = true;
  }
  private developed = new THREE.ShaderMaterial({
    uniforms: { seen: { value: null }, part: { value: new THREE.Vector4(0, 0, 1, 1) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D seen; uniform vec4 part; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(seen, (vUv - part.xy) / part.zw).rgb, 1.0); }',
    depthWrite: false,
  });
  /** What a developed picture is laid on with, made while the door is still shut: else its shader held up the first picture of the door going up. */
  outsideAhead(renderer: THREE.WebGLRenderer): void {
    // (One that fails is met again when it is drawn.)
    renderer.compileAsync(new THREE.Mesh(this.outside.geometry, this.developed), this.eye, this.painted.scene).catch(() => {});
  }

  /** The room a decoration takes up in a place, metres, or null if there is no picture of it. */
  volume(decor: Decor, spot: SpotName): Volume | null {
    const drawn = this.art.decor.get(decor.name);
    if (!drawn) return null;
    const { solid, tall, wide, deep } = thingOf(decor, drawn, SPOTS[spot]);
    const shape = drawn.width / drawn.height;
    const high = Math.min(tall, wide / shape);
    const size = solid ?? { wide: high * shape, high, deep: deep ?? (high * shape) / 2 };
    const { at, turn, kind } = SPOTS[spot];
    if (kind === 'poster') return volumeOf({ ...size, deep: 0.02 }, at.clone().setY(at.y - size.high / 2), turn);
    if (kind === 'hook' || kind === 'beam') return volumeOf({ ...size, deep: 0.1 }, at.clone().setY(at.y - size.high), turn);
    // (What is not a box is not turned either.)
    return volumeOf(size, footOf(SPOTS[spot], solid || !turn ? size.deep : size.wide), solid ? turn : 0);
  }

  /** Which parts stand on the rack (a kind whose best is on the car has nothing left there), and what hangs where. */
  furnish(onCar: Stages, hung: Hung): void {
    for (const mesh of this.moving.values()) mesh.visible = false;
    this.dressing.show(this.thingsFor(onCar, hung));
  }
  /** The same in pieces, before it is first shown: each thing is painted into the room by itself, and the room's own picture is handed to the chip. */
  *furnishing(onCar: Stages, hung: Hung, renderer: THREE.WebGLRenderer): Steps<void> {
    yield* this.dressing.making(this.thingsFor(onCar, hung));
    if (this.painted.backdrop) renderer.initTexture(this.painted.backdrop);
    yield;
  }
  private thingsFor(onCar: Stages, hung: Hung): Parameters<Dressing['show']>[0] {
    const things: Parameters<Dressing['show']>[0] = new Map();
    KINDS.forEach((kind, i) => {
      if ((onCar[kind.name] ?? 0) < 3) things.set(`rack/${kind.name}`, { thing: { drawn: this.art.parts.get(kind.name)!, tall: PART_TALL[kind.name], wide: 0.56 }, place: { at: rackPlace(i), kind: 'shelf', turn: 0 } });
    });
    for (const spot of SPOT_NAMES) {
      const decor = decorNamed(hung[spot]);
      const drawn = decor && this.art.decor.get(decor.name);
      if (!decor || !drawn) continue;
      const mesh = this.moving.get(decor.name);
      if (!mesh) things.set(`${spot}/${decor.name}`, { thing: thingOf(decor, drawn, SPOTS[spot]), place: SPOTS[spot] });
      else {
        mesh.visible = true;
        mesh.position.copy(SPOTS[spot].at);
        if (decor.kind === 'table') mesh.position.y = 0.004;
      }
    }
    return things;
  }

  // ---- The window on the picture.
  look(view: View, free: Free, at_once = false): void {
    if (view !== 'all') this.slid = 0;
    this.view = view;
    this.free = free;
    if (at_once) this.window = null;
  }
  /** A thumb has moved this many pixels along the wall. */
  slide(pixels: number): void {
    if (this.window) this.slid -= pixels * (this.window.w / innerWidth);
  }
  private round(points: THREE.Vector3[], room: number): Box {
    const at = points.map((p) => this.onPicture(p));
    const box = { u0: Math.min(...at.map((p) => p.u)), u1: Math.max(...at.map((p) => p.u)), v0: Math.min(...at.map((p) => p.v)), v1: Math.max(...at.map((p) => p.v)) };
    return { u0: box.u0 - room, u1: box.u1 + room, v0: box.v0 - room * this.shape, v1: box.v1 + room * this.shape };
  }
  private box(): Box {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const view = this.view;
    if (view === 'all') return { u0: 0.32, v0: 0, u1: 0.68, v1: 1 };
    if (view === 'screen') return this.round([v(SCREEN.x - SCREEN.wide / 2, SCREEN.y - SCREEN.high / 2, SCREEN.z), v(SCREEN.x + SCREEN.wide / 2, SCREEN.y + SCREEN.high / 2, SCREEN.z)], 0.004);
    if (view === 'desk') return this.round([v(DESK.x - 0.75, 0.4, DESK.z), v(DESK.x + 0.75, 1.5, DESK.z)], 0.012);
    if (view === 'rack') return this.round([v(RACK.x - RACK.wide / 2, 0.1, RACK.z), v(RACK.x + RACK.wide / 2, RACK.top + 0.05, RACK.z)], 0.012);
    if (view === 'car') {
      // (As wide as the car is, the way it is turned: side on it is more than twice as wide as nose on.)
      const half = Math.max(1.9, 0.15 + 2.25 * Math.abs(Math.sin(this.rests)) + 0.95 * Math.abs(Math.cos(this.rests)));
      return this.round([v(-half, 0, TABLE.z + 0.9), v(half, 0, TABLE.z + 0.9), v(0, 1.45, TABLE.z)], 0.015);
    }
    if (view === 'leave') return this.round([v(-1.75, 0, TABLE.z + 2.2), v(1.75, 0, TABLE.z + 2.2), v(0, DOOR.top + 0.45, DOOR.z)], 0.01);
    if ('car' in view) {
      // (Reckoned from how the car will stand, not from how it stands now: so the page moves once, and does not swing about after it.)
      const [x, y, z] = view.car;
      const turn = this.rests;
      const at = v(TABLE.x + x * Math.cos(turn) + z * Math.sin(turn), y + this.jack, TABLE.z - x * Math.sin(turn) + z * Math.cos(turn));
      return this.round([at.clone().add(v(-view.wide / 2, -view.wide * 0.29, 0)), at.clone().add(v(view.wide / 2, view.wide * 0.29, 0))], 0);
    }
    const spot = SPOTS[view.spot];
    const middle = spot.at.clone();
    if (spot.kind === 'door') return this.round([v(DOOR.left - 0.3, -0.1, DOOR.z), v(DOOR.right + 0.3, DOOR.top + 0.4, DOOR.z)], 0);
    if (spot.kind === 'table') return this.round([v(-TABLE.radius, 0, TABLE.z), v(TABLE.radius, 0, TABLE.z), v(0, 0, TABLE.z - TABLE.radius), v(0, 0, TABLE.z + TABLE.radius)], 0.01);
    if (spot.kind === 'beam') return this.round([middle.clone().add(v(-2.1, -1.1, 0)), middle.clone().add(v(2.1, 0.3, 0))], 0);
    if (spot.kind === 'floor') {
      const foot = footOf(spot, 0.8);
      return this.round([foot.clone().add(v(-0.95, -0.25, 0)), foot.clone().add(v(0.95, 1.6, 0))], 0);
    }
    middle.y += spot.kind === 'hook' ? -0.3 : spot.kind === 'poster' ? 0 : 0.2;
    // (On a side wall the room for it runs away from the eye.)
    if (spot.kind === 'poster' && spot.turn) return this.round([middle.clone().add(v(0, -0.62, -0.9)), middle.clone().add(v(0, 0.62, 0.9))], 0.02);
    return this.round([middle.clone().add(v(-0.6, -0.62, 0)), middle.clone().add(v(0.6, 0.62, 0))], 0);
  }
  private framed = false;
  private frameWindow(dt: number): void {
    const { free, shape } = this;
    const box = this.box();
    const wide = Math.max(1, free.right - free.left);
    const high = Math.max(1, free.bottom - free.top);
    // Pictures per pixel: enough to hold the box, and never so much that the free part of the page runs off the picture.
    // Nor any closer than the painting can bear: looked at closer than this it is a blur, whatever stands in it.
    const least = this.view === 'screen' ? 0 : this.view === 'desk' || this.view === 'rack' || (typeof this.view === 'object' && 'spot' in this.view) ? CLOSEST : CLOSEST / 2;
    // (What is under the bar is picture too: the whole page is kept on it from top to bottom.)
    const below = free.right < innerWidth || free.left > 0 ? free.bottom : innerHeight;
    const per = Math.min(Math.max((box.u1 - box.u0) / wide, (box.v1 - box.v0) / shape / high, least), 1 / wide, 1 / shape / below);
    const [fw, fh] = [wide * per, high * per * shape];
    const slide = this.view === 'all' ? this.slid : 0;
    const u = Math.min(1 - fw, Math.max(0, (box.u0 + box.u1) / 2 - fw / 2 + slide));
    if (this.view === 'all') this.slid = u - ((box.u0 + box.u1) / 2 - fw / 2);
    const v = Math.min(1 - fh, Math.max(0, (box.v0 + box.v1) / 2 - fh / 2));
    const want = { u: u - free.left * per, v: Math.min(1 - below * per * shape, Math.max(0, v - free.top * per * shape)), w: innerWidth * per, h: innerHeight * per * shape };
    this.framed = true;
    if (!this.window) this.window = want;
    else {
      const by = 1 - Math.exp(-dt * 5.5);
      for (const key of ['u', 'v', 'w', 'h'] as const) this.window[key] += (want[key] - this.window[key]) * by;
      this.framed = (['u', 'v', 'w', 'h'] as const).every((key) => Math.abs(want[key] - this.window![key]) < 0.001 * want.w);
    }
    this.painted.look(this.window);
  }

  // ---- The car.
  /** The way it comes to rest for the view that is being looked at. */
  get rests(): number {
    if (this.turned !== null && (this.view === 'car' || (typeof this.view === 'object' && 'car' in this.view))) return this.turned;
    return this.view === 'car' ? SHOWN : this.view === 'all' || this.view === 'leave' ? (innerWidth < innerHeight ? NARROW : SHOWN) : Math.PI;
  }
  private stand(): void {
    this.drive.place(TABLE.x, TABLE.z, this.yaw);
  }
  /** Bring it in from outside: it rolls to the turntable by itself. */
  arrive(): void {
    this.painted.scene.add(this.car.group);
    this.driving = this.quick = false;
    this.up = 1;
    this.opens = true;
    this.yaw = this.aim = Math.PI;
    this.rolling = { from: DOOR.z - 2.2, t: 0 };
    this.drive.place(0, DOOR.z - 2.2, Math.PI);
  }
  /** Home is where it is: no more rolling. */
  settle(): void {
    this.rolling = null;
    this.drive.place(TABLE.x, TABLE.z, this.drive.heading);
    this.stand();
  }
  get arriving(): boolean {
    return !!this.rolling;
  }
  /** Is it standing square to the open door, ready to go? */
  get ready(): boolean {
    return this.up > (this.quick ? HIGH_ENOUGH : 0.97) && Math.abs(Math.sin(this.yaw / 2)) < (this.quick ? 0.04 : 0.02);
  }
  /** Has the car come round to where it was to be turned, and the picture to where it was to look? */
  get still(): boolean {
    return this.framed && !this.driving && !this.rolling && Math.abs(Math.sin((this.aim - this.yaw) / 2)) < 0.002;
  }
  /** Give the driver the car. */
  take(): void {
    this.driving = true;
    this.steer = this.steered = this.off = this.wheelOff.want = 0;
    this.looks.panels?.shut();
    this.yaw = this.aim = 0;
    this.stand();
    if (this.quick) this.drive.speed = LET_GO_AT;
  }
  /** Back on the turntable, where it stood. */
  putBack(): void {
    this.driving = this.opens = this.quick = false;
    this.rolling = null;
    this.yaw = this.drive.heading;
    this.aim = this.rests;
    this.stand();
  }
  /** It has been driven out: well past the wall. */
  get gone(): boolean {
    return this.driving && DOOR.z - this.drive.z > 2.4;
  }
  /** It comes off the jack with a bump. */
  drop(): void {
    this.jack = 0;
    this.bounce = 1;
  }

  step(dt: number, asked: DriveInput | null, soft: number): void {
    const { drive, car } = this;
    let rolled = 0;
    if (this.driving && asked) {
      let left = dt;
      while (left > 1e-5) {
        const step = Math.min(left, 1 / 120);
        drive.step(asked, step);
        holdToDoor(DOOR, car.length, drive, step);
        left -= step;
      }
      rolled = drive.speed * dt;
    } else if (this.rolling) {
      const rolling = this.rolling;
      rolling.t = Math.min(1, rolling.t + dt / 1.7);
      const eased = 1 - (1 - rolling.t) ** 2.2;
      const z = rolling.from + (TABLE.z - rolling.from) * eased;
      rolled = z - drive.z;
      drive.z = z;
      if (rolling.t >= 1) {
        this.rolling = null;
        this.opens = false;
        this.aim = this.rests;
        this.bounce = 0.5;
      }
    } else {
      let turn = this.aim - this.yaw;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      this.yaw += turn * (1 - Math.exp(-dt * (this.quick ? WHIRLS : TURNS)));
      this.stand();
    }
    this.up = Math.min(1, Math.max(0, this.up + (this.opens ? dt : -dt) / (this.quick ? FLIES_UP : ROLLS_UP)));
    const up = this.up * this.up * (3 - 2 * this.up);
    this.leaf.position.set(0, up * (DOOR.top - 0.06), DOOR.z - 0.02);
    for (const mesh of this.murals) mesh.position.set((DOOR.left + DOOR.right) / 2, DOOR.top / 2 + this.leaf.position.y, DOOR.z - 0.01);
    if (!this.driving && !this.rolling) for (const mesh of this.tops) mesh.rotation.y = this.yaw;
    // (Shut, the picture shows its own door.)
    this.leaf.visible = this.outside.visible = this.up > 0.001;

    poseCar(car.group, drive);
    this.jacked += (this.jack - this.jacked) * (1 - Math.exp(-dt * 9));
    car.group.position.y += this.jacked;
    this.steered += (this.steer - this.steered) * (1 - Math.exp(-dt * 6));
    car.setWheels(this.driving ? drive.steer : this.steered, rolled * car.rollPerMetre);
    this.off += Math.sign(this.wheelOff.want - this.off) * Math.min(Math.abs(this.wheelOff.want - this.off), dt / 0.8);
    this.looks.wheelOff(this.off, this.wheelOff.brakes, this.wheelOff.springs, this.jacked);
    this.bounce *= Math.exp(-dt * 4.5);
    const nod = this.bounce > 0.004 ? Math.sin(this.clock * 17) * this.bounce * 0.022 * soft : 0;
    this.clock += dt;
    car.setLean(drive.lean.side, drive.lean.fore);
    // (Home again with its lights off, its lamps go down.)
    car.made?.lights(dt, false);
    this.looks.body.rotation.z += nod;
    this.dimmed += (this.dark - this.dimmed) * (1 - Math.exp(-dt * 3.5));
    const bright = 1 - this.dimmed;
    for (const { paint, full } of this.pictures) paint.color.copy(full).multiplyScalar(bright);
    this.dressing.dim(bright);
    for (const { light, full } of this.lamps) light.intensity = full * (1 - this.dimmed * 0.8);
    this.looks.glow(dt, 0.55 + this.dimmed * 0.75);
    this.sun.target.position.set(drive.x, 0, drive.z);
    this.sun.position.set(drive.x + 5, 30, drive.z + 11);
    this.sun.target.updateMatrixWorld();
    this.frameWindow(dt);
  }
  private clock = 0;

  /** Which of the car's doors and lids a tap on the page fell on. */
  touch(x: number, y: number): Opens | null {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.painted.camera);
    return this.looks.panels?.hit(ray) ?? null;
  }

  /** A place on the car, in its own metres (nose -z, its left -x), as it now stands in the room. */
  onCar([x, y, z]: readonly [number, number, number]): THREE.Vector3 {
    const { heading, x: cx, z: cz } = this.drive;
    return new THREE.Vector3(cx + x * Math.cos(heading) + z * Math.sin(heading), y + this.jacked, cz - x * Math.sin(heading) + z * Math.cos(heading));
  }

  /** What a tap on the page fell on. */
  hit(x: number, y: number): 'desk' | 'rack' | 'car' | SpotName | null {
    const w = this.window!;
    const u = w.u + (x / innerWidth) * w.w;
    const v = w.v + (y / innerHeight) * w.h;
    const within = (box: Box) => u > box.u0 && u < box.u1 && v > box.v0 && v < box.v1;
    const v3 = (px: number, py: number, pz: number) => new THREE.Vector3(px, py, pz);
    if (within(this.round([v3(-1.7, 0, TABLE.z + 0.6), v3(1.7, 1.3, TABLE.z)], 0))) return 'car';
    if (within(this.round([v3(DESK.x - 0.8, 0.1, DESK.z), v3(DESK.x + 0.8, 1.4, DESK.z)], 0))) return 'desk';
    for (const name of SPOT_NAMES) {
      const { at, kind } = SPOTS[name];
      if (kind === 'door' || kind === 'table' || kind === 'beam') continue;
      const down = kind === 'hook' ? -0.5 : kind === 'poster' ? -0.4 : 0;
      if (within(this.round([v3(at.x - 0.3, at.y + down, at.z), v3(at.x + 0.3, at.y + (down ? 0.4 : 0.5), at.z)], 0))) return name;
    }
    if (within(this.round([v3(RACK.x - RACK.wide / 2, 0.1, RACK.z), v3(RACK.x + RACK.wide / 2, RACK.top, RACK.z)], 0))) return 'rack';
    return null;
  }

  resize(): void {
    this.painted.resize(innerWidth / innerHeight);
  }
}
