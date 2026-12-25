import * as THREE from 'three';
import type { Car } from '../car/car';
import { makeDust } from '../car/dust';
import type { LabDrive } from '../car/labDrive';
import type { Looks } from '../car/looks';
import type { DriveInput } from '../input';
import { pictureTexture } from '../labs/house/pictures';
import { snapshot } from '../labs/house/standIns';
import { airUniforms } from '../look/air';
import type { Look } from '../look/grade';
import type { Season } from '../look/season';
import { skyUniforms } from '../look/sky';
import { mirrorWater } from '../look/water';
import type { Thing } from '../town/things';
import { Chase } from '../world/chase';
import { buildWorld, type World } from '../world/world';
import { Delivery, type News } from './delivery';
import { findDoor, RING, type Place } from './doors';
import { fittedFrom, type Fitted, type Job } from './goods';
import { Kite } from './kite';
import type { Load } from './load';
import { DOOR, garageCamera } from './place';
import { Senders } from './senders';
import { Turbo } from './turbo';

/**
 * The other side of the roller door. It is the world itself (src/world/world.ts): the valley, the pass, the town
 * and everyone and everything in it, the same one the town's own page drives in. So whatever lives in the world
 * (its people, what breaks, the trouble made, the watch, the animals) is in every delivery without a line here.
 *
 * What this adds is the garage's own: the crossing at the red gate, the hour a job asks for, the stream over the
 * road, the car's own lamps at night, the load on the roof, the door a load goes to with the kite flown over it
 * (kite.ts) and the place before it to stop, whoever waits there and whoever has something to send (senders.ts),
 * and what a delivery is worth (delivery.ts).
 *
 * The red gate stands for the garage's door. A plane through it is the door's plane: whatever is a metre in front of
 * the one is a metre in front of the other, so the car comes out of the gate as it went in at the door, and the view
 * through the open door can be drawn from here.
 */
const NIGHT_LOOK: Look = { dark: [0.008, 0.014, 0.05], light: [0.96, 1.0, 1.06], colour: 1.05, contrast: 0.2, corners: 0.34, glow: 0.85 };
/** Where the stream crosses the road, and how wide it is. */
const FORD = { z: 137, half: 3.6 };
const GATE_HALF = 5.4;
/** How near a stall trouble has to be made to be the trouble that was asked for, metres. */
const AT_THE_STALL = 6;

export interface Told {
  news: News[];
  /** The load has been handed over, or what was to come down is down. */
  delivered: boolean;
  /** Back through the red gate. */
  home: boolean;
}

export interface RoadAsks {
  light: boolean;
  easy: boolean;
  season?: Season;
  /** How many townspeople, if not the usual number; 0 for none. And whether they are drawn in code. */
  people?: number | null;
  standIns?: boolean;
  /** How many times each errand has been done before (the save): senders.ts adds to it. */
  errands?: Record<string, number>;
}

export class Road {
  readonly drive: LabDrive;
  /** The camera that follows the car: the world's own (src/world/chase.ts). */
  readonly chase: Chase;
  delivery = new Delivery(null, 1);
  fitted: Fitted = fittedFrom({});
  turbo = new Turbo(this.fitted);
  /** Metres down the road from the red gate, how far that is to where the load is waited for, and how far off any road's edge the car is. */
  along = 0;
  length = 1;
  off = 0;
  wet = false;
  handed = false;
  /** Where the load in hand goes, if there is one: the door, and the place in the street before it. */
  place: Place | null = null;
  /** What a trouble job asks to be brought down. */
  target: Thing | null = null;
  /** The kite flown over the door a load goes to, and the people the courier deals with: a part of the world, called 'errands'. */
  readonly kite = new Kite();
  readonly senders: Senders;
  /** The red gate: where it stands and the way the road runs down from it. */
  gate = { x: 0, z: 0, y: 0, heading: 0 };
  /** How strongly the under-glow shows at this hour. */
  private shine = 0.3;
  private night = false;
  private spray = makeDust(40);
  private line: Array<{ x: number; z: number; s: number }> = [];
  private near = 0;
  private lamps: THREE.SpotLight;
  private stream!: THREE.Mesh;
  private ring!: THREE.Mesh;
  private within!: THREE.Mesh;
  private covered = { right: 0, bottom: 0 };
  private told: Told = { news: [], delivered: false, home: false };
  private tell = (news: News): void => void this.told.news.push(news);
  private heard = 0;
  private clock = 0;

