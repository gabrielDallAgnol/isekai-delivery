import * as THREE from 'three';
import { breathe } from '../look/air';
import { TILE } from '../look/ground';
import { SEASON_GROUND, SNOW } from '../look/season';
import { NOISE_PARS } from '../look/sky';
import { HIGH_BASE, HIGH_UNIT, ROAD_FINE, ROAD_IN, WATER_FROM, WATER_SPAN, type TerrainMaps } from './terrainMaps';
import type { ValleyLand } from './valleyLand';
import { SQUARES } from '../map/valley';

/**
 * How the valley's ground looks: the way of the town's own ground (src/look/ground.ts), its colours and its three
 * painted tiles, but with the colour worked out for each point from pictures of the whole valley (terrainMaps.ts)
 * instead of read from a painted sheet.
 *
 * What is drawn, one over the other: grass; dry grass, fields, the floor of the woods, sand; the ground of the towns;
 * rock; roads; the wet strip along the water and the bed under it; the season; and snow on the white mountain.
 * Each kind comes in with a brush's edge, not a blur. Small things (tiles, ruts, stones, tufts) are gone before they
 * are smaller than a point of the picture.
 */

/** How much the ground drops for each metre past the edge of the map, where nobody can go: it is carried on so that no edge is seen. */
export const FALLS = 0.45;

/** A colour as a painter names it, for the shader. */
const rgb = (r: number, g: number, b: number): string => {
  const c = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};
