import * as THREE from 'three';
import { pictureTexture } from '../labs/house/pictures';
import type { Figure } from '../town/figures';
import type { Part, World } from '../world/world';
import { findDoor, type Place } from './doors';
import { ERRANDS, errandJob, type Errand, type Sign } from './errands';
import type { Job } from './goods';

/**
 * The people a courier deals with: whoever stands at a door with something to send, and whoever stands at another
 * waiting for it. They are townspeople like the rest, drawn on the same cards from the same sheets
 * (town/figures.ts), but they are placed and posed here, and they are few: three with something to send, and the one
 * who is waited on.
 *
 * Someone with something to send stands a step out of their own door and hails the car: the wave their sheet has, if
 * it has one, and a little jump for those whose sheet has none. Over their head is a sign of what they have, which
 * is seen from down the street. Stop beside them and the errand is offered (`offer`); the page shows the card.
 *
 * NOBODY IS EVER HIT, here as in the rest of the town. Each stands where the car can hardly come, a step from a
 * wall; and whoever the car's body would touch in the next half second is out of its way before then, back through
 * their own door, or behind the bench or the well for those who wait in the square. When there is trouble in the
 * town they go indoors as the townspeople do, and come out when it is quiet.
 *
 * It is a part of the world (world.ts, Part) and is added by the garage's road. Nothing is made while it runs.
 */

/** How many have something to send at one time. */
const SENDING = 3;
/** The car has stopped beside someone when it is this near them and this slow. */
const BESIDE = 6.5;
const STOPPED = 0.8;
/** The car's body, from its middle. */
const CAR_LONG = 2.25;
const CAR_WIDE = 0.9;
/** Nearer the car's body than this, now or in the next half second, and they go; back when it is further than that for a moment. */
const TOO_NEAR = 0.9;
const CLEAR = 2.2;
/** The town's unrest that sends them in, and that lets them out (the townspeople's own numbers: town/people.ts). */
const UNEASY = 1.1;
const QUIET = 0.45;
/** How far over a head the sign's foot is, and its size. Far off it is drawn larger, as the kite is. */
const SIGN_OVER = 0.3;
const SIGN_SIZE = 0.78;

type Stood = 'gone' | 'out' | 'leaving' | 'away' | 'coming';

interface Stander {
  figure: Figure;
  doing: Stood;
  /** Its place, and where it goes out of the car's way: through its door (`indoors`), or behind something. */
  x: number;
  z: number;
  backX: number;
  backZ: number;
  indoors: boolean;
  heading: number;
  /** How far it is from its place to the other (0 to 1), and its own clock. */
  gone: number;
  clock: number;
  safeFor: number;
  /** It hails: someone with something to send. And whether its sheet has a wave or a held-out hand to do it with. */
  hails: boolean;
  waves: boolean;
  /** It is thanking: its own fourth pose, for so many seconds more. */
  thanks: number;
  errand: Errand | null;
  place: Place | null;
  sign: THREE.Sprite | null;
}