  private constructor(
    readonly world: World,
    private car: Car,
    private looks: Looks,
    private load: Load,
    errands: Record<string, number>
  ) {
    const { scene, plan, land } = world;
    const drive = (this.drive = world.drive);
    this.chase = new Chase(world);
    this.lamps = new THREE.SpotLight(0xffe6b0, 0, 70, 0.52, 0.75, 0.9);
    this.lamps.visible = false;
    scene.add(this.lamps, this.lamps.target, this.spray.mesh);
    this.senders = new Senders(world, { done: errands });
    world.add(this.senders);
    scene.add(this.kite.group, this.senders.group);

    // ---- The road as a line, from the red gate down to the town and on through it.
    const points = plan.roads[0].points;
    let top = 0;
    for (let i = 0; i < points.length; i++) if (Math.hypot(points[i].x - plan.start.x, points[i].z - plan.start.z) < 0.01) top = i;
    const gate = Math.max(1, top - 6);
    const down = points.slice(0, gate + 1).reverse();
    let s = 0;
    down.forEach((p, i) => {
      if (i) s += Math.hypot(p.x - down[i - 1].x, p.z - down[i - 1].z);
      this.line.push({ x: p.x, z: p.z, s });
    });
    const [a, b] = [points[gate + 1], points[gate - 1]];
    this.gate = { x: points[gate].x, z: points[gate].z, y: land.height(points[gate].x, points[gate].z), heading: Math.atan2(-(b.x - a.x), -(b.z - a.z)) };
    this.dressUp();

    // ---- What a delivery needs to know of every small step the car takes. The world moves the car in steps of a
    // hundred-and-twentieth of a second (world.step), and a knock to the load, the turbo waking and the car going
    // up through the gate are all things of one such step: so the world's drive is given this to do round each of
    // its own steps, and the world itself is left as it is.
    const stepped = drive.step.bind(drive);
    drive.step = (asked: DriveInput, dt: number): void => {
      this.turbo.step(asked.throttle, drive.tune, dt);
      const before = this.past();
      stepped(asked, dt);
      // The water drags: strongly at speed, hardly at all at a crawl.
      if (this.wet) drive.speed *= Math.exp(-dt * 0.09 * Math.abs(drive.speed));
      const { s: along, away } = this.nearest(drive.x, drive.z);
      this.along = along;
      this.off = this.offRoad(away);
      this.wet = this.stream.visible && Math.abs(drive.z - FORD.z) < FORD.half && Math.abs(drive.x) < 40;
      if (!this.handed) this.delivery.step(drive, dt, this.off, this.wet, this.tell);
      // Up through the gate, from the road's side of it to the other: home.
      const across = (drive.x - this.gate.x) * Math.cos(this.gate.heading) - (drive.z - this.gate.z) * Math.sin(this.gate.heading);
      if (before > 0.4 && this.past() <= 0.4 && Math.abs(across) < GATE_HALF) this.told.home = true;
    };
  }

  /** Build the world. It takes a few seconds, and is done once, the first time the door goes up. */
  static async build(car: Car, looks: Looks, load: Load, asks: RoadAsks): Promise<Road> {
    // (The world takes the car into its own scene. It is put back where it stood, in the garage, until it is driven out.)
    const stood = car.group.parent;
    const world = await buildWorld({ base: import.meta.env.BASE_URL, place: 'town', light: asks.light, car, easy: asks.easy, evening: false, season: asks.season ?? 'summer', people: asks.people, standIns: asks.standIns });
    stood?.add(car.group);
    return new Road(world, car, looks, load, asks.errands ?? {});
  }

  /** How far the car is down the road's side of the gate's plane: less than nothing is through it. */
  private past(): number {
    const { drive, gate } = this;
    return (drive.x - gate.x) * -Math.sin(gate.heading) + (drive.z - gate.z) * -Math.cos(gate.heading);
  }

