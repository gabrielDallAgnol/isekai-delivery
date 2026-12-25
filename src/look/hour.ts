import * as THREE from 'three';
import { airUniforms } from './air';
import { DAY_SUN, EVENING_SUN, type OpenDaylight } from './daylight';
import { EVENING_GOLD, STORYBOOK_DAY, type Grade, type Look } from './grade';
import { skyUniforms } from './sky';
import { SEASONS, seasonColour, seasonNow, type Season } from './season';
import { setBands } from './toon';

/**
 * The hour: the day as it has always been drawn (0) and a golden evening (1), and everything between, so the one can
 * turn into the other while you watch. Every number that differs is in the table below; the materials read them
 * from air.ts and never ask what time it is.
 *
 * Beyond the evening is the night (`night`, 0 none .. 1 all of it): the sun goes down behind the hills, and a low
 * moon comes up over them. It is a deep blue and never black, as a night is painted: the dark is where the lamps go.
 */
interface Hour {
  low: number;
  high: number;
  cloud: number;
  overcast: number;
  sun: number;
  sunPower: number;
  above: number;
  below: number;
  fill: number;
}
/** Each season's day and evening. Summer's are the ones the town was first drawn with. */
const LIGHT: Record<Season, { day: Hour; evening: Hour; gold: number }> = {
  // Soft and milky, with rose in the far air.
  spring: {
    day: { low: 0xb0a8ba, high: 0x6d9ccd, cloud: 0xf6eded, overcast: 0.2, sun: 0xfff2e0, sunPower: 2.4, above: 0xd0d6ea, below: 0x574a42, fill: 1.75 },
    evening: { low: 0xe6a2aa, high: 0x7086c6, cloud: 0xcfa0b8, overcast: 0.16, sun: 0xffbe80, sunPower: 3.2, above: 0xb8b2ea, below: 0x8f6256, fill: 1.95 },
    gold: 0xffc48c,
  },
  summer: {
    day: { low: 0x8a93a6, high: 0x5f7fb0, cloud: 0xe9e6e0, overcast: 0.25, sun: 0xfff0dc, sunPower: 2.3, above: 0xc4d0e6, below: 0x4a433c, fill: 1.7 },
    evening: { low: 0xdb9c94, high: 0x5b78bb, cloud: 0xb893ad, overcast: 0.14, sun: 0xffb866, sunPower: 3.3, above: 0xa9b0e6, below: 0x8a5c4c, fill: 1.9 },
    gold: 0xffbe7c,
  },
  // High and clear, and a yellower sun.
  autumn: {
    day: { low: 0xa39e9c, high: 0x4b79ba, cloud: 0xf0e6d8, overcast: 0.12, sun: 0xffe2b8, sunPower: 2.5, above: 0xbccbe6, below: 0x5a4632, fill: 1.6 },
    evening: { low: 0xd88c72, high: 0x526eb4, cloud: 0xb88890, overcast: 0.2, sun: 0xffaa54, sunPower: 3.4, above: 0xa4a6dc, below: 0x8f5436, fill: 1.85 },
    gold: 0xffb468,
  },
  // Pale and close, the light coming up off the snow as much as down.
  winter: {
    day: { low: 0xa9b4c6, high: 0x849fc4, cloud: 0xe6eaf0, overcast: 0.55, sun: 0xfff4ea, sunPower: 1.9, above: 0xccd6e8, below: 0x868a94, fill: 1.6 },
    evening: { low: 0xc8a0b6, high: 0x5c76b8, cloud: 0xa79cbc, overcast: 0.3, sun: 0xffc08c, sunPower: 2.9, above: 0xb6b8dc, below: 0x9a8494, fill: 1.7 },
    gold: 0xffc9a4,
  },
};
/**
 * The night, the same in every season. `sun` is the moon's light; `sunPower` is low, since what a night is seen by is
 * the sky's own blue from above (`fill`) and the lamps.
 */
