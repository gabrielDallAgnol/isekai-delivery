import * as THREE from 'three';
import { airUniforms } from './air';
import { DAY_SUN, EVENING_SUN, type OpenDaylight } from './daylight';
import { lamplight, lampsOut } from './lamplight';
import { EVENING_GOLD, type Grade, type Look } from './grade';
import { skyUniforms } from './sky';
import { SEASONS, seasonColour, seasonNow, type Season } from './season';
import { EVEN, setBands, type Bands } from './toon';

/**
 * The hour: the day (0) and a golden evening (1), and everything between, so the one can turn into the other while you
 * watch. EVERY NUMBER THAT DIFFERS IS IN THE TWO TABLES BELOW, the first for what changes with the season too; the
 * materials read them from air.ts and never ask what time it is.
 *
 * Beyond the evening is the night (`night`, 0 none .. 1 all of it): the sun goes down behind the hills, and a low
 * moon comes up over them. It is a deep blue and never black, as a night is painted: the dark is where the lamps go.
 *
 * And from the night the day comes back by way of a morning (`Hours.wheel`), which is an evening the other way round: the
 * same two steps with another table in the evening's place, and a sun that stands in the east.
 */
interface Hour {
  /** The sky at the horizon, which is the colour of the far air too, and overhead. */
  low: number;
  high: number;
  /** A cloud's bright side, and the side that has no sun. */
  cloud: number;
  shade: number;
  /** 0 a few clouds .. 1 covered. */
  overcast: number;
  /** The air on the sun's side. */
  gold: number;
  /** The sun's light, warm; and how much of it. */
  sun: number;
  sunPower: number;
  /** What comes from the whole sky above and from the ground below, wherever the sun does not reach: the colour of the shade. */
  above: number;
  below: number;
  fill: number;
}
/** Each season's day and evening. */
const LIGHT: Record<Season, { day: Hour; evening: Hour }> = {
  // Soft and milky, with rose in the far air.
  spring: {
    day: { low: 0xd3d2e2, high: 0x5f9ade, cloud: 0xfffaf6, shade: 0xcfcce0, overcast: 0.24, gold: 0xfff0e4, sun: 0xffead0, sunPower: 4.3, above: 0x9cacee, below: 0x8e6e60, fill: 2.05 },
    evening: { low: 0xe6a2aa, high: 0x7086c6, cloud: 0xe2b0bc, shade: 0x9a84b4, overcast: 0.16, gold: 0xffc48c, sun: 0xffbe80, sunPower: 3.2, above: 0xb8b2ea, below: 0x8f6256, fill: 1.95 },
  },
  summer: {
    day: { low: 0xc2d8ee, high: 0x3a7ad2, cloud: 0xfffdf8, shade: 0xbfcae4, overcast: 0.2, gold: 0xf6f3ea, sun: 0xffe8c4, sunPower: 4.3, above: 0x9dafea, below: 0x876a56, fill: 2.05 },
    evening: { low: 0xdb9c94, high: 0x5b78bb, cloud: 0xd49ca4, shade: 0x8c78aa, overcast: 0.14, gold: 0xffbe7c, sun: 0xffb866, sunPower: 3.3, above: 0xa9b0e6, below: 0x8a5c4c, fill: 1.9 },
  },
  // High and clear, and a yellower sun.
  autumn: {
    day: { low: 0xccd2d8, high: 0x3873c8, cloud: 0xfff6e6, shade: 0xc2c6da, overcast: 0.12, gold: 0xfff0d2, sun: 0xffdeac, sunPower: 4.6, above: 0x93a6ec, below: 0x8e6844, fill: 1.95 },
    evening: { low: 0xd88c72, high: 0x526eb4, cloud: 0xd49684, shade: 0x86709c, overcast: 0.2, gold: 0xffb468, sun: 0xffaa54, sunPower: 3.4, above: 0xa4a6dc, below: 0x8f5436, fill: 1.85 },
  },
  // Pale and close, the light coming up off the snow as much as down.
  winter: {
    day: { low: 0xc6d4e6, high: 0x7ba0d4, cloud: 0xf8faff, shade: 0xb0bcd6, overcast: 0.5, gold: 0xfdf4ec, sun: 0xffeed6, sunPower: 3.3, above: 0xb4c2ea, below: 0x9092a0, fill: 1.9 },
    evening: { low: 0xc8a0b6, high: 0x5c76b8, cloud: 0xc4aac4, shade: 0x8480b0, overcast: 0.3, gold: 0xffc9a4, sun: 0xffc08c, sunPower: 2.9, above: 0xb6b8dc, below: 0x9a8494, fill: 1.7 },
  },
};
/**
 * The night, the same in every season. `sun` is the moon's light; `sunPower` is low, since what a night is seen by is
 * the sky's own blue from above (`fill`) and the lamps.
 */
