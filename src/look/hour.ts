import * as THREE from 'three';
import { airUniforms } from './air';
import { DAY_SUN, EVENING_SUN, type OpenDaylight } from './daylight';
import { EVENING_GOLD, STORYBOOK_DAY, type Grade } from './grade';
import { skyUniforms } from './sky';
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
const DAY: Hour = { low: 0x8a93a6, high: 0x5f7fb0, cloud: 0xe9e6e0, overcast: 0.25, sun: 0xfff0dc, sunPower: 2.3, above: 0xc4d0e6, below: 0x4a433c, fill: 1.7 };
const EVENING: Hour = { low: 0xdb9c94, high: 0x5b78bb, cloud: 0xb893ad, overcast: 0.14, sun: 0xffb866, sunPower: 3.3, above: 0xa9b0e6, below: 0x8a5c4c, fill: 1.9 };

export class Hours {
  private at = -1;
  constructor(
    private daylight: OpenDaylight,
    private grade: Grade,
    /** The scene's own fog, for any material that does not read the air: it gets the horizon's colour at least. */
    private fog?: THREE.Fog
  ) {}

  /** 0 the day .. 1 the evening. Costs nothing when nothing has changed. */
  set(t: number): void {
    if (t === this.at) return;
    this.at = t;
    const mix = (key: 'low' | 'high' | 'cloud' | 'sun' | 'above' | 'below', into: THREE.Color) => into.set(DAY[key]).lerp(new THREE.Color(EVENING[key]), t);
    const between = (key: 'overcast' | 'sunPower' | 'fill') => DAY[key] + (EVENING[key] - DAY[key]) * t;
    mix('low', airUniforms.uSkyLow.value);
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
