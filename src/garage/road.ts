import * as THREE from 'three';
import type { Car } from '../car/car';
import { makeDust } from '../car/dust';
import { braking, makeCarLamps, swinging } from '../car/lamps';
import { LabDrive } from '../car/labDrive';
import type { Looks } from '../car/looks';
import { poseCar } from '../car/pose';
import type { DriveInput } from '../input';
import { loadFolder, pictureTexture } from '../labs/house/pictures';
import { snapshot } from '../labs/house/standIns';
import { airUniforms } from '../look/air';
import { addDaylight, type OpenDaylight } from '../look/daylight';
import { STORYBOOK_DAY, type Grade, type Look } from '../look/grade';
import { buildGround } from '../look/ground';
import { mountains } from '../look/horizon';
import { Hours } from '../look/hour';
import { glossUniforms } from '../look/toon';
import { AIR, addSky, skyUniforms, type Sky } from '../look/sky';
import { loadTrees, plantTrees, swayTrees, type TreeModels } from '../look/trees';
import { mirrorWater, youngRice } from '../look/water';
import { takeApart } from '../town/bays';
import { TownBuilder } from '../town/builder';
import { buildTown, type TownPlan } from '../town/plan';
import { Delivery, type News } from './delivery';
import { fittedFrom, type Fitted, type Job } from './goods';
import type { Load } from './load';
import { DOOR, garageCamera } from './place';
import { Turbo } from './turbo';

/**
 * The other side of the roller door: the town and its pass, as the town lab builds them (src/labs/townLab.ts, whose
 * making and chasing camera are followed here and not changed), with what a delivery adds: the crossing at the red
 * gate, the hour the job asks for, the stream over the road, the load on the roof, and the place to stop.
 *
 * The red gate stands for the garage's door. A plane through it is the door's plane: whatever is a metre in front of
 * the one is a metre in front of the other, so the car comes out of the gate as it went in at the door, and the view
 * through the open door can be drawn from here.
 */
const NIGHT_LOOK: Look = { dark: [0.008, 0.014, 0.05], light: [0.96, 1.0, 1.06], colour: 1.05, contrast: 0.2, corners: 0.34, glow: 0.85 };
/** Where the stream crosses the road, and how wide it is. */
const FORD = { z: 137, half: 3.6 };
/** Where the load is waited for: just outside the town's gate. */
const STOP = { x: 0, z: 113, radius: 4.2 };
const GATE_HALF = 5.4;

export interface Told {
  news: News[];
  /** Stopped at the town's gate with the load. */
  delivered: boolean;
  /** Back through the red gate. */
  home: boolean;
}

export class Road {
  readonly world = new THREE.Scene();
  readonly drive: LabDrive;
  readonly chase = new THREE.PerspectiveCamera(52, 1, 0.3, 7000);
  delivery = new Delivery(null, 1);
  fitted: Fitted = fittedFrom({});
  turbo = new Turbo(this.fitted);
  /** Metres down the road from the red gate, how far that is to the town's gate, and how far off the road's edge the car is. */
  along = 0;
  length = 1;
  off = 0;
  wet = false;
  /** How strongly the under-glow shows at this hour. */
  private shine = 0.3;
  handed = false;
  private behind = 0;
  private hours: Hours;
  private sky!: Sky;
  private daylight: OpenDaylight;
  private dust = makeDust();
  private spray = makeDust(40);
  private gate = { x: 0, z: 0, y: 0, heading: 0 };
  private line: Array<{ x: number; z: number; s: number }> = [];
  private near = 0;
  /** The car's lamps (car/lamps.ts), as the world's own road has them: the beam and its cone on the road, the glows, the tail's lines. */
  private lamps = makeCarLamps((x, z) => this.plan.land.height(x, z));
  /** How far the lamps are on at this job's hour, and how dark it is. */
  private lit = 0;
  private dark = 0;
  private stream!: THREE.Mesh;
  private ring!: THREE.Mesh;
  private within!: THREE.Mesh;
  private covered = { right: 0, bottom: 0 };
  private plan!: TownPlan;

  private constructor(
    private car: Car,
    private looks: Looks,
    private load: Load,
    private grade: Grade,
    light: boolean
  ) {
    this.world.fog = new THREE.Fog(AIR, 70, 560);
    this.daylight = addDaylight(this.world, light ? 34 : 46, light ? 1024 : 2048);
    this.hours = new Hours(this.daylight, grade, this.world.fog);
    this.drive = new LabDrive();
    this.world.add(this.lamps.group);
  }

