import * as THREE from 'three';
import { airUniforms } from './air';
import { DAY_SUN, EVENING_SUN, type OpenDaylight } from './daylight';
import { EVENING_GOLD, STORYBOOK_DAY, type Grade } from './grade';
import { skyUniforms } from './sky';
import { SEASONS, seasonColour, seasonNow, type Season } from './season';
import { setBands } from './toon';

/**
 * The hour: the day as it has always been drawn (0) and a golden evening (1), and everything between, so the one can
 * turn into the other while you watch. Every number that differs is in the table below; the materials read them
 * from air.ts and never ask what time it is.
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
const parts = (of: (light: (typeof LIGHT)[Season]) => number) => Object.fromEntries(SEASONS.map((name) => [name, of(LIGHT[name])])) as Record<Season, number>;

export class Hours {
  private at = -1;
  private season = new THREE.Vector4();
  constructor(
    private daylight: OpenDaylight,
    private grade: Grade,
    /** The scene's own fog, for any material that does not read the air: it gets the horizon's colour at least. */
    private fog?: THREE.Fog
  ) {}

  /** 0 the day .. 1 the evening, in the season there is now. Costs nothing when nothing has changed. */
  set(t: number): void {
    if (t === this.at && this.season.equals(seasonNow)) return;
    this.at = t;
    this.season.copy(seasonNow);
    const late = new THREE.Color();
    const mix = (key: 'low' | 'high' | 'cloud' | 'sun' | 'above' | 'below', into: THREE.Color) => seasonColour(into, parts((l) => l.day[key])).lerp(seasonColour(late, parts((l) => l.evening[key])), t);
    const between = (key: 'overcast' | 'sunPower' | 'fill') => SEASONS.reduce((sum, name, i) => sum + seasonNow.getComponent(i) * (LIGHT[name].day[key] + (LIGHT[name].evening[key] - LIGHT[name].day[key]) * t), 0);
    mix('low', airUniforms.uSkyLow.value);
    seasonColour(airUniforms.uAirSun.value, parts((l) => l.gold));
    this.fog?.color.copy(airUniforms.uSkyLow.value);
    mix('high', skyUniforms.uSkyHigh.value);
    mix('cloud', skyUniforms.uCloud.value);
    skyUniforms.uOvercast.value = between('overcast');
    airUniforms.uGolden.value = t;
    airUniforms.uMist.value = 0.55 * t;
    // (The lamps are lit late, one of the last things to change.)
    airUniforms.uLamp.value = THREE.MathUtils.smoothstep(t, 0.55, 1);

    // The sun goes round by the left as it goes down.
    const way = DAY_SUN.clone().lerp(EVENING_SUN, t).normalize();
    airUniforms.uSunWay.value.copy(way);
    this.daylight.turn(way);
    mix('sun', this.daylight.sun.color);
    this.daylight.sun.intensity = between('sunPower');
    mix('above', this.daylight.sky.color);
    mix('below', this.daylight.sky.groundColor);
    this.daylight.sky.intensity = between('fill');
    setBands(t);
    this.grade.set(STORYBOOK_DAY, EVENING_GOLD, t);
  }
}