const NIGHT: Hour = { low: 0x263a68, high: 0x0b1436, cloud: 0x2a3b6a, shade: 0x1c2950, overcast: 0.22, gold: 0x3f5c9c, sun: 0xa8c0ff, sunPower: 1.0, above: 0x6f8cdc, below: 0x252c52, fill: 0.9 };

/** The morning, the same in every season too: pale and rosy, and the light still thin. */
const MORNING: Hour = { low: 0xf6d6c4, high: 0x6ea2de, cloud: 0xffeee4, shade: 0xb4b0d2, overcast: 0.16, gold: 0xffe6c0, sun: 0xffdcae, sunPower: 3.3, above: 0xa6b8ec, below: 0x86706c, fill: 2.0 };

/** What is the same in every season. */
interface Time {
  /** The four tones of the cel light (toon.ts). */
  bands: Bands;
  /** How soft a shadow's edge is: 1 is a hand's width under the day's sun. (A low sun draws it out along the ground.) */
  soft: number;
  /** The air by distance: from how many metres on, how many until it is well there, how much it can take at the most, and how high up (metres) it is thin. */
  air: { from: number; over: number; most: number; high: number };
  /** Mist on the low ground. */
  mist: number;
  /** How much of the sun's colour the air has on the sun's side, and how much light runs along an edge turned to the sun, and its colour. */
  warm: number;
  rim: number;
  edge: number;
  /** What the darkest places have besides (lamplight.ts). */
  dusky: number;
  /** How the finished picture is developed (grade.ts). */
  look: Look;
}
const TIME: Record<'day' | 'evening' | 'night' | 'morning', Time> = {
  day: {
    bands: { light: [0.09, 0.15, 0.56, 0.8], full: 0.7 },
    soft: 1,
    air: { from: 40, over: 320, most: 0.68, high: 150 },
    mist: 0,
    warm: 0.45,
    rim: 0.3,
    edge: 0xffd9a4,
    dusky: 0x6a8096,
    // (No glow: laid side by side by day, nobody could have told which of the two had it, and it is ten more things to draw.)
    look: { dark: [0.012, 0.012, 0.04], light: [1.03, 1.01, 0.96], colour: 1.16, contrast: 0.16, corners: 0.2, glow: 0 },
  },
  evening: {
    bands: { light: [0.17, 0.33, 0.885, 1], full: 0.75 },
    soft: 0.55,
    air: { from: 60, over: 600, most: 0.22, high: 90 },
    mist: 0.55,
    warm: 1,
    rim: 1,
    edge: 0xffb060,
    dusky: 0x363450,
    look: EVENING_GOLD,
  },
  morning: {
    bands: { light: [0.13, 0.26, 0.8, 1], full: 0.75 },
    soft: 0.7,
    air: { from: 50, over: 420, most: 0.42, high: 80 },
    // (It lies on the river and the fields until the sun is up.)
    mist: 0.92,
    warm: 0.85,
    rim: 0.8,
    edge: 0xffdca8,
    dusky: 0x384064,
    look: { dark: [0.018, 0.014, 0.044], light: [1.05, 1.02, 0.95], colour: 1.12, contrast: 0.26, corners: 0.18, glow: 0.55, shafts: 0.8 },
  },
  night: {
    bands: { light: [0.275, 0.44, 0.84, 1], full: 0.75 },
    soft: 1,
    air: { from: 60, over: 600, most: 0.3, high: 110 },
    mist: 0.385,
    warm: 1,
    rim: 1,
    edge: 0x7fa0f0,
    dusky: 0x463e68,
    // (Blue in the dark, the lamps left warm, more colour than the day has, and a glow round every light.)
    look: { dark: [0.008, 0.016, 0.055], light: [1.05, 1.0, 0.93], colour: 1.24, contrast: 0.3, corners: 0.3, glow: 1.3, shafts: 1, night: 0.72 },
  },
};
/**
 * Where the moon is seen: ahead of whoever comes down the main street and a little to the left, 13 degrees up, half
 * behind the shoulder of the great hill that closes the street. (Any higher and the car's camera, which looks down at
 * the road, would not have it in the picture; a phone held upright sees only 13 degrees to each side.)
 */