  /** Build the town and the pass. It takes a few seconds, and is done once, when the first load is taken. */
  static async build(car: Car, looks: Looks, load: Load, grade: Grade, light: boolean): Promise<Road> {
    const road = new Road(car, looks, load, grade, light);
    const [trees, pictures] = await Promise.all([loadTrees(import.meta.env.BASE_URL).catch(() => null as TreeModels | null), loadFolder()]);
    const walls = pictures.get('walls')?.walls;
    if (!walls?.front) throw new Error('the town needs the wall sheet (public/art/house/walls.jpg)');
    const { world, drive } = road;
    road.sky = addSky(world);
    const builder = new TownBuilder(takeApart(walls.front, walls.side, 2.7), pictures.get('roof')?.canvas ?? null, light);
    const plan = (road.plan = buildTown(builder, 1603, light ? 120 : 190, light ? 170 : 256));
    world.add(builder.finish(), mountains({ x: plan.middle.x, z: plan.middle.z }));
    world.add(buildGround({ x: plan.middle.x, z: plan.middle.z, size: plan.size, pixels: light ? 2048 : 4096, shape: plan.land.geometry(), roads: plan.roads, yards: plan.yards, trees: plan.trees }));
    if (trees) world.add(plantTrees(trees, plan.trees));
    if (plan.paddies?.length) world.add(youngRice(plan.paddies, light ? 4 : 6).mesh);
    world.add(road.dust.mesh, road.spray.mesh);
    drive.posts = plan.posts;
    drive.limits = plan.limits;
    drive.blocks = plan.footprints;
    drive.ground = plan.land.height;

    // ---- The road as a line, from the red gate down to the town and on through it.
    const points = plan.roads[0].points;
    let top = 0;
    for (let i = 0; i < points.length; i++) if (Math.hypot(points[i].x - plan.start.x, points[i].z - plan.start.z) < 0.01) top = i;
    const gate = Math.max(1, top - 6);
    const down = points.slice(0, gate + 1).reverse();
    let s = 0;
    down.forEach((p, i) => {
      if (i) s += Math.hypot(p.x - down[i - 1].x, p.z - down[i - 1].z);
      road.line.push({ x: p.x, z: p.z, s });
    });
    const [a, b] = [points[gate + 1], points[gate - 1]];
    road.gate = { x: points[gate].x, z: points[gate].z, y: plan.land.height(points[gate].x, points[gate].z), heading: Math.atan2(-(b.x - a.x), -(b.z - a.z)) };
    road.length = road.nearest(STOP.x, STOP.z, true).s;

    road.dressUp();
    return road;
  }