const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${n}`);

/** What is laid on the ground along the great avenue, at no cost but the shader's: where its bridge's planks begin and end, the middle of the market, the way over Castle Square to the castle's bridge, and the great pines there (districts/stretch.ts). */
const [MARKET, CASTLE] = ['Bridge Square', 'Castle Square'].map((title) => SQUARES.find((square) => square.title === title)!);
const DECK = { from: -373.8, to: -469.3 };
const GATE = { x: -22, z: -768 };
const AXIS = [{ x: 0, z: -697 }, { x: 0, z: -732 }, GATE];
const PINES = { x: 30, z: -732, r: 6.4 };
/** The strip of ground all of that lies in. */
const LAID = { wide: 60, from: -314, to: GATE.z };
const at = ({ x, z }: { x: number; z: number }): string => `vec2(${x.toFixed(2)}, ${z.toFixed(2)})`;

/**
 * A corner of a tile: where it stands and how high. `aNode` is the tile: its first corner, counted in the land's own
 * squares, and how coarse it is (each step doubles).
 *
 * Between two distances a tile's odd corners slide to where the next coarser tile has its edges, so by the time that
 * one takes over the two are the same shape: nothing jumps, and there are no cracks to hide.
 */
const STANDS = /* glsl */ `
uniform highp usampler2D uHeights;
uniform vec2 uEye;
uniform vec2 uSlides[4];
attribute vec3 aNode;
varying vec3 vAt;
float highAt(ivec2 c) {
  ivec2 last = textureSize(uHeights, 0) - 1;
  ivec2 k = clamp(c, ivec2(0), last);
  ivec2 past = abs(c - k);
  return float(texelFetch(uHeights, k, 0).r) * ${f(HIGH_UNIT)} + ${f(HIGH_BASE)} - ${f(FALLS)} * uStep * float(past.x + past.y);
}
vec3 standsAt() {
  int level = int(aNode.z);
  int wide = 1 << level;
  ivec2 k = ivec2(position.xz);
  ivec2 c = ivec2(aNode.xy) + k * wide;
  vec2 way = uFrom + vec2(c) * uStep - uEye;
  float slid = clamp((length(way) - uSlides[level].x) * uSlides[level].y, 0.0, 1.0);
  ivec2 odd = (k & 1) * wide;
  if (slid >= 1.0) c -= odd;
  float high = highAt(c);
  if (slid > 0.0 && slid < 1.0 && odd != ivec2(0)) {
    // (Squares are split from the +x corner to the +z corner, at every size.)
    ivec2 along = odd.x > 0 && odd.y > 0 ? ivec2(odd.x, -odd.y) : odd;
    high = mix(high, 0.5 * (highAt(c + along) + highAt(c - along)), slid);
  }
  return vec3(uFrom.x + float(c.x) * uStep, high, uFrom.y + float(c.y) * uStep);
}
`;

const PARS = /* glsl */ `
varying vec3 vAt;
uniform vec2 uFrom;
uniform float uStep;
uniform float uSize;
uniform vec4 uCells;
uniform vec2 uPeak;
uniform sampler2D uNormals, uRoads, uCover, uWorks, uWaters, uNoise, uTurf, uEarth, uMould;
/** A painted tile near a point: laid one way here and another there, in patches with a ragged edge, so that its repeating is not seen. */
vec3 laid(sampler2D tile, vec2 p, vec2 px, vec2 py, bool other) {
  const mat2 turned = mat2(0.663, 0.500, -0.500, 0.663);
  return other ? textureGrad(tile, turned * p + 0.37, turned * px, turned * py).rgb : textureGrad(tile, p, px, py).rgb;
}
/** 1 within \`wide\` of nothing, with an edge no sharper than the picture can show. */
float line(float d, float wide, float soft) { return 1.0 - smoothstep(wide - soft, wide + soft, abs(d)); }
/** One flat stone of many: \`cell\` is which, \`edge\` how far it is to its joint, metres. */
vec3 slab(vec2 cell, float edge, float grain) {
  vec3 stone = mix(${rgb(140, 138, 134)}, ${rgb(190, 186, 176)}, skyHash(cell));
  return stone * (1.0 - 0.5 * (1.0 - smoothstep(0.03, 0.03 + max(0.03, 0.7 * grain), edge)) * (1.0 - smoothstep(0.12, 0.6, grain)));
}
/** Stones laid in rings round a middle, each ring's joints between those of the next. */
vec3 ringed(vec2 from, float grain) {
  float r = length(from) / 1.15;
  float ring = floor(r);
  float many = max(1.0, floor(ring * 4.6));
  float turn = (atan(from.y, from.x) / 6.28319 + 0.5) * many + 0.37 * ring;
  float along = abs(fract(turn) - 0.5) * 6.28319 * (ring + 0.5) / many;
  float half_ = 3.14159 * (ring + 0.5) / many;
  return slab(vec2(mod(floor(turn), many), ring + 71.0), 1.15 * min(ring < 1.0 ? 9.0 : half_ - along, min(fract(r), 1.0 - fract(r))), grain);
}
/** The stonework the great avenue has where it matters: its colour, and how much of it lies here. \`across\` is the grain across the avenue; \`worn\` frays its edges. */
vec4 paved(vec2 p, float grain, float across, float worn) {
  float soft = max(0.06, grain);
  // A fan before each end of the bridge.
  vec2 fan = vec2(p.x, abs(p.y - ${f((DECK.from + DECK.to) / 2)}) - ${f((DECK.from - DECK.to) / 2 - 1.5)});
  float edge = 19.0 - length(fan) + 1.2 * worn;
  if (fan.y > 0.0 && edge > -1.0) return vec4(ringed(fan, grain), smoothstep(-soft, soft, edge));
  // A round where Paper Street crosses, in the middle of the market.
  vec2 round_ = p - ${at(MARKET)};
  edge = 11.5 - length(round_) + 0.6 * worn;
  if (edge > -1.0) return vec4(ringed(round_, grain), smoothstep(-soft, soft, edge));
  // And the way over Castle Square: on from the avenue, and then straight at the castle's bridge.
  if (p.y > ${f(AXIS[0].z)}) {
    // (On the way there a line of flat stones on each side of the avenue's middle, also over its crossings.)
    float off = abs(abs(p.x) - 4.89);
    vec2 one = vec2(floor(p.y / 1.4), sign(p.x) + 90.0);
    return vec4(slab(one, abs(fract(p.y / 1.4 + 0.5) - 0.5) * 1.4, grain), smoothstep(-max(0.03, across), max(0.03, across), 0.31 - off) * (1.0 - smoothstep(0.3, 0.9, across)));
  }
  vec2 a = p - ${at(AXIS[1])};
  vec2 way = ${at({ x: AXIS[2].x - AXIS[1].x, z: AXIS[2].z - AXIS[1].z })};
  float long_ = length(way);
  way /= long_;
  vec2 on = vec2(dot(a, way), a.x * way.y - a.y * way.x);
  // (Before the corner it is the avenue's own line that counts, and past it the slanting one; the mitre lies between.)
  if (dot(a, normalize(way + vec2(0.0, -1.0))) < 0.0) on = vec2(-a.y, -a.x);
  edge = 5.2 - abs(on.y);
  if (edge < -1.0 || on.x > long_) return vec4(0.0);
  float much = smoothstep(-soft, soft, edge);
  // (Long stones along each edge, and between them rows of broad ones.)
  if (edge < 0.62) return vec4(slab(vec2(floor(on.x / 2.1), sign(on.y) + 40.0), min(min(fract(on.x / 2.1), 1.0 - fract(on.x / 2.1)) * 2.1, 0.62 - edge), grain) * 0.9, much);
  vec2 cell = vec2(on.y / 1.53, on.x / 1.25);
  cell.x += 0.5 * mod(floor(cell.y), 2.0);
  vec2 in01 = abs(fract(cell) - 0.5);
  return vec4(slab(floor(cell) + 200.0, min((0.5 - in01.x) * 1.53, (0.5 - in01.y) * 1.25), grain), much);
}
`;

const PAINTED = /* glsl */ `
#include <map_fragment>
float lyingSnow = 0.0;
float roadHere = 0.0;
vec3 landWay;
{
  vec2 p = vAt.xz;
  vec2 q = p - uFrom;
  float far = length(vViewPosition);
  vec2 px = dFdx(p);
  vec2 py = dFdy(p);
  /** Metres to a point of the picture, the longer way. */
  float grain = max(length(px), length(py));

  vec2 facing = (texture2D(uNormals, (q / uStep + 0.5) * uCells.y).rg * 255.0 - 128.0) / 127.0;
  landWay = vec3(facing.x, sqrt(max(1.0 - dot(facing, facing), 0.02)), facing.y);
  float steep = length(facing) / landWay.y;

  // ---- Unevenness: the country's, the meadow's, and what is underfoot.
  vec4 wide = texture2D(uNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 1370.0);
  vec4 mid = texture2D(uNoise, p / 211.0);
  vec4 low = texture2D(uNoise, mat2(0.92, -0.39, 0.39, 0.92) * p / 37.0);
  vec4 fine = texture2D(uNoise, p / 7.3);
  float close = 1.0 - smoothstep(30.0, 120.0, far);
  // (From far off the smaller patches would be seen to repeat, and are let go.)
  float near_ = 1.0 - smoothstep(0.7, 2.6, grain);
  low = mix(mix(mid.gbra, vec4(0.5), 0.3), low, near_);
  low.a *= near_;
  float broad = 0.55 * wide.r + 0.45 * mid.r;
  float brush = 0.6 * low.b + 0.4 * mid.b - 0.5;
  // The plan's pictures: what grows and what is built, and the roads.
  vec2 cells = (q / uCells.z + 0.5) * uCells.w;
  vec4 cover = texture2D(uCover, cells);
  vec4 works = texture2D(uWorks, cells);
  vec4 road = texture2D(uRoads, q / uSize);
  float d = road.r * ${f(255 / ROAD_FINE)} - ${f(ROAD_IN)};
  // The painted grass, wanted by every edge that grass has: it is cut along the blades.
  // (Looked down on from a height it goes sooner than along a road: there its repeating would show as a weave.)
  float small = (1.0 - smoothstep(50.0, 150.0, far)) * (1.0 - smoothstep(0.045, 0.12, min(length(px), length(py))));
  // (On a cliff they are laid against its face, or they would be drawn out into threads.)
  vec2 t = p;
  vec2 tx = px;
  vec2 ty = py;
  if (steep > 0.95 + 0.4 * (low.b - 0.5) && small > 0.0) {
    vec3 ax = dFdx(vAt);
    vec3 ay = dFdy(vAt);
    bool east = abs(facing.x) > abs(facing.y);
    t = east ? vAt.zy : vAt.xy;
    tx = east ? ax.zy : ax.xy;
    ty = east ? ay.zy : ay.xy;
  }
  t /= ${f(TILE)};
  tx /= ${f(TILE)};
  ty /= ${f(TILE)};
  bool other = low.g + 0.35 * (fine.b - 0.5) > 0.5;
  float side = (road.g * 255.0 - 128.0) / ${f(ROAD_FINE)};
  // (The tiles are the dearest pictures there are, and close to the car there would be two of them for every dot. In the
  // middle of a town, and where a road's wheels go, no edge is cut along blades of grass: there it is not looked up unless
  // it is the grass itself that is seen, further down.)
  bool towny = works.g > 0.95 && works.b < 0.35 && (p.y > -345.0 || p.y < -505.0) && abs(d) > 0.5 + grain;
  bool rolled = d < -1.4 - grain && (abs(side) - d < 3.9 ? abs(side) : abs(mod(abs(side), 3.4) - 1.7)) > 1.05;
  bool cut = small > 0.0 && !towny && !rolled;
  vec3 turf = cut ? laid(uTurf, t, tx, ty, other) : vec3(0.2176);
  float blades = (sqrt(turf.g) - 0.46) * 2.2 * small;


  // ---- Grass, in the greens of the town's meadows.
  vec3 c = mix(${rgb(88, 112, 55)}, ${rgb(121, 140, 74)}, smoothstep(0.28, 0.72, broad + 0.3 * brush));
  c = mix(c, ${rgb(136, 136, 80)}, 0.75 * smoothstep(0.60, 0.72, mid.g + 0.35 * brush));
  c = mix(c, ${rgb(72, 98, 50)}, 0.55 * smoothstep(0.62, 0.70, low.r + 0.4 * (wide.g - 0.5)));
  float earthy = 0.0;
  /** Where feet go, and where wheels do. */
  float trod = 0.0;
  float wheels = 0.0;
  /** Where cut stone lies on it. */
  float stony = 0.0;
  float streak = 0.5;
  float shaded = 0.0;

  // ---- Dry silver grass, gold and pale in long drifts.
  float dry = smoothstep(0.38, 0.62, cover.a + 0.7 * brush - 0.5 * smoothstep(0.5, 0.75, wide.g));
  if (dry > 0.0) {
    vec3 gold = mix(${rgb(166, 146, 98)}, ${rgb(208, 188, 138)}, smoothstep(0.35, 0.65, 0.6 * low.r + 0.4 * fine.r));
    gold = mix(gold, ${rgb(136, 134, 84)}, 0.7 * smoothstep(0.52, 0.66, 0.6 * mid.g + 0.4 * wide.b));
    c = mix(c, gold, dry);
  }

  // ---- Fields: plots in rows that follow the land, each with a bank round it, and its own crop.
  float field = smoothstep(0.42, 0.58, works.r + 0.35 * brush);
  if (field > 0.0) {
    vec2 plot = mat2(0.94, 0.34, -0.34, 0.94) * (p + 110.0 * (wide.rg - 0.5)) / vec2(34.0, 19.0);
    float row = floor(plot.y);
    plot.x += 0.37 * row + 0.3 * skyHash(vec2(row, 3.0));
    // (On the terraces a plot is one step of the hill.)
    vec2 which = vec2(floor(plot.x), row) + 17.0 * floor((vAt.y + 0.5) / 2.6);
    vec2 in01 = fract(plot);
    float edge = min(min(in01.x, 1.0 - in01.x) * 34.0, min(in01.y, 1.0 - in01.y) * 19.0) + 0.5 * (fine.r - 0.5);
    float crop = skyHash(which);
    vec3 green = crop < 0.45 ? ${rgb(118, 142, 72)} : crop < 0.7 ? ${rgb(96, 124, 62)} : crop < 0.88 ? ${rgb(148, 152, 84)} : ${rgb(140, 118, 84)};
    // Rows of plants, for as far off as they can be told apart.
    float rows = 0.5 + 0.5 * cos(plot.y * 19.0 * 6.2832 / 0.95);
    float tell = 1.0 - smoothstep(0.12, 0.42, grain);
    green *= 1.0 - 0.34 * tell * rows + 0.16 * (low.r - 0.5);
    // In spring they stand in water, with the sky in it.
    green = mix(green, mix(${rgb(120, 138, 138)}, green, 0.45 * (1.0 - rows * tell)), uSeason.x * step(crop, 0.88) * 0.85);
    float soft = max(0.12, grain);
    float bank = max(1.0 - smoothstep(0.75 - soft, 0.75 + soft, edge), smoothstep(0.12, 0.2, steep));
    vec3 grassy = mix(${rgb(126, 138, 78)}, ${rgb(150, 146, 92)}, smoothstep(0.4, 0.6, low.g));
    // A drawn line of shade at the foot of the bank.
    green *= 1.0 - 0.5 * line(edge - 0.98, 0.16, soft) * (1.0 - smoothstep(0.3, 1.4, grain));
    c = mix(c, mix(green, grassy * (1.0 - 0.25 * smoothstep(0.2, 0.5, steep)), bank), field);
    earthy = field * (1.0 - bank) * step(0.88, crop);
  }

  // ---- The floor of the woods: leaf mould near by, and from far off the green of what stands on it.
  float wood = smoothstep(0.34, 0.60, cover.r + 0.5 * brush);
  if (wood > 0.0) {
    vec3 leafy = mix(${rgb(74, 94, 50)}, ${rgb(54, 76, 44)}, smoothstep(0.35, 0.65, 0.5 * low.g * near_ + 0.5 * mid.g + 0.25 * (1.0 - near_)));
    // (Crowns while they can be told apart, and beyond that whole stands of trees.)
    float crowns = smoothstep(0.26, 0.40, low.a) * (1.0 - smoothstep(0.9, 3.0, grain));
    leafy = mix(leafy, ${rgb(96, 114, 58)}, 0.7 * crowns);
    leafy = mix(leafy, ${rgb(44, 62, 40)}, 0.6 * smoothstep(0.52, 0.62, 0.5 * mid.r + 0.5 * wide.b));
    leafy = mix(leafy, ${rgb(88, 108, 58)}, 0.55 * smoothstep(0.56, 0.66, 0.6 * mid.b + 0.4 * wide.g));
    leafy = mix(leafy, mix(${rgb(168, 92, 42)}, ${rgb(176, 132, 56)}, low.r), uSeason.z * 0.6 * smoothstep(0.42, 0.62, mid.g));
    vec3 floor_ = mix(${rgb(90, 96, 58)}, ${rgb(84, 82, 54)}, smoothstep(0.3, 0.7, low.g));
    c = mix(c, mix(floor_, leafy, smoothstep(120.0, 420.0, far)), wood);
    shaded = wood;
  }

  // ---- Sand, blown into ripples.
  float sand = smoothstep(0.40, 0.60, cover.g + 0.4 * brush);
  if (sand > 0.0) {
    float ripple = sin((p.x * 0.82 + p.y * 0.57 + 5.0 * low.r) * 5.2) * (1.0 - smoothstep(0.15, 0.6, grain));
    vec3 pale = mix(${rgb(214, 194, 148)}, ${rgb(192, 170, 126)}, smoothstep(0.35, 0.7, 0.6 * low.g + 0.4 * mid.r));
    c = mix(c, pale * (1.0 + 0.07 * ripple), sand);
    earthy = max(earthy, sand);
  }

  /** Metres across the road to a point of the picture: far less than \`grain\` where one looks along it, so that its kerbs are seen far down the street. */
  float cross_ = min(grain, abs(dFdx(d)) + abs(dFdy(d)));

  // ---- The ground of the towns: trodden earth, with gardens behind the houses.
  float built = smoothstep(0.3, 0.7, works.g + 0.5 * brush);
  if (built > 0.0) {
    vec3 yard = mix(${rgb(138, 121, 92)}, ${rgb(158, 141, 107)}, smoothstep(0.35, 0.65, 0.5 * low.r + 0.5 * fine.g));
    float garden = smoothstep(0.52, 0.58, 0.6 * low.g + 0.4 * mid.r) * smoothstep(5.0, 9.0, d);
    // (Over the river the town ends in grass, which comes up to the road.)
    float bank = smoothstep(-352.0, -364.0, p.y) * smoothstep(-500.0, -486.0, p.y);
    garden = max(garden, bank * smoothstep(0.30, 0.44, 0.6 * low.g + 0.4 * mid.r + 0.25 * blades) * smoothstep(1.0, 3.5, d + 1.2 * (fine.g - 0.5)));
    vec3 green = mix(${rgb(92, 112, 58)}, ${rgb(122, 128, 76)}, fine.r);
    c = mix(c, mix(yard, green, garden), built);
    earthy = max(earthy, built * (1.0 - garden));
    trod = built * (1.0 - garden);
    shaded *= 1.0 - built;
  }

  // ---- Bare rock: on the steep, on the high mountain and where the plan has it.
  float rock = max(smoothstep(0.42, 0.66, cover.b + 0.5 * brush), smoothstep(0.80, 1.04, steep + 0.6 * brush));
  if (rock > 0.0) {
    // Streaked the way water runs down it. (Seen from two sides, and mixed by which it faces.)
    vec2 turns = facing * facing;
    float lie = smoothstep(0.25, 0.7, steep);
    float share = turns.x / max(turns.x + turns.y, 1e-4);
    vec2 streaks = mix(texture2D(uNoise, vec2(p.x * 0.013, vAt.y * 0.0042)).rg, texture2D(uNoise, vec2(p.y * 0.013 + 0.5, vAt.y * 0.0042)).rg, smoothstep(0.3, 0.7, share));
    streak = streaks.g;
    float tone = mix(0.5 * low.r + 0.5 * mid.b, 0.75 * streaks.r + 0.25 * low.g, lie);
    vec3 stone = mix(${rgb(108, 101, 96)}, ${rgb(150, 141, 128)}, smoothstep(0.36, 0.56, tone));
    stone = mix(stone, ${rgb(168, 158, 142)}, 0.6 * smoothstep(0.60, 0.68, tone));
    stone = mix(stone, ${rgb(96, 104, 70)}, 0.55 * smoothstep(0.56, 0.64, 0.6 * low.b + 0.4 * streaks.g) * (1.0 - smoothstep(0.8, 1.5, steep)));
    // The white mountain is ash and old lava: darker and bluer, in long falls from its top.
    vec2 off = p - uPeak;
    float away = length(off);
    float ash = 1.0 - smoothstep(520.0, 760.0, away);
    if (ash > 0.0) {
      float falls = texture2D(uNoise, off / max(away, 1.0) * 0.61 + 0.5 + away * 0.0004).g;
      stone = mix(stone, mix(${rgb(84, 86, 102)}, ${rgb(120, 116, 124)}, smoothstep(0.3, 0.7, 0.7 * falls + 0.3 * low.r)), 0.9 * ash);
    }
    c = mix(c, stone, rock);
    earthy = max(earthy, rock);
    shaded *= 1.0 - rock;
  }

  // ---- The roads. Their edge is frayed in the country and straight in a town.
  if (d < 12.0) {
    float fast = smoothstep(0.35, 0.65, works.b);
    float town = built * (1.0 - fast);
    // The great avenue: as wide as a highway, and a street with houses all the same.
    float grand = built * smoothstep(0.86, 0.96, works.b);
    float kept = max(max(town, grand), 0.55 * fast);
    float frayed = (1.3 * (fine.r - 0.5) + 0.7 * (fine.b - 0.5) - 0.7 * blades) * (1.0 - 0.9 * kept) * (1.0 - smoothstep(0.3, 1.5, grain));
    float soft = clamp(0.75 * grain, 0.07, 9.0);
    float e = d + frayed;
    roadHere = 1.0 - smoothstep(-soft, soft, e);
    // Beside it the grass is worn, and thins toward the wheels.
    float worn = (1.0 - smoothstep(0.2, 3.4, d + 2.6 * (fine.g - 0.45) + 1.2 * (low.b - 0.5))) * (1.0 - sand);
    vec3 trodden = mix(${rgb(150, 130, 94)}, ${rgb(126, 116, 80)}, smoothstep(0.35, 0.65, fine.b));
    c = mix(c, trodden, 0.62 * worn * (1.0 - built));
    earthy = max(earthy, 0.8 * worn);
    shaded *= 1.0 - 0.8 * worn;

    vec3 way = mix(${rgb(164, 141, 102)}, ${rgb(181, 160, 120)}, smoothstep(0.35, 0.65, 0.65 * low.r + 0.35 * mid.b));
    way = mix(way, mix(${rgb(168, 155, 130)}, ${rgb(186, 174, 148)}, smoothstep(0.35, 0.65, low.r)), fast);
    way = mix(way, mix(${rgb(180, 162, 128)}, ${rgb(198, 182, 148)}, smoothstep(0.35, 0.65, low.r)), town);
    way = mix(way, ${rgb(198, 176, 132)}, 0.7 * sand);
    // (Rolled pale down its middle, and darker toward the houses. It runs due north from the town's crossing, at x 0, so that its middle goes on over the streets that cross it.)
    way = mix(way, way * mix(vec3(0.70, 0.66, 0.60), vec3(1.10, 1.11, 1.16), smoothstep(5.6, 4.7, abs(p.x))), grand);
    // Darker where it holds the damp, in patches as long as a cart.
    way *= 1.0 - (0.20 - 0.08 * kept) * smoothstep(0.55, 0.68, 0.55 * low.g + 0.45 * fine.r);
    float seen = 1.0 - smoothstep(0.10, 0.55, grain);
    if (seen > 0.0 && d < 0.6) {
      float across = side + 0.4 * (low.r - 0.5);
      float half_ = abs(side) - d;
      // One pair of ruts down a narrow road, one for each way on a wider one, more on a highway.
      float lane = half_ < 3.9 ? abs(across) : abs(mod(abs(across), 3.4) - 1.7);
      float clear = (1.0 - works.a) * smoothstep(-0.3, -1.1, e) * seen;
      float deep = 0.45 + 0.55 * smoothstep(0.35, 0.6, low.g);
      float rut = line(lane - 0.76, 0.24 + 0.1 * (fine.g - 0.5), max(0.09, grain)) * clear * deep;
      wheels = line(lane - 0.76, 0.34, 0.12) * clear;
      way = mix(way, way * vec3(1.16, 1.15, 1.13), rut);
      way *= 1.0 - 0.30 * line(lane - 1.05, 0.05, max(0.05, grain)) * clear * deep;
      way *= 1.0 - 0.17 * line(lane - 0.47, 0.04, max(0.05, grain)) * clear * deep;
      // Grass holds on between the ruts of a country road.
      float tuft = smoothstep(0.56, 0.66, 0.5 * fine.r + 0.5 * low.r + 0.55 * blades) * (1.0 - smoothstep(0.2, 0.5, lane - 0.2 * blades)) * clear * (1.0 - kept) * (1.0 - sand);
      way = mix(way, ${rgb(118, 124, 70)}, 0.8 * tuft);
      // Loose stones, most of them thrown to the sides, each with its shade beside it.
      // (Looked for only where one is larger than a dot.)
      if (grain < 0.4) {
        vec4 pebble = textureGrad(uNoise, p / 3.3, px / 3.3, py / 3.3);
        vec4 under = textureGrad(uNoise, (p - vec2(0.028, -0.036)) / 3.3, px / 3.3, py / 3.3);
        float least = mix(0.52, 0.74, smoothstep(-0.4, -1.8, d)) + 0.12 * kept;
        way *= 1.0 - 0.45 * smoothstep(least, least + 0.05, under.a) * seen;
        way = mix(way, mix(${rgb(150, 142, 128)}, ${rgb(196, 188, 170)}, pebble.b), smoothstep(least + 0.01, least + 0.06, pebble.a) * seen);
      }
    }
    // A town's street has a kerb of flat stones and a drain beside it.
    if (d < 0.6) {
      float kerb = max(town, grand) * (1.0 - works.a) * (1.0 - smoothstep(0.06, 0.3, cross_));
      float joint = step(0.44, fine.b) * 0.12 + 0.94;
      way = mix(way, ${rgb(186, 178, 160)} * joint, kerb * line(d + 0.42, 0.19 + 0.12 * grand, max(0.03, cross_)));
      way = mix(way, ${rgb(72, 62, 52)}, 0.85 * kerb * line(d + 0.12, 0.10, max(0.03, cross_)));
      way = mix(way, ${rgb(98, 84, 66)}, 0.7 * kerb * line(d + 0.63 + 0.12 * grand, 0.025, max(0.03, cross_)));
    }
    c = mix(c, way, roadHere);
    earthy = max(earthy, roadHere);
    shaded *= 1.0 - roadHere;
    if (d > -1.0 && seen > 0.0) {
      // Tufts hold on beside it and lean in over the edge: a mound of blades, with its shade on the ground before it.
      float grows = (1.0 - kept) * (1.0 - sand) * (1.0 - rock) * seen * smoothstep(-0.6, 0.3, d) * (1.0 - smoothstep(1.6, 5.0, d));
      // (None in a town's street, whose sides are kept.)
      if (grows > 0.004) {
        float mound = 0.55 * texture2D(uNoise, p / 9.7 + 0.31).a + 0.45 * fine.g + 0.3 * (low.r - 0.5);
        float shade = 0.55 * textureGrad(uNoise, (p - vec2(0.12, -0.15)) / 9.7 + 0.31, px / 9.7, py / 9.7).a + 0.45 * fine.g + 0.3 * (low.r - 0.5);
        c = mix(c, c * 0.62, 0.8 * grows * smoothstep(0.32, 0.40, shade + 0.2 * blades));
        vec3 blade = mix(${rgb(90, 112, 52)}, ${rgb(132, 144, 76)}, smoothstep(0.34, 0.6, mound));
        blade = mix(blade, ${rgb(190, 170, 112)}, 0.85 * dry);
        float stands = grows * smoothstep(0.33, 0.41, mound + 0.32 * blades);
        c = mix(c, blade, stands);
        earthy *= 1.0 - stands;
      }
    }
  }

  // ---- The stonework and the raked ground of the avenue's squares.
  if (abs(p.x) < ${f(LAID.wide)} && p.y < ${f(LAID.from)} && p.y > ${f(LAID.to)}) {
    vec4 stones = paved(p, grain, max(abs(px.x), abs(py.x)), low.r - 0.5);
    // Castle Square is swept every morning, in broad arcs round the castle's bridge: they go by under the car.
    float swept = smoothstep(${f(CASTLE.wide / 2 - 1)}, ${f(CASTLE.wide / 2 - 6)}, abs(p.x) + 3.0 * (low.b - 0.5)) * smoothstep(${f(CASTLE.deep / 2 + 1)}, ${f(CASTLE.deep / 2 - 3)}, abs(p.y - ${f(CASTLE.z)}) + 2.0 * (low.g - 0.5));
    float out_ = length(p - ${at(GATE)}) + 0.5 * (low.r - 0.5);
    float arc = abs(fract(out_ / 7.0) - 0.5) * 2.0;
    c *= mix(1.0, mix(0.80, 1.08, smoothstep(0.42, 0.58, arc)), swept);
    c *= 1.0 - 0.16 * swept * smoothstep(0.55, 0.95, sin(out_ * 13.0)) * (1.0 - smoothstep(0.04, 0.14, grain)) * smoothstep(0.35, 0.55, fine.g);
    // Round each of its two great pines dark gravel is raked in rings.
    float pine = length(vec2(abs(p.x) - ${f(PINES.x)}, p.y - ${f(PINES.z)})) + 0.25 * (fine.r - 0.5);
    float gravel = smoothstep(${f(PINES.r + 0.08)}, ${f(PINES.r - 0.08)}, pine);
    vec3 raked = mix(${rgb(118, 112, 104)}, ${rgb(150, 144, 134)}, 0.5 + 0.5 * sin(pine * 8.4) * (1.0 - smoothstep(0.1, 0.4, grain))) * (0.9 + 0.2 * fine.b);
    c = mix(c, raked, gravel);
    c = mix(c, stones.rgb, stones.a);
    wheels *= 1.0 - stones.a;
    stony = max(stones.a, 0.7 * gravel);
  }

  // ---- Down by the water: a strip of silt and pebbles, dark where it is wet, and the bed under it.
  float over = vAt.y - (texture2D(uWaters, cells).r * ${f(WATER_SPAN)} + ${f(WATER_FROM)});
  if (over < 2.6) {
    float lap = over + 0.7 * (low.r - 0.5) + 0.3 * (fine.r - 0.5);
    float bankside = (1.0 - smoothstep(0.7, 1.5, lap)) * (1.0 - 0.7 * sand) * (1.0 - 0.6 * roadHere);
    c = mix(c, mix(${rgb(142, 130, 104)}, ${rgb(168, 158, 134)}, smoothstep(0.42, 0.55, fine.b)), 0.8 * bankside);
    earthy = max(earthy, bankside);
    shaded *= 1.0 - bankside;
    c *= mix(vec3(1.0), vec3(0.50, 0.49, 0.48), 1.0 - smoothstep(0.12, 0.5, lap));
    c = mix(c, ${rgb(46, 62, 58)}, 0.75 * smoothstep(-0.2, -2.4, over));
  }

  // ---- The painted tiles, close up.
  if (small > 0.0) {
    float bare = earthy > 0.01 ? smoothstep(0.35, 0.65, earthy + 0.5 * (fine.r - 0.5)) : 0.0;
    vec3 near = cut || bare >= 1.0 ? turf : laid(uTurf, t, tx, ty, other);
    if (bare > 0.0) near = mix(near, laid(uEarth, t, tx, ty, other), bare);
    if (shaded > 0.01) {
      // (Less orange than in the town, where there is a little of it under each tree and not a whole wood.)
      vec3 mould = laid(uMould, t.yx * 1.1, tx.yx * 1.1, ty.yx * 1.1, other);
      near = mix(near, mix(mould, vec3(dot(mould, vec3(0.3, 0.6, 0.1))), 0.45), shaded);
    }
    c *= mix(vec3(1.0), near * 4.6, 0.85 * small * (1.0 - 0.7 * stony));
  }

  // ---- Wet, the season, and the snow that never leaves the mountain.
  c *= 1.0 - uWet * mix(0.12, 0.34, earthy);
  // (Woods keep more of their green than meadows do. The snow is laid here and not there: from far off it wants
  // unevenness that can grow coarser, and it has to know of cliffs and of wheels.)
  c = groundIn(c, max(earthy, 0.65 * shaded), vAt, 1.0 - smoothstep(14.0, 38.0, far), vec4(uSeason.xyz, 0.0)).rgb;
  vec3 bare = c;
  if (uSeason.w > 0.0) {
    float thick = 0.45 * low.r + 0.30 * fine.r + 0.25 * mix(0.5, fine.b, close);
    float feet = max(max(roadHere, 0.75 * trod), 0.95 * wheels);
    float least = mix(1.05, 0.16 + 0.26 * feet + 0.16 * wheels + 0.34 * smoothstep(0.75, 1.5, steep) + 0.2 * smoothstep(0.75, 1.5, steep) * (streak - 0.5), uSeason.w);
    float soft = 0.02 + 0.12 * min(grain, 1.0);
    float lies = smoothstep(least - soft, least + soft, thick);
    float deep = smoothstep(least, least + 0.12 + soft, thick);
    float hollow = smoothstep(0.42, 0.5, 0.6 * low.g + 0.4 * fine.g);
    c = mix(c, mix(mix(c, ${SNOW}, 0.62), ${SNOW} * mix(vec3(0.86, 0.90, 0.97), vec3(1.0), hollow), deep), lies);
    lyingSnow = lies;
  }
  vec2 off = p - uPeak;
  float away = length(off);
  if (away < 700.0 && vAt.y > 120.0) {
    // Its edge runs down the gullies in long tongues, and stays thin and broken below that.
    float tongue = texture2D(uNoise, off / max(away, 1.0) * 0.39 + 0.5).r;
    float edge = 236.0 + 170.0 * (tongue - 0.5) + 36.0 * (low.r - 0.5) + 16.0 * (fine.r - 0.5) * close;
    float soft = 0.8 + 0.5 * grain;
    float deep = smoothstep(-soft, soft, vAt.y - edge);
    float thin = smoothstep(0.52, 0.56, low.g + 0.3 * (mid.b - 0.5)) * smoothstep(-58.0, -4.0, vAt.y - edge) * 0.75;
    float blue = smoothstep(0.42, 0.52, 0.55 * mid.r + 0.45 * low.g);
    float snow = max(deep, thin);
    // (In winter everything is white, and under a cloudy sky the mountain would be the greyest of it. So its ribs come through
    // below the cap, darker the higher they are, and the cap is whiter than any other snow: one steers by it all the year.)
    float rib = texture2D(uNoise, off / max(away, 1.0) * 1.15 + 0.2).g + 0.35 * (low.r - 0.5);
    c = mix(c, bare * 0.85, 0.9 * uSeason.w * (1.0 - snow) * smoothstep(0.47, 0.55, rib) * smoothstep(120.0, 170.0, vAt.y));
    c = mix(c, ${SNOW} * mix(vec3(0.84, 0.89, 0.98), vec3(1.05), blue) * (1.0 + 0.28 * uSeason.w), snow);
    lyingSnow = max(lyingSnow, snow);
    roadHere *= 1.0 - snow;
  }
  diffuseColor.rgb = c;
}
`;

/** As on the town's ground: a low sun only grazes it, and an evening's sunlit ground is painted gold. (Snow has the light in it already.) */
const GRAZED = '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= 1.0 + 1.35 * uGolden * (1.0 - 0.45 * lyingSnow) * (1.0 - 0.7 * uNight);';

/** Wet ground has a sheen where it is looked along: the low sky, in the ruts and hollows of the roads most. */
const SHEEN = /* glsl */ `
if (uWet > 0.0) {
  vec3 sees = normalize(vViewPosition);
  float along = pow(1.0 - max(dot(sees, normal), 0.0), 4.0);
  float lies = 0.25 + 0.75 * smoothstep(0.5, 0.6, texture2D(uNoise, vAt.xz / 23.0).g);
  outgoingLight += airAt(vAt - cameraPosition) * 0.35 * uWet * along * lies * mix(0.25, 1.0, roadHere) * (1.0 - lyingSnow);
}
#include <opaque_fragment>
`;

export interface TerrainSkin {
  material: THREE.MeshLambertMaterial;
  /** Where the eye is, along the ground: what the tiles' coarseness goes by. */
  eye: THREE.Vector2;
}

/** @param slides for each coarseness, from where a tile begins to turn into the next, and to where: metres from the eye */
export function terrainSkin(land: ValleyLand, maps: TerrainMaps, slides: Array<[number, number]>, peak: { x: number; z: number }): TerrainSkin {
  const eye = new THREE.Vector2(1e6, 1e6);
  const cells = land.coverGrid('wood');
  const uniforms = {
    uHeights: { value: maps.heights },
    uNormals: { value: maps.normals },
    uRoads: { value: maps.roads },
    uCover: { value: maps.cover },
    uWorks: { value: maps.works },
    uWaters: { value: maps.waters },
    uNoise: { value: maps.noise },
    uTurf: { value: maps.turf },
    uEarth: { value: maps.earth },
    uMould: { value: maps.mould },
    uEye: { value: eye },
    uFrom: { value: new THREE.Vector2(land.x0, land.z0) },
    uStep: { value: land.step },
    uSize: { value: (land.count - 1) * land.step },
    uCells: { value: new THREE.Vector4(land.count, 1 / land.count, cells.step, 1 / cells.count) },
    uPeak: { value: new THREE.Vector2(peak.x, peak.z) },
    // (The coarsest never turns into anything.)
    uSlides: { value: [...slides, [1e9, 2e9]].map(([from, to]) => new THREE.Vector2(from, 1 / (to - from))) },
  };
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  material.onBeforeCompile = (shader) => {
    breathe(shader);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform vec2 uFrom;\nuniform float uStep;\n${STANDS}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace('#include <begin_vertex>', 'vec3 transformed = standsAt();\nvAt = transformed;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE_PARS}\n${SEASON_GROUND}`)
      // (After the air's own numbers, which it reads.)
      .replace('void main() {', `${PARS}\nvoid main() {`)
      .replace('#include <map_fragment>', PAINTED)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize((viewMatrix * vec4(landWay, 0.0)).xyz);\nvec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', GRAZED)
      .replace('#include <opaque_fragment>', SHEEN);
  };
  material.customProgramCacheKey = () => 'valley-ground';
  return { material, eye };
}