export const MOON = new THREE.Vector3(-0.1609, 0.2215, -0.9618).normalize();
/** Where its light comes from: the same way, but from higher up, so that roofs and the road are lit and shadows are short. */
const MOON_LIGHT = new THREE.Vector3(-0.1301, 0.6157, -0.7772).normalize();
/** Where the evening sun has gone when the night begins: under the hills it stood over. */
const SUNK = new THREE.Vector3(EVENING_SUN.x, -0.09, EVENING_SUN.z).normalize();
/** Where the morning's sun stands: low over the sea, in the east; and where it was before it rose. */
const MORNING_SUN = new THREE.Vector3(0.82, 0.31, -0.5).normalize();
const TO_RISE = new THREE.Vector3(MORNING_SUN.x, -0.09, MORNING_SUN.z).normalize();
const parts = (of: (light: (typeof LIGHT)[Season]) => number) => Object.fromEntries(SEASONS.map((name) => [name, of(LIGHT[name])])) as Record<Season, number>;

/** Whether the shared numbers are a room's at the moment. */
let inside = false;
/**
 * The light in a room, which knows no hour: the cel paint's tones as the garage was painted for, and no sun along the
 * edges. The car stands in the garage in the same paint she wears on the road, while the valley is made behind it, so
 * whoever draws the room says this before each picture; and the next hour that is set takes everything out of doors again.
 */
export function indoors(): void {
  if (inside) return;
  inside = true;
  setBands(EVEN);
  airUniforms.uSunRim.value = 0;
  lamplight.uDusky.value.setRGB(0, 0, 0);
  lampsOut();
}

export class Hours {
  private at = -1;
  private dark = 0;
  private darkAt = -1;
  private season = new THREE.Vector4();
  /** Whether the low sun is the morning's: only ever changed by day or in the middle of the night, when it makes no difference. */
  private rising = false;
  constructor(
    private daylight: OpenDaylight,
    private grade: Grade,
    /** The scene's own fog, for any material that does not read the air: it gets the horizon's colour at least. */
    private fog?: THREE.Fog
  ) {}

  /** How far the evening has gone on into the night, 0 to 1, whatever the hour: set it, and the hour is worked out again. */
  get night(): number {
    return this.dark;
  }
  set night(n: number) {
    this.dark = Math.min(1, Math.max(0, n));
    if (this.at >= 0) this.set(this.at);
  }

  /**
   * The whole round of a day as one number: 0 the day, 1 the evening, 2 the night, 3 the morning, 4 the day again. The
   * numbers between are what is between.
   */
  wheel(at: number): void {
    const on = ((at % 4) + 4) % 4;
    const rising = on > 2;
    if (rising !== this.rising) (this.rising = rising), (this.at = -1);
    this.dark = Math.max(0, 1 - Math.abs(on - 2));
    this.set(on <= 1 ? on : on < 3 ? 1 : 4 - on);
  }