  /** What a delivery adds to the world. */
  private dressUp(): void {
    const { world, plan, gate } = this;
    const high = plan.land.height;
    // The stream: water laid a hand's breadth over the road, wider than the eye follows.
    const water = new THREE.PlaneGeometry(150, FORD.half * 2, 60, 6).rotateX(-Math.PI / 2);
    const at = water.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      const edge = at.getZ(i) / FORD.half;
      const z = FORD.z + Math.sin(x * 0.11) * 1.6 * Math.min(1, Math.abs(x) / 8) + edge * FORD.half * (1 + 0.22 * Math.sin(x * 0.37 + edge * 2));
      // (Its banks go down into the ground, so its edge is the ground's own and not a cut.)
      at.setXYZ(i, x, high(x, z) + 0.1 - 0.16 * Math.abs(edge) ** 4, z);
    }
    const still = water.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < still.count; i++) still.setXY(i, 0, 0);
    this.stream = new THREE.Mesh(water, mirrorWater());
    this.stream.frustumCulled = false;
    this.stream.visible = false;
    world.add(this.stream);
    const wet = (this.spray.mesh.material as THREE.ShaderMaterial).uniforms;
    (wet.pale.value as THREE.Color).set(0xf0f6f8);
    (wet.shade.value as THREE.Color).set(0xa9c3cf);

    // Where to stop: a ring chalked on the road.
    this.ring = new THREE.Mesh(new THREE.RingGeometry(STOP.radius - 0.32, STOP.radius, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9573c, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.ring.position.set(STOP.x, high(STOP.x, STOP.z) + 0.06, STOP.z);
    this.ring.visible = false;
    world.add(this.ring);

    // Seen from the road, the gate has the garage in it, once the car is on its way home.
    this.within = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.FrontSide }));
    this.within.position.set(gate.x, gate.y + 2.0, gate.z);
    this.within.rotation.y = gate.heading + Math.PI;
    this.within.visible = false;
    world.add(this.within);
  }

  private nearest(x: number, z: number, all = false): { s: number; away: number } {
    let best = Infinity;
    let at = { s: 0, away: 0 };
    const { line } = this;
    const [from, to] = all ? [0, line.length - 1] : [Math.max(0, this.near - 8), Math.min(line.length - 1, this.near + 8)];
    for (let i = from; i < to; i++) {
      const [a, b] = [line[i], line[i + 1]];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
      const away = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
      if (away < best) {
        best = away;
        at = { s: a.s + (b.s - a.s) * t, away };
        this.near = i;
      }
    }
    return at;
  }

  // ---- The hour. The car is painted with the same air as everything else, so the day is put back when it goes home.
  private setHour(hour: Job['hour']): void {
    const night = hour === 'night';
    // (The table is worked out only when it changes: it is made to change.)
    this.hours.set(0.5);
    this.hours.set(night ? 1 : hour === 'dusk' ? 0.8 : 0);
    const fog = this.world.fog as THREE.Fog;
    fog.near = night ? 24 : 70;
    fog.far = night ? 300 : 560;
    this.lit = night ? 1 : hour === 'dusk' ? 0.6 : 0;
    this.dark = night ? 1 : 0;
    // (The shine on the paint is for the road: indoors the car is as the garage's picture has it.)
    glossUniforms.uGloss.value = 1;
    if (!night) {
      airUniforms.uAirSun.value.set(0xffbe7c);
      airUniforms.uSunEdge.value.set(0xffb060);
      return;
    }
    airUniforms.uSkyLow.value.set(0x1f2a4c);
    airUniforms.uAirSun.value.set(0x2c3a66);
    airUniforms.uSunEdge.value.set(0x5d78b8);
    airUniforms.uGolden.value = 0.12;
    airUniforms.uMist.value = 0.4;
    fog.color.copy(airUniforms.uSkyLow.value);
    skyUniforms.uSkyHigh.value.set(0x0a1026);
    skyUniforms.uCloud.value.set(0x34406a);
    skyUniforms.uOvercast.value = 0.2;
    const moon = new THREE.Vector3(-0.35, 0.8, 0.45).normalize();
    this.daylight.turn(moon);
    this.daylight.sun.color.set(0x9db4ff);
    this.daylight.sun.intensity = 0.55;
    this.daylight.sky.color.set(0x6b7fc4);
    this.daylight.sky.groundColor.set(0x1c2136);
    this.daylight.sky.intensity = 0.62;
    this.grade.set(NIGHT_LOOK, NIGHT_LOOK, 0);
  }
  /** Put the air back as the garage's day has it. */
  leave(): void {
    this.setHour('day');
    glossUniforms.uGloss.value = 0;
    this.lamps.off();
    this.load.show(false);
  }

  /** What is seen of the pass through the open roller door, at the hour of the job, as wide as the garage's picture. */
  throughTheDoor(renderer: THREE.WebGLRenderer, job: Job | null, width: number, height: number): HTMLCanvasElement {
    this.prepare(job);
    this.within.visible = false;
    // The garage's eye, set down in this world as far behind the gate as it is from the door.
    const eye = garageCamera();
    eye.aspect = width / height;
    eye.near = Math.abs(DOOR.z) * 0.93;
    eye.far = 6000;
    const { gate } = this;
    const turn = new THREE.Matrix4().makeRotationY(gate.heading).setPosition(gate.x, gate.y, gate.z);
    const to = turn.multiply(new THREE.Matrix4().makeTranslation(-(DOOR.left + DOOR.right) / 2, 0, -DOOR.z));
    eye.applyMatrix4(to);
    eye.updateMatrixWorld();
    eye.updateProjectionMatrix();
    this.sky.update(0, eye);
    this.daylight.follow(gate.x, gate.z, gate.y);
    const picture = snapshot(renderer, this.world, eye, width, height);
    this.leave();
    return picture;
  }
  private prepare(job: Job | null): void {
    this.setHour(job?.hour ?? 'day');
    this.shine = { day: 0.3, dusk: 0.65, night: 1.1 }[job?.hour ?? 'day'];
    this.lamps.colour.set(this.looks.lampColour());
    this.stream.visible = !!job?.water;
    this.ring.visible = !!job;
  }

  /** The picture that stands in the red gate for whoever comes back up to it. */
  setWithin(room: HTMLCanvasElement): void {
    const c = Object.assign(document.createElement('canvas'), { width: 860, height: 420 });
    const g = c.getContext('2d')!;
    // (The middle of the garage's picture, with its edges let go into the air of the gate.)
    const w = room.width * 0.62;
    const h = (w * 420) / 860;
    g.drawImage(room, (room.width - w) / 2, room.height * 0.55 - h / 2, w, h, 0, 0, 860, 420);
    g.globalCompositeOperation = 'destination-in';
    for (const [x0, y0, x1, y1] of [[0, 0, 860, 0], [0, 0, 0, 420]]) {
      const soft = g.createLinearGradient(x0, y0, x1, y1);
      soft.addColorStop(0, 'rgba(0,0,0,0)');
      soft.addColorStop(0.1, '#000');
      soft.addColorStop(0.9, '#000');
      soft.addColorStop(1, x1 ? 'rgba(0,0,0,0)' : '#000');
      g.fillStyle = soft;
      g.fillRect(0, 0, 860, 420);
    }
    (this.within.material as THREE.MeshBasicMaterial).map = pictureTexture(c);
  }

  /** The car comes out of the gate, moving as it was when it went out at the door: so far aside, so fast. */
  enter(job: Job | null, fitted: Fitted, aside: number, speed: number, steer: number): void {
    this.prepare(job);
    const { gate, drive } = this;
    this.delivery = new Delivery(job, fitted.cargo);
    this.fitted = fitted;
    this.turbo = new Turbo(fitted);
    drive.tune = { ...fitted.tune };
    this.world.add(this.car.group);
    this.load.show(!!job);
    this.within.visible = false;
    this.handed = false;
    const out = this.car.length / 2 + 0.4;
    drive.place(gate.x - Math.sin(gate.heading) * out + Math.cos(gate.heading) * aside, gate.z - Math.cos(gate.heading) * out - Math.sin(gate.heading) * aside, gate.heading);
    drive.speed = speed;
    drive.steer = steer;
    this.settle();
  }
  /** Another setting of the car, on the way: the ECU was opened by the roadside. */
  retune(fitted: Fitted): void {
    this.fitted = fitted;
    this.turbo = new Turbo(fitted);
    this.drive.tune = { ...fitted.tune };
    this.delivery.springs = fitted.cargo;
  }
  private settle(): void {
    const { drive, chase } = this;
    this.behind = drive.heading;
    this.delivery.moved();
    this.along = this.nearest(drive.x, drive.z, true).s;
    const tall = this.tall();
    chase.position.set(drive.x + Math.sin(this.behind) * 6.4 * tall, drive.y + 2.35 * (1 + 0.3 * (tall - 1)), drive.z + Math.cos(this.behind) * 6.4 * tall);
  }
  private tall(): number {
    return Math.min(1.9, Math.max(1, 1 / this.chase.aspect)) ** 0.85;
  }

  /** Put the car back on the road, at the place it is nearest to. */
  backOnRoad(): void {
    this.nearest(this.drive.x, this.drive.z, true);
    const [a, b] = [this.line[this.near], this.line[Math.min(this.line.length - 1, this.near + 1)]];
    this.drive.place(a.x, a.z, Math.atan2(-(b.x - a.x), -(b.z - a.z)) + (this.handed ? Math.PI : 0));
    this.settle();
  }
  /** For checking: so many metres down the road, facing down it (or up). */
  putAt(along: number, speed = 0, up = false): void {
    let i = this.line.findIndex((p) => p.s >= along);
    if (i < 1) i = 1;
    const [a, b] = [this.line[i - 1], this.line[i]];
    this.drive.place(b.x, b.z, Math.atan2(-(b.x - a.x), -(b.z - a.z)) + (up ? Math.PI : 0));
    this.drive.speed = speed;
    this.settle();
  }

  /** The middle of the road so many metres down it from the red gate. */
  at(along: number): { x: number; z: number } {
    const i = Math.max(1, this.line.findIndex((p) => p.s >= along));
    const [a, b] = [this.line[i - 1], this.line[i]];
    const t = Math.min(1, Math.max(0, (along - a.s) / (b.s - a.s)));
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }

  step(dt: number, asked: DriveInput): Told {
    const { drive, gate, car } = this;
    const told: Told = { news: [], delivered: false, home: false };
    if (asked.reset) this.backOnRoad();
    let left = dt;
    while (left > 1e-5) {
      const step = Math.min(left, 1 / 120);
      this.turbo.step(asked.throttle, drive.tune, step);
      const before = (drive.x - gate.x) * -Math.sin(gate.heading) + (drive.z - gate.z) * -Math.cos(gate.heading);
      drive.step(asked, step);
      // The water drags: strongly at speed, hardly at all at a crawl.
      if (this.wet) drive.speed *= Math.exp(-step * 0.09 * Math.abs(drive.speed));
      const { s, away } = this.nearest(drive.x, drive.z);
      this.along = s;
      this.off = away - this.plan.roads[0].width / 2;
      this.wet = this.stream.visible && Math.abs(drive.z - FORD.z) < FORD.half && Math.abs(drive.x) < 40;
      if (!this.handed) this.delivery.step(drive, step, s, this.off, this.wet, (news) => told.news.push(news));
      // Up through the gate, from the road's side of it to the other: home.
      const after = (drive.x - gate.x) * -Math.sin(gate.heading) + (drive.z - gate.z) * -Math.cos(gate.heading);
      const across = (drive.x - gate.x) * Math.cos(gate.heading) - (drive.z - gate.z) * Math.sin(gate.heading);
      if (before > 0.4 && after <= 0.4 && Math.abs(across) < GATE_HALF) told.home = true;
      left -= step;
    }
    if (!this.handed && this.delivery.job && Math.hypot(drive.x - STOP.x, drive.z - STOP.z) < STOP.radius && Math.abs(drive.speed) < 0.8) {
      this.handed = told.delivered = true;
      this.ring.visible = false;
      this.load.show(false);
      this.within.visible = true;
    }
    if (!this.delivery.job) this.within.visible = this.along > 30;
    this.show(dt, car);
    return told;
  }

  private show(dt: number, car: Car): void {
    const { drive, chase } = this;
    poseCar(car.group, drive);
    this.dust.update(drive, dt);
    const splash = this.wet && Math.abs(drive.speed) > 2;
    this.spray.update({ x: drive.x, y: drive.y, z: drive.z, heading: drive.heading, sliding: splash ? 1 : 0 } as LabDrive, dt);
    car.setWheels(drive.steer, drive.speed * dt * car.rollPerMetre);
    car.setLean(drive.lean.side, drive.lean.fore);
    // (Soft springs let the body go over further than the car's own lean allows, stiff ones hold it flat.)
    const { body } = this.looks;
    body.rotation.z *= this.fitted.roll;
    body.rotation.x *= this.fitted.roll;
    this.looks.glow(dt, this.shine);
    // A hurt load has slipped on its ropes.
    this.load.slip(1 - this.delivery.whole);
    this.ring.scale.setScalar(1 + 0.04 * Math.sin((this.clock += dt) * 4));
    swayTrees(dt);
    this.lamps.update(dt, car.group, this.lit, this.dark, braking(drive), swinging(drive));
    // ---- The camera that follows, as the town lab's does.
    let turn = drive.heading + drive.slip * 0.8 - this.behind;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.behind += turn * (1 - Math.exp(-dt * 3.2));
    const tall = this.tall();
    const back = 6.4 * tall;
    const land = this.plan.land.height;
    const spot = new THREE.Vector3(drive.x + Math.sin(this.behind) * back, 2.35 * (1 + 0.3 * (tall - 1)), drive.z + Math.cos(this.behind) * back);
    spot.y += Math.max(drive.y, land(spot.x, spot.z) - 1.2);
    chase.position.lerp(spot, 1 - Math.exp(-dt * 9));
    const way = drive.heading + drive.slip;
    const ahead = new THREE.Vector3(drive.x - Math.sin(way) * 3.2, 1.05, drive.z - Math.cos(way) * 3.2);
    ahead.y += land(ahead.x, ahead.z);
    chase.lookAt(ahead);
    const wide = 52 + 8 * Math.min(1, Math.abs(drive.speed) / 20) + 5 * this.turbo.awake;
    if (Math.abs(chase.fov - wide) > 0.05) {
      chase.fov += (wide - chase.fov) * Math.min(1, dt * 3);
      chase.updateProjectionMatrix();
    }
    chase.updateMatrixWorld();
    this.sky.update(dt, chase);
    this.daylight.follow(drive.x, drive.z, drive.y);
  }
  private clock = 0;

  resize(): void {
    this.chase.aspect = innerWidth / innerHeight;
    this.cover(this.covered.right, this.covered.bottom);
  }
  /** So many pixels of the page are under a paper, at its right and at its bottom: the car is kept in the middle of what is left. */
  cover(right: number, bottom: number): void {
    this.covered = { right, bottom };
    if (right || bottom) this.chase.setViewOffset(innerWidth, innerHeight, right / 2, bottom / 2, innerWidth, innerHeight);
    else this.chase.clearViewOffset();
    this.chase.updateProjectionMatrix();
  }
}