const NIGHT: Hour = { low: 0x263a68, high: 0x0b1436, cloud: 0x2a3b6a, overcast: 0.22, sun: 0xa8c0ff, sunPower: 1.0, above: 0x6f8cdc, below: 0x252c52, fill: 0.9 };
/** The night's grade: blue in the dark, the lamps left warm, more colour than the day has, and a glow round every light. */
export const NIGHT_BLUE: Look = { dark: [0.008, 0.016, 0.055], light: [1.05, 1.0, 0.93], colour: 1.24, contrast: 0.3, corners: 0.3, glow: 1.3, night: 0.72 };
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
const parts = (of: (light: (typeof LIGHT)[Season]) => number) => Object.fromEntries(SEASONS.map((name) => [name, of(LIGHT[name])])) as Record<Season, number>;

export class Hours {
  private at = -1;
  private dark = 0;
  private darkAt = -1;
  private season = new THREE.Vector4();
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

  /** 0 the day .. 1 the evening, in the season there is now. Costs nothing when nothing has changed. */
  set(t: number): void {
    if (t === this.at && this.dark === this.darkAt && this.season.equals(seasonNow)) return;
    this.at = t;
    this.darkAt = this.dark;
    this.season.copy(seasonNow);
    const n = this.dark;
    const late = new THREE.Color();
    const mix = (key: 'low' | 'high' | 'cloud' | 'sun' | 'above' | 'below', into: THREE.Color) => seasonColour(into, parts((l) => l.day[key])).lerp(seasonColour(late, parts((l) => l.evening[key])), t).lerp(late.set(NIGHT[key]), key === 'sun' ? Math.round(n) : n);
    const between = (key: 'overcast' | 'sunPower' | 'fill') => {
      const now = SEASONS.reduce((sum, name, i) => sum + seasonNow.getComponent(i) * (LIGHT[name].day[key] + (LIGHT[name].evening[key] - LIGHT[name].day[key]) * t), 0);
      return now + (NIGHT[key] - now) * n;
    };
    mix('low', airUniforms.uSkyLow.value);
    seasonColour(airUniforms.uAirSun.value, parts((l) => l.gold));
    this.fog?.color.copy(airUniforms.uSkyLow.value);
    mix('high', skyUniforms.uSkyHigh.value);
    mix('cloud', skyUniforms.uCloud.value);
    skyUniforms.uOvercast.value = between('overcast');
    airUniforms.uGolden.value = t;
    airUniforms.uMist.value = 0.55 * t * (1 - 0.3 * n);
    // (The lamps are lit late, one of the last things to change.)
    airUniforms.uLamp.value = Math.max(THREE.MathUtils.smoothstep(t, 0.55, 1), n);
    airUniforms.uNight.value = n;
    skyUniforms.uSunUp.value = 1 - THREE.MathUtils.smoothstep(n, 0, 0.5);
    skyUniforms.uCloudLit.value.set(0xffd0a0).lerp(late.set(0xa9c4f4), n);

    // The sun goes round by the left as it goes down. At nightfall it sinks behind the hills, and only when its light
    // is all gone does the light come from the moon's side: so no shadow is ever seen to swing across the street.
    const way = DAY_SUN.clone().lerp(EVENING_SUN, t).normalize();
    if (n > 0) {
      if (n < 0.5) way.lerp(SUNK, n * 2).normalize();
      else way.copy(MOON_LIGHT);
    }
    const lit = n > 0 ? Math.abs(n * 2 - 1) : 1;
    airUniforms.uSunWay.value.copy(way);
    airUniforms.uMoonWay.value.copy(MOON);
    // (The light along an edge is the sun's gold until the sun is gone, and then the moon's silver.)
    airUniforms.uSunEdge.value.set(n < 0.5 ? 0xffb060 : 0x7fa0f0).multiplyScalar(n > 0 ? lit : 1);
    if (n > 0) airUniforms.uAirSun.value.lerp(late.set(0x3f5c9c), n);
    this.daylight.turn(way);
    mix('sun', this.daylight.sun.color);
    this.daylight.sun.intensity = (n < 0.5 ? between('sunPower') : NIGHT.sunPower) * lit;
    mix('above', this.daylight.sky.color);
    mix('below', this.daylight.sky.groundColor);
    this.daylight.sky.intensity = between('fill');
    setBands(t, n);
    if (n > 0) this.grade.set(lookBetween(STORYBOOK_DAY, EVENING_GOLD, t), NIGHT_BLUE, n);
    else this.grade.set(STORYBOOK_DAY, EVENING_GOLD, t);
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
    night: mix(from.night ?? 0, to.night ?? 0),
  };
}