  /** 0 the day .. 1 the evening, in the season there is now. Costs nothing when nothing has changed. */
  set(t: number): void {
    if (!inside && t === this.at && this.dark === this.darkAt && this.season.equals(seasonNow)) return;
    inside = false;
    this.at = t;
    this.darkAt = this.dark;
    this.season.copy(seasonNow);
    const n = this.dark;
    const { rising } = this;
    const late1 = rising ? TIME.morning : TIME.evening;
    /** The low sun's hour in a season. */
    const lows = (light: (typeof LIGHT)[Season]) => (rising ? MORNING : light.evening);
    const late = new THREE.Color();
    const mix = (key: 'low' | 'high' | 'cloud' | 'shade' | 'gold' | 'sun' | 'above' | 'below', into: THREE.Color) => seasonColour(into, parts((l) => l.day[key])).lerp(seasonColour(late, parts((l) => lows(l)[key])), t).lerp(late.set(NIGHT[key]), key === 'sun' ? Math.round(n) : n);
    const between = (key: 'overcast' | 'sunPower' | 'fill') => {
      const now = SEASONS.reduce((sum, name, i) => sum + seasonNow.getComponent(i) * (LIGHT[name].day[key] + (lows(LIGHT[name])[key] - LIGHT[name].day[key]) * t), 0);
      return now + (NIGHT[key] - now) * n;
    };
    mix('low', airUniforms.uSkyLow.value);
    mix('gold', airUniforms.uAirSun.value);
    /** A number that every season has the same, at this hour. */
    const now = (of: (time: Time) => number) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(of(TIME.day), of(late1), t), of(TIME.night), n);
    this.fog?.color.copy(airUniforms.uSkyLow.value);
    mix('high', skyUniforms.uSkyHigh.value);
    mix('cloud', skyUniforms.uCloud.value);
    mix('shade', skyUniforms.uCloudShade.value);
    skyUniforms.uOvercast.value = between('overcast');
    // (A morning is not gold as an evening is: its sky and its ground take only some of that.)
    airUniforms.uGolden.value = rising ? t * (0.22 + 0.78 * n) : t;
    airUniforms.uMist.value = now((time) => time.mist);
    airUniforms.uAirWarm.value = now((time) => time.warm);
    airUniforms.uSunRim.value = now((time) => time.rim);
    airUniforms.uAir.value.set(now((time) => time.air.from), 1 / now((time) => time.air.over), now((time) => time.air.most), 1 / now((time) => time.air.high));
    // (The lamps are lit late, one of the last things to change.)
    // (And before the sun is up they are put out.)
    airUniforms.uLamp.value = rising ? THREE.MathUtils.smoothstep(n, 0.1, 0.9) : Math.max(THREE.MathUtils.smoothstep(t, 0.55, 1), n);
    lamplight.uDusky.value.set(TIME.day.dusky).lerp(late.set(late1.dusky), t).lerp(late.set(TIME.night.dusky), n);
    airUniforms.uNight.value = n;
    skyUniforms.uSunUp.value = 1 - THREE.MathUtils.smoothstep(n, 0, 0.5);
    skyUniforms.uCloudLit.value.set(0xffd0a0).lerp(late.set(0xa9c4f4), n);

    // The sun goes round by the left as it goes down. At nightfall it sinks behind the hills, and only when its light
    // is all gone does the light come from the moon's side: so no shadow is ever seen to swing across the street.
    const way = DAY_SUN.clone().lerp(rising ? MORNING_SUN : EVENING_SUN, t).normalize();
    if (n > 0) {
      if (n < 0.5) way.lerp(rising ? TO_RISE : SUNK, n * 2).normalize();
      else way.copy(MOON_LIGHT);
    }
    const lit = n > 0 ? Math.abs(n * 2 - 1) : 1;
    airUniforms.uSunWay.value.copy(way);
    airUniforms.uMoonWay.value.copy(MOON);
    // (The light along an edge is the sun's gold until the sun is gone, and then the moon's silver.)
    airUniforms.uSunEdge.value.set(TIME.day.edge).lerp(late.set(late1.edge), t);
    if (n >= 0.5) airUniforms.uSunEdge.value.set(TIME.night.edge);
    airUniforms.uSunEdge.value.multiplyScalar(n > 0 ? lit : 1);
    this.daylight.turn(way);
    mix('sun', this.daylight.sun.color);
    this.daylight.sun.intensity = (n < 0.5 ? between('sunPower') : NIGHT.sunPower) * lit;
    mix('above', this.daylight.sky.color);
    mix('below', this.daylight.sky.groundColor);
    this.daylight.sky.intensity = between('fill');
    this.daylight.sun.shadow.radius = now((time) => time.soft);
    setBands({ light: [0, 1, 2, 3].map((k) => now((time) => time.bands.light[k])) as Bands['light'], full: now((time) => time.bands.full) });
    if (n > 0) this.grade.set(lookBetween(TIME.day.look, late1.look, t), TIME.night.look, n);
    else this.grade.set(TIME.day.look, late1.look, t);
  }
}

/** A look between two others, as one of its own: for going on from there to a third. */
function lookBetween(from: Look, to: Look, t: number): Look {
  const mix = (a: number, b: number) => a + (b - a) * t;
  return {
    dark: [mix(from.dark[0], to.dark[0]), mix(from.dark[1], to.dark[1]), mix(from.dark[2], to.dark[2])],
    light: [mix(from.light[0], to.light[0]), mix(from.light[1], to.light[1]), mix(from.light[2], to.light[2])],
    colour: mix(from.colour, to.colour),
    contrast: mix(from.contrast, to.contrast),
    corners: mix(from.corners, to.corners),
    glow: mix(from.glow, to.glow),
    shafts: mix(from.shafts ?? 0, to.shafts ?? 0),
    night: mix(from.night ?? 0, to.night ?? 0),
  };
}