  /** What a delivery adds to the world. */
  private dressUp(): void {
    const { world, gate } = this;
    const { scene } = world;
    const high = world.land.height;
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
    scene.add(this.stream);
    const wet = (this.spray.mesh.material as THREE.ShaderMaterial).uniforms;
    (wet.pale.value as THREE.Color).set(0xf0f6f8);
    (wet.shade.value as THREE.Color).set(0xa9c3cf);

    // Where to stop: a ring chalked on the street before the door.
    this.ring = new THREE.Mesh(new THREE.RingGeometry(RING - 0.3, RING, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9573c, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.ring.visible = false;
    scene.add(this.ring);

    // Seen from the road, the gate has the garage in it, once the car is on its way home.
    this.within = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.FrontSide }));
    this.within.position.set(gate.x, gate.y + 2.0, gate.z);
    this.within.rotation.y = gate.heading + Math.PI;
    this.within.visible = false;
    scene.add(this.within);
  }

  private nearest(x: number, z: number, all = false): { s: number; away: number } {
    let best = Infinity;
    const at = this.found;
    const { line } = this;
    const [from, to] = all ? [0, line.length - 1] : [Math.max(0, this.near - 8), Math.min(line.length - 1, this.near + 8)];
    for (let i = from; i < to; i++) {
      const [a, b] = [line[i], line[i + 1]];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
      const away = Math.hypot(a.x + dx * t - x, a.z + dz * t - z);
      if (away < best) {
        best = away;
        at.s = a.s + (b.s - a.s) * t;
        at.away = away;
        this.near = i;
      }
    }
    return at;
  }
  private found = { s: 0, away: 0 };

  /**
   * How far the car is past the edge of the nearest road: the road down from the pass and through the town (it is
   * `away` from that one's middle), the cross street, the lanes, or the square's open ground. Nothing, or less, is on a road.
   */
  private offRoad(away: number): number {
    const { plan, walks, drive } = this.world;
    const { x, z } = drive;
    let off = away - plan.roads[0].width / 2;
    for (let i = 1; i < plan.roads.length && off > 0; i++) {
      const { points, width } = plan.roads[i];
      const [a, b] = [points[0], points[points.length - 1]];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / Math.max(1e-6, dx * dx + dz * dz)));
      off = Math.min(off, Math.hypot(a.x + dx * t - x, a.z + dz * t - z) - width / 2);
    }
    if (off > 0 && walks && x > walks.square.x0 && x < walks.square.x1 && z > walks.square.z0 && z < walks.square.z1) off = 0;
    return off;
  }

  // ---- The hour. The car is painted with the same air as everything else, so the day is put back when it goes home.
  private setHour(hour: Job['hour']): void {
    const { world } = this;
    const night = (this.night = hour === 'night');
    // (The world's own hours: the day, and its golden evening for dusk. A night is its evening with the light taken
    // out of it, which the world does not have: that is done here, over the evening, and undone by the next hour set.)
    world.setHour(0.5);
    world.setHour(hour === 'day' ? 0 : 1);
    const fog = world.scene.fog as THREE.Fog;
    fog.far = night ? 300 : 560;
    this.lamps.visible = night;
    if (!night) {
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
    world.daylight.turn(moon);
    world.daylight.sun.color.set(0x9db4ff);
    world.daylight.sun.intensity = 0.55;
    world.daylight.sky.color.set(0x6b7fc4);
    world.daylight.sky.groundColor.set(0x1c2136);
    world.daylight.sky.intensity = 0.62;
    world.grade.set(NIGHT_LOOK, NIGHT_LOOK, 0);
  }
  /** Put the air back as the garage's day has it. */
  leave(): void {
    this.setHour('day');
    this.load.show(false);
  }

  /** What is seen of the pass through the open roller door, at the hour of the job, as wide as the garage's picture. */
  throughTheDoor(renderer: THREE.WebGLRenderer, job: Job | null, width: number, height: number): HTMLCanvasElement {
    const { world, gate } = this;
    this.prepare(job);
    this.within.visible = false;
    // The garage's eye, set down in this world as far behind the gate as it is from the door.
    const eye = garageCamera();
    eye.aspect = width / height;
    eye.near = Math.abs(DOOR.z) * 0.93;
    eye.far = 6000;
    const turn = new THREE.Matrix4().makeRotationY(gate.heading).setPosition(gate.x, gate.y, gate.z);
    const to = turn.multiply(new THREE.Matrix4().makeTranslation(-(DOOR.left + DOOR.right) / 2, 0, -DOOR.z));
    eye.applyMatrix4(to);
    eye.updateMatrixWorld();
    eye.updateProjectionMatrix();
    // (The world's sun and its people follow the car: it is stood in the gate for the picture, though it is not in it.)
    this.drive.place(gate.x, gate.z, gate.heading);
    world.see(0, eye);
    const picture = snapshot(renderer, world.scene, eye, width, height);
    this.leave();
    return picture;
  }
  private prepare(job: Job | null): void {
    this.setHour(job?.hour ?? 'day');
    this.shine = { day: 0.3, dusk: 0.65, night: 1.1 }[job?.hour ?? 'day'];
    this.lamps.color.set(this.looks.lampColour());
    this.stream.visible = !!job?.water;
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
    const { gate, drive, world } = this;
    this.fitted = fitted;
    this.turbo = new Turbo(fitted);
    drive.tune = { ...fitted.tune };
    world.scene.add(this.car.group);
    this.within.visible = false;
    const out = this.car.length / 2 + 0.4;
    drive.place(gate.x - Math.sin(gate.heading) * out + Math.cos(gate.heading) * aside, gate.z - Math.cos(gate.heading) * out - Math.sin(gate.heading) * aside, gate.heading);
    drive.speed = speed;
    drive.steer = steer;
    this.heard = world.trouble.total;
    this.take(job);
    this.senders.refill();
    this.settle();
  }

  /** A load is on the roof (or a job that has none is begun): where it goes, the ring before that door, and the count of what it is worth. */
  take(job: Job | null): void {
    const { world } = this;
    this.delivery = new Delivery(job, this.fitted.cargo);
    this.handed = false;
    this.place = job ? findDoor(world.plan, job.door) : null;
    this.target = null;
    if (job?.kind === 'trouble' && this.place) {
      // What is to come down: the lean-to that stands at that shop's front.
      const front = this.place.front;
      let best = Infinity;
      for (const thing of world.breaking.things) {
        if (thing.broken || !thing.parts.some((part) => part.kind === 'leanto')) continue;
        const far = Math.hypot(thing.x - (front?.x ?? this.place.x), thing.z - (front?.z ?? this.place.z));
        if (far < best) (best = far), (this.target = thing);
      }
    }
    this.load.show(!!job?.load);
    this.ring.visible = !!this.place && job?.kind !== 'trouble';
    this.kite.land();
    const place = this.place;
    if (job && place) {
      this.ring.position.set(place.x, world.ground(place.x, place.z) + 0.06, place.z);
      this.length = this.nearest(place.x, place.z, true).s;
      this.nearest(this.drive.x, this.drive.z, true);
      // The kite: its string is tied by the door, a little to one side of whoever waits there (or to the thing
      // they wait by, in the square; or to the stall that is to come down).
      const tied = this.target ? { x: this.target.x, z: this.target.z } : place.front ? { x: place.door.x - place.out.x * 0.8 + place.out.z * 0.75, z: place.door.z - place.out.z * 0.8 - place.out.x * 0.75 } : { x: place.door.x - place.out.x * 2.4, z: place.door.z - place.out.z * 2.4 };
      this.kite.fly(job.kind, tied.x, world.ground(tied.x, tied.z) + 2.3, tied.z, place.roof);
    }
    this.senders.expect(job, place);
    this.delivery.moved();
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
    this.delivery.moved();
    this.along = this.nearest(drive.x, drive.z, true).s;
    chase.snap(drive.x, drive.z, drive.heading);
  }

  /** Put the car back on the road down from the pass, at the place it is nearest to. */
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

  /** The car moves, the world answers, and the camera follows. What happened is told; the same paper is written on each time. */
  step(dt: number, asked: DriveInput): Told {
    const { drive, world, told, delivery } = this;
    told.news.length = 0;
    told.delivered = told.home = false;
    if (asked.reset) this.backOnRoad();
    world.step(dt, asked);

    // Whatever was broken since the last frame: at the stall that was asked for, or somewhere else.
    if (world.trouble.total > this.heard) {
      for (const spot of world.trouble.latest) {
        if (spot.ago > dt + 1e-4) break;
        if (this.target && Math.hypot(spot.x - this.target.x, spot.z - this.target.z) < AT_THE_STALL) delivery.asked += spot.worth;
        else delivery.other += spot.worth;
      }
      this.heard = world.trouble.total;
    }
    const job = delivery.job;
    if (!this.handed && job && this.place) {
      const there = job.kind === 'trouble' ? !!this.target?.broken : Math.hypot(drive.x - this.place.x, drive.z - this.place.z) < this.place.radius && Math.abs(drive.speed) < 0.8;
      if (there) {
        this.handed = told.delivered = true;
        this.ring.visible = false;
        this.load.show(false);
        // (The kite is pulled in; one tied to a stall that has come down is let go, and climbs away.)
        if (job.kind === 'trouble') this.kite.letGo();
        else this.kite.land();
        this.senders.received(job);
      }
    }
    // (The garage is seen in the gate by whoever is on the way home: with nothing to carry, from a little way down the road.)
    this.within.visible = !job || this.handed ? this.along > 30 : false;
    this.show(dt);
    return told;
  }

  private show(dt: number): void {
    const { drive, chase, world } = this;
    const splash = this.wet && Math.abs(drive.speed) > 2;
    this.spray.update({ x: drive.x, y: drive.y, z: drive.z, heading: drive.heading, sliding: splash ? 1 : 0 } as LabDrive, dt);
    // (Soft springs let the body go over further than the car's own lean allows, stiff ones hold it flat.)
    const { body } = this.looks;
    body.rotation.z *= this.fitted.roll;
    body.rotation.x *= this.fitted.roll;
    this.looks.glow(dt, this.shine);
    // A hurt load has slipped on its ropes.
    this.load.slip(1 - this.delivery.whole);
    this.ring.scale.setScalar(1 + 0.04 * Math.sin((this.clock += dt) * 4));
    if (this.lamps.visible) {
      const sin = Math.sin(drive.heading);
      const cos = Math.cos(drive.heading);
      this.lamps.position.set(drive.x - sin * 1.9, drive.y + 0.85, drive.z - cos * 1.9);
      const [x, z] = [drive.x - sin * 22, drive.z - cos * 22];
      this.lamps.target.position.set(x, world.land.height(x, z) + 0.1, z);
      this.lamps.intensity = 150;
    }
    // ---- The camera that follows: the world's own, a little wider while the turbo is awake.
    chase.update(dt);
    const zoom = 1 - 0.07 * this.turbo.awake;
    if (Math.abs(chase.camera.zoom - zoom) > 0.002) {
      chase.camera.zoom = zoom;
      chase.camera.updateProjectionMatrix();
    }
    // (By night the dark comes nearer than the day's haze does.)
    if (this.night) (world.scene.fog as THREE.Fog).near = 24;
    // (The kite, the signs and the page's pointer all ask where the eye is now, not where it was when a picture was last drawn.)
    chase.camera.updateMatrixWorld();
    this.kite.update(dt, chase.camera);
    world.see(dt, chase.camera);
  }

  draw(renderer: THREE.WebGLRenderer): void {
    this.world.draw(renderer, this.chase.camera);
  }

  resize(): void {
    this.chase.shape(innerWidth, innerHeight);
    this.cover(this.covered.right, this.covered.bottom);
  }
  /** So many pixels of the page are under a paper, at its right and at its bottom: the car is kept in the middle of what is left. */
  cover(right: number, bottom: number): void {
    const { camera } = this.chase;
    this.covered = { right, bottom };
    if (right || bottom) camera.setViewOffset(innerWidth, innerHeight, right / 2, bottom / 2, innerWidth, innerHeight);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
}