/** The sign over a sender's head: a paper tag with what they have drawn on it. STAND-INS, drawn in code, until the owner draws the sheet (docs/garage.md). */
function signStandIn(sign: Sign): HTMLCanvasElement {
  const px = 128;
  const canvas = Object.assign(document.createElement('canvas'), { width: px, height: px });
  const g = canvas.getContext('2d')!;
  g.lineJoin = g.lineCap = 'round';
  // The tag: cream paper with an ink edge and a point at the bottom, toward whoever has it.
  g.fillStyle = '#f4ead2';
  g.strokeStyle = '#231a16';
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(8, 6, px - 16, px - 34, 20);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(px / 2 - 15, px - 30);
  g.lineTo(px / 2, px - 6);
  g.lineTo(px / 2 + 15, px - 30);
  g.fill();
  g.stroke();
  g.fillRect(px / 2 - 13, px - 36, 26, 9);
  g.lineWidth = 5;
  const [cx, cy] = [px / 2, 52];
  if (sign === 'bundle') {
    // A cloth bundle, knotted on top.
    g.fillStyle = '#2f4f8f';
    g.beginPath();
    g.ellipse(cx, cy + 9, 31, 24, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + side * 11, cy - 17, 11, 6, side * 0.7, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#f4ead2';
    for (const [x, y] of [[-14, 6], [4, 14], [14, 0], [-4, 22]]) g.fillRect(cx + x, cy + y, 6, 6);
  } else if (sign === 'letter') {
    // A folded letter with a red seal.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.rect(cx - 31, cy - 19, 62, 42);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cx - 31, cy - 19);
    g.lineTo(cx, cy + 5);
    g.lineTo(cx + 31, cy - 19);
    g.stroke();
    g.fillStyle = '#d8402c';
    g.beginPath();
    g.arc(cx, cy + 7, 8, 0, Math.PI * 2);
    g.fill();
  } else if (sign === 'basket') {
    // A basket with a cloth over it and a hoop handle.
    g.beginPath();
    g.arc(cx, cy + 2, 27, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#c99a4e';
    g.beginPath();
    g.moveTo(cx - 32, cy);
    g.lineTo(cx + 32, cy);
    g.lineTo(cx + 24, cy + 30);
    g.lineTo(cx - 24, cy + 30);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#d8402c';
    g.fillRect(cx - 30, cy - 4, 60, 10);
    g.strokeRect(cx - 30, cy - 4, 60, 10);
  } else {
    // A jar with a paper lid tied on.
    g.fillStyle = '#8a5a3a';
    g.beginPath();
    g.ellipse(cx, cy + 10, 25, 25, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(cx - 21, cy - 24, 42, 15, 4);
    g.fill();
    g.stroke();
  }
  return canvas;
}

export interface SendersAsks {
  /** How many times each errand has been done before (the save): those done least are met first. */
  done: Record<string, number>;
  /** The owner's drawings of the signs, where there are any. */
  signs?: Partial<Record<Sign, HTMLCanvasElement>>;
}

export class Senders implements Part {
  readonly name = 'errands';
  /** Goes in the scene: the signs over the senders' heads. */
  readonly group = new THREE.Group();
  /** The errand offered now: the car has stopped beside whoever sends it. */
  offer: Errand | null = null;
  /** The roof is taken: nobody offers anything until it is free. */
  busy = false;
  /** How many errands were delivered on this visit, and how many times an errand was offered. */
  delivered = 0;
  offered = 0;
  private standers: Stander[] = [];
  private waiting: Stander | null = null;
  private declined: Stander | null = null;
  private signs = new Map<Sign, THREE.SpriteMaterial>();
  private drawn: Partial<Record<Sign, HTMLCanvasElement>>;
  private done: Record<string, number>;
  private uneasy = false;
  private carried = '';

  constructor(
    private world: World,
    asks: SendersAsks
  ) {
    this.done = asks.done;
    this.drawn = asks.signs ?? {};
    const figures = world.people?.figures;
    if (!figures) return;
    // Its few figures, kept and used again for whoever stands next: three who send and one who waits.
    for (let i = 0; i < SENDING + 1; i++) {
      const sign = i < SENDING ? new THREE.Sprite() : null;
      if (sign) {
        sign.visible = false;
        this.group.add(sign);
      }
      this.standers.push({ figure: figures.add(0), doing: 'gone', x: 0, z: 0, backX: 0, backZ: 0, indoors: true, heading: 0, gone: 0, clock: i * 1.7, safeFor: 0, hails: false, waves: false, thanks: 0, errand: null, place: null, sign });
    }
    this.waiting = this.standers[SENDING];
  }

  private signOf(sign: Sign): THREE.SpriteMaterial {
    let paint = this.signs.get(sign);
    if (!paint) this.signs.set(sign, (paint = new THREE.SpriteMaterial({ map: pictureTexture(this.drawn[sign] ?? signStandIn(sign)), fog: false, depthWrite: false })));
    return paint;
  }

  /** Stand someone of this kind at this place, turned to the street. */
  private stand(stander: Stander, who: string, place: Place): void {
    const { figure } = stander;
    figure.who = this.world.people!.figures.kind(who);
    const member = this.world.people!.figures.sheet.members[figure.who];
    stander.place = place;
    stander.x = place.door.x;
    stander.z = place.door.z;
    stander.indoors = !!place.front;
    // Out of the car's way is back through the door; or, for those who wait in the square, round behind what they stand by.
    const back = place.front ? 1.05 : 3.6;
    stander.backX = place.door.x - place.out.x * back;
    stander.backZ = place.door.z - place.out.z * back;
    stander.heading = Math.atan2(-place.out.x, -place.out.z);
    stander.waves = member.work === 'wave' || member.work === 'talk';
    stander.doing = 'coming';
    stander.gone = 1;
    stander.safeFor = 0;
    stander.thanks = 0;
    figure.size = 1;
    figure.rock = 0;
  }
  private dismiss(stander: Stander): void {
    stander.doing = 'gone';
    stander.errand = null;
    stander.hails = false;
    stander.figure.shown = false;
    if (stander.sign) stander.sign.visible = false;
    if (this.declined === stander) this.declined = null;
  }

  /** Is this door one that somebody of this part's already stands at, or the load in hand goes to? */
  private taken(place: Place): boolean {
    for (const each of this.standers) if (each.doing !== 'gone' && each.place && Math.hypot(each.place.door.x - place.door.x, each.place.door.z - place.door.z) < 1.5) return true;
    return false;
  }

  /** Bring out whoever has something to send, until there are as many as there should be: those whose errands were done least, first. */
  refill(): void {
    if (!this.world.people) return;
    const plan = this.world.plan;
    const turn = Object.values(this.done).reduce((sum, n) => sum + n, 0) + this.delivered;
    const order = ERRANDS.map((errand, i) => ({ errand, i })).sort((a, b) => (this.done[a.errand.name] ?? 0) - (this.done[b.errand.name] ?? 0) || ((a.i - turn * 5 + 1200) % ERRANDS.length) - ((b.i - turn * 5 + 1200) % ERRANDS.length));
    for (const stander of this.standers) {
      if (stander === this.waiting || stander.doing !== 'gone') continue;
      for (const { errand } of order) {
        if (errand.name === this.carried || this.standers.some((each) => each.errand === errand)) continue;
        const from = findDoor(plan, errand.from.door);
        const to = findDoor(plan, errand.to.door);
        if (!from || !to || this.taken(from) || this.taken(to)) continue;
        this.stand(stander, errand.from.who, from);
        stander.errand = errand;
        stander.hails = true;
        stander.sign!.material = this.signOf(errand.sign);
        break;
      }
    }
  }

  /** The errand that is offered is taken: its sender goes in, and the job it makes is handed back. */
  take(): Job | null {
    const errand = this.offer;
    const sender = this.standers.find((each) => each.errand === errand);
    if (!errand || !sender) return null;
    this.offer = null;
    this.carried = errand.name;
    // Hot food is given the time its own road asks: the streets are a grid, so the way is the two sides of a corner.
    const from = sender.place!;
    const to = findDoor(this.world.plan, errand.to.door)!;
    const far = Math.abs(to.x - from.x) + Math.abs(to.z - from.z);
    const job = errandJob(errand, [Math.round(far / 14 + 6), Math.round(far / 11 + 8), Math.round(far / 8 + 11)]);
    this.dismiss(sender);
    return job;
  }
  /** It is left: whoever offered it does not ask again until the car has gone away and come back. */
  leave(): void {
    this.declined = this.standers.find((each) => each.errand === this.offer) ?? null;
    this.offer = null;
  }

  /** Somebody waits at this door for the load in hand (or nobody does: null). */
  expect(job: Job | null, place: Place | null): void {
    const waiting = this.waiting;
    if (!waiting) return;
    this.busy = !!job;
    if (!job?.name.startsWith('errand:')) this.carried = '';
    this.dismiss(waiting);
    if (!job || !place || job.kind === 'trouble') return;
    // (Whoever stood at that door with something of their own to send gives the place up.)
    for (const each of this.standers) if (each !== waiting && each.doing !== 'gone' && each.place && Math.hypot(each.place.door.x - place.door.x, each.place.door.z - place.door.z) < 1.5) this.dismiss(each);
    this.stand(waiting, job.who, place);
  }
  /** The load is handed over: whoever waited takes it with their own pose, and goes in after a while. */
  received(job: Job): void {
    this.busy = false;
    if (this.waiting && this.waiting.doing !== 'gone') this.waiting.thanks = 6;
    if (job.name.startsWith('errand:')) {
      const name = job.name.slice(7);
      this.done[name] = (this.done[name] ?? 0) + 1;
      this.delivered++;
      this.carried = '';
    }
    this.refill();
  }

  /** The sender nearest a place, if any is out: for a pointer to them. */
  nearest(x: number, z: number): { x: number; z: number; far: number } | null {
    let best: Stander | null = null;
    for (const each of this.standers) if (each.hails && each.doing !== 'gone' && (!best || Math.hypot(each.x - x, each.z - z) < Math.hypot(best.x - x, best.z - z))) best = each;
    if (!best) return null;
    this.near.x = best.x;
    this.near.z = best.z;
    this.near.far = Math.hypot(best.x - x, best.z - z);
    return this.near;
  }
  private near = { x: 0, z: 0, far: 0 };

  /** How near the car's body is to a place, now or in the next half second, whichever is nearer: metres. */
  private threat(x: number, z: number): number {
    const d = this.world.drive;
    const sin = Math.sin(d.heading);
    const cos = Math.cos(d.heading);
    const way = d.heading + d.slip;
    let best = Infinity;
    for (let k = 0; k < 3; k++) {
      const ahead = d.speed * k * 0.25;
      const dx = x - (d.x - Math.sin(way) * ahead);
      const dz = z - (d.z - Math.cos(way) * ahead);
      best = Math.min(best, Math.hypot(Math.max(0, Math.abs(dx * sin + dz * cos) - CAR_LONG), Math.max(0, Math.abs(dx * cos - dz * sin) - CAR_WIDE)));
    }
    return best;
  }

  step(dt: number): void {
    const { world } = this;
    const drive = world.drive;
    const unrest = world.people?.unrest ?? 0;
    this.uneasy = this.uneasy ? unrest > QUIET : unrest > UNEASY;
    // An offer is withdrawn when the car drives on, when a load is taken, and when the car is no longer beside
    // whoever made it (the watch carries a caught car away without its speed ever rising).
    const offers = this.offer && this.standers.find((each) => each.errand === this.offer);
    if (this.offer && (Math.abs(drive.speed) > STOPPED * 2 || this.busy || !offers || Math.hypot(offers.x - drive.x, offers.z - drive.z) > BESIDE * 2.2)) this.offer = null;
    if (this.declined && Math.hypot(this.declined.x - drive.x, this.declined.z - drive.z) > BESIDE * 2.2) this.declined = null;
    for (const s of this.standers) {
      if (s.doing === 'gone') continue;
      const { figure } = s;
      s.clock += dt;
      const near = this.threat(s.x, s.z);
      const standing = Math.abs(drive.speed) < 0.5;
      // Out of the way, at once: nobody waits to be sure.
      if ((near < TOO_NEAR || this.uneasy) && (s.doing === 'out' || s.doing === 'coming')) s.doing = 'leaving';
      if (s.doing === 'leaving') {
        s.gone = Math.min(1, s.gone + dt / 0.3);
        if (s.gone >= 1) (s.doing = 'away'), (s.safeFor = 0);
      } else if (s.doing === 'away') {
        s.safeFor = !this.uneasy && (near > CLEAR || (standing && near > TOO_NEAR)) ? s.safeFor + dt : 0;
        if (s.safeFor > 0.9) s.doing = 'coming';
      } else if (s.doing === 'coming') {
        s.gone = Math.max(0, s.gone - dt / 0.5);
        if (s.gone <= 0) s.doing = 'out';
      }
      // Whatever else, nobody is ever left standing where the car is.
      const k = s.gone * s.gone * (3 - 2 * s.gone);
      figure.x = s.x + (s.backX - s.x) * k;
      figure.z = s.z + (s.backZ - s.z) * k;
      figure.y = world.ground(figure.x, figure.z);
      figure.heading = s.heading;
      figure.shown = !(s.indoors && s.gone > 0.85) && this.threat(figure.x, figure.z) > 0.05;
      figure.lift = 0;
      figure.pose = 'stand';
      if (s.doing === 'leaving') (figure.pose = 'leap'), (figure.lift = 0.3 * Math.sin(Math.PI * s.gone));
      else if (s.doing === 'away') figure.pose = s.safeFor > 0 ? 'stand' : 'fist';
      else if (s.thanks > 0) {
        figure.pose = 'work';
        if ((s.thanks -= dt) <= 0 && s === this.waiting) this.dismiss(s);
      } else if (s.hails && s.doing === 'out') {
        // Hailing: two little jumps and a breath, over and over; the wave or the held-out hand if the sheet has one.
        const beat = s.clock % 2.4;
        const up = beat < 1.1 ? Math.abs(Math.sin((beat / 0.55) * Math.PI)) : 0;
        figure.lift = up * (s.waves ? 0.1 : 0.2);
        figure.pose = s.waves && beat < 1.6 ? 'work' : 'stand';
        if (!this.busy && !this.offer && this.declined !== s && Math.abs(drive.speed) < STOPPED && Math.hypot(s.x - drive.x, s.z - drive.z) < BESIDE) {
          this.offer = s.errand;
          this.offered++;
        }
      }
    }
  }

  see(_dt: number, eye: THREE.PerspectiveCamera): void {
    const e = eye.matrixWorld.elements;
    const sheet = this.world.people?.figures.sheet;
    for (const s of this.standers) {
      if (!s.sign) continue;
      const shown = s.hails && s.doing !== 'gone' && s.figure.shown && !this.busy;
      s.sign.visible = shown;
      if (!shown) continue;
      const tall = (sheet?.members[s.figure.who].tall ?? 1.6) * s.figure.size + SIGN_OVER;
      const far = Math.hypot(e[12] - s.figure.x, e[14] - s.figure.z);
      const size = SIGN_SIZE * Math.min(3, Math.max(1, far / 26));
      s.sign.position.set(s.figure.x, s.figure.y + s.figure.lift + tall + size * 0.5 + 0.08 * Math.sin(s.clock * 3), s.figure.z);
      s.sign.scale.set(size, size, 1);
    }
  }

  state() {
    return {
      sending: this.standers.filter((s) => s.hails && s.doing !== 'gone').map((s) => ({ errand: s.errand!.name, who: s.errand!.from.called, x: +s.x.toFixed(1), z: +s.z.toFixed(1), stop: { x: +s.place!.x.toFixed(1), z: +s.place!.z.toFixed(1) }, doing: s.doing, shown: s.figure.shown, pose: s.figure.pose })),
      waiting: this.waiting && this.waiting.doing !== 'gone' ? { x: +this.waiting.x.toFixed(1), z: +this.waiting.z.toFixed(1), doing: this.waiting.doing, shown: this.waiting.figure.shown, pose: this.waiting.figure.pose } : null,
      offer: this.offer?.name ?? null,
      busy: this.busy,
      delivered: this.delivered,
      offered: this.offered,
    };
  }
}
