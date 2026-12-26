import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { paintClouds } from './sky';

/**
 * The grade: the last touch on the finished picture, as evolution gives its own (its src/game/picture.ts): the
 * "storybook" look by day, with full colour, lifted violet shade, golden light and darker corners. The world is drawn
 * to the screen as always, the finished picture is copied once, and the grade is drawn over it. Evolution's shade in
 * creases is left out. In the evening bright things spill a little light over what is round them (a glow made from the
 * finished picture in quarters and eighths, so it costs little), and by day that is not worked out at all.
 */
export interface Look {
  /** Added to the dark parts. */
  dark: [number, number, number];
  /** The light parts are multiplied by it. */
  light: [number, number, number];
  /** 1 leaves the colour as it is. */
  colour: number;
  /** 0 leaves the contrast as it is. */
  contrast: number;
  /** How much darker the corners are. */
  corners: number;
  /** How much light spills from the brightest things: 0 none, and none of its work is done. */
  glow: number;
  /** How strongly the sun's own light streams past what stands before it: 0 (or left out) by day, when it stands above the picture. */
  shafts?: number;
  /** How far what no lamp lights loses its own colour and takes the night's blue: 0 (or left out) by day. */
  night?: number;
}
export const STORYBOOK_DAY: Look = { dark: [0.01, 0.018, 0.045], light: [1.05, 1.02, 0.93], colour: 1.18, contrast: 0.24, corners: 0.18, glow: 0 };
/** The golden evening: violet in the shade, amber in the light, and a glow. */
export const EVENING_GOLD: Look = { dark: [0.026, 0.014, 0.046], light: [1.05, 1.0, 0.92], colour: 1.15, contrast: 0.36, corners: 0.2, glow: 1, shafts: 1 };

const FLAT_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
/** How many times the picture is halved for the glow, after the first quartering. */
const HALVINGS = 4;

export class Grade {
  /** Off shows the picture as it is before the grade, to set the two side by side. */
  on = true;
  /** The glow can be left out by itself, for a phone that has no time for it. */
  glowing = true;
  /** Speed, 0 to 1: the picture's edges run a little along the lines out from its middle and darken, and its middle is left alone. Costs nothing at 0. */
  rush = 0;
  private quad: FullScreenQuad;
  private copy: THREE.FramebufferTexture | null = null;
  private size = new THREE.Vector2();
  private look: THREE.ShaderMaterial;
  private bright: THREE.ShaderMaterial;
  private smaller: THREE.ShaderMaterial;
  private larger: THREE.ShaderMaterial;
  private streaks: THREE.ShaderMaterial;
  private rays: THREE.WebGLRenderTarget | null = null;
  private steps: THREE.WebGLRenderTarget[] = [];

  constructor(look: Look = STORYBOOK_DAY) {
    const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
      new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: FLAT_VERTEX, fragmentShader, ...more });
    // Only what is bright, and more so what is bright and warm: the sun, lit paper, a lantern; not a pale wall.
    this.bright = pass(
      { seen: { value: null }, step1: { value: new THREE.Vector2() } },
      /* glsl */ `
      uniform sampler2D seen;
      uniform vec2 step1;
      varying vec2 vUv;
      vec3 part(vec2 at) {
        vec3 c = texture2D(seen, at).rgb;
        float most = max(c.r, max(c.g, c.b));
        float warm = clamp((c.r - c.b) * 1.6, 0.0, 1.0);
        // (A light of one strong colour spills too, whatever the colour: the glow under the car.)
        float least = min(c.r, min(c.g, c.b));
        warm = max(warm, smoothstep(0.5, 0.8, (most - least) / max(most, 0.01)));
        return c * smoothstep(0.8, 1.0, most) * (0.25 + 0.75 * warm);
      }
      void main() {
        gl_FragColor = vec4(0.25 * (part(vUv + step1) + part(vUv - step1) + part(vUv + vec2(step1.x, -step1.y)) + part(vUv + vec2(-step1.x, step1.y))), 1.0);
      }`
    );
    this.smaller = pass(
      { seen: { value: null }, step1: { value: new THREE.Vector2() } },
      /* glsl */ `
      uniform sampler2D seen;
      uniform vec2 step1;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(seen, vUv).rgb * 4.0;
        c += texture2D(seen, vUv + step1).rgb + texture2D(seen, vUv - step1).rgb + texture2D(seen, vUv + vec2(step1.x, -step1.y)).rgb + texture2D(seen, vUv + vec2(-step1.x, step1.y)).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0);
      }`
    );
    // (Each larger picture gets the softened smaller one laid over it: near glow and wide glow at once.)
    this.larger = pass(
      { seen: { value: null }, step1: { value: new THREE.Vector2() } },
      /* glsl */ `
      uniform sampler2D seen;
      uniform vec2 step1;
      varying vec2 vUv;
      void main() {
        vec3 c = 2.0 * (texture2D(seen, vUv + step1).rgb + texture2D(seen, vUv - step1).rgb + texture2D(seen, vUv + vec2(step1.x, -step1.y)).rgb + texture2D(seen, vUv + vec2(-step1.x, step1.y)).rgb);
        c += texture2D(seen, vUv + vec2(step1.x * 2.0, 0.0)).rgb + texture2D(seen, vUv - vec2(step1.x * 2.0, 0.0)).rgb + texture2D(seen, vUv + vec2(0.0, step1.y * 2.0)).rgb + texture2D(seen, vUv - vec2(0.0, step1.y * 2.0)).rgb;
        gl_FragColor = vec4(c / 12.0 * 0.85, 1.0);
      }`,
      { blending: THREE.AdditiveBlending, transparent: true }
    );
    // The sun's light smeared away from it: where something stands in front, a darker ray is left. (Twelve looks for each
    // dot, so it is worked out in a quarter of the picture's size, as the glow it is made of is. It has no edge in it that
    // a larger picture would show: worked out for every dot of a phone's, it cost as much as the ground.)
    this.streaks = pass(
      { seen: { value: null }, step1: { value: new THREE.Vector2() }, sunAt: { value: new THREE.Vector2() } },
      /* glsl */ `
      uniform sampler2D seen;
      /** Where the sun is in the picture. */
      uniform vec2 sunAt;
      varying vec2 vUv;
      void main() {
        vec2 step1 = (sunAt - vUv) / 12.0;
        vec3 ray = vec3(0.0);
        for (int i = 1; i <= 12; i++) ray += texture2D(seen, vUv + step1 * float(i)).rgb * (0.4 + 0.05 * float(i));
        gl_FragColor = vec4(ray / 12.0, 1.0);
      }`
    );
    this.look = pass(
      {
        seen: { value: null as THREE.Texture | null },
        spill: { value: null as THREE.Texture | null },
        rays: { value: null as THREE.Texture | null },
        glow: { value: 0 },
        /** How strongly the sun's light streams past what stands before it. */
        shafts: { value: 0 },
        dark: { value: new THREE.Vector3() },
        light: { value: new THREE.Vector3() },
        colour: { value: 1 },
        contrast: { value: 0 },
        corners: { value: 0 },
        night: { value: 0 },
        rush: { value: 0 },
      },
      /* glsl */ `
      uniform sampler2D seen;
      uniform sampler2D spill;
      uniform sampler2D rays;
      uniform float glow;
      uniform float shafts;
      uniform vec3 dark;
      uniform vec3 light;
      uniform float colour;
      uniform float contrast;
      uniform float corners;
      uniform float night;
      uniform float rush;
      varying vec2 vUv;
      const vec3 WEIGHT = vec3(0.2126, 0.7152, 0.0722);
      void main() {
        vec3 c = texture2D(seen, vUv).rgb;
        if (rush > 0.0) {
          // At speed the edges of the picture run outward: three more looks along the line from the middle, and none
          // at all in the middle third, where the car and the road are.
          vec2 out1 = vUv - 0.5;
          float edge = rush * smoothstep(0.3, 0.56, length(out1));
          if (edge > 0.0) {
            out1 *= 0.011 * edge;
            c = 0.25 * (c + texture2D(seen, vUv - out1).rgb + texture2D(seen, vUv - out1 * 2.0).rgb + texture2D(seen, vUv - out1 * 3.0).rgb);
          }
        }
        if (glow > 0.0) {
          vec3 more = texture2D(spill, vUv).rgb * 0.27;
          if (shafts > 0.0) more += texture2D(rays, vUv).rgb * vec3(1.0, 0.8, 0.55) * 0.26 * shafts;
          // (Laid over as light is on film: it lifts the dark and never burns the bright.)
          more = clamp(more * glow, 0.0, 0.92);
          c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - more);
        }
        if (night > 0.0) {
          // By moonlight nothing keeps its own colour: grass, cloth and earth are all the night's blue, darker or
          // lighter. What a lamp lights keeps it, and so does whatever is bright.
          float lit = dot(c, WEIGHT);
          float warm = clamp((c.r - c.b) * 2.6, 0.0, 1.0);
          float keeps = max(smoothstep(0.34, 0.66, lit), warm * smoothstep(0.06, 0.3, lit));
          c = mix(c, mix(c, vec3(0.50, 0.74, 1.45) * lit, night), 1.0 - keeps);
        }
        float l = dot(c, WEIGHT);
        // (The dark is tinted where there is something to see in it: black stays black.)
        c += dark * smoothstep(0.015, 0.16, l) * (1.0 - smoothstep(0.2, 0.55, l));
        c *= mix(vec3(1.0), light, smoothstep(0.35, 1.0, l));
        c = clamp(c, 0.0, 1.0);
        c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
        c = mix(vec3(dot(c, WEIGHT)), c, colour);
        vec2 off = (vUv - 0.5) * vec2(1.25, 1.0);
        c *= 1.0 - (corners + 0.2 * rush) * smoothstep(0.35, 0.85, length(off));
        gl_FragColor = vec4(c, 1.0);
      }`
    );
    this.quad = new FullScreenQuad(this.look);
    this.set(look, look, 0);
  }

  /** The look between two others: 0 the first, 1 the second. */
  set(from: Look, to: Look, t: number): void {
    const u = this.look.uniforms;
    const mix = (a: number, b: number) => a + (b - a) * t;
    (u.dark.value as THREE.Vector3).fromArray(from.dark.map((v, i) => mix(v, to.dark[i])));
    (u.light.value as THREE.Vector3).fromArray(from.light.map((v, i) => mix(v, to.light[i])));
    for (const key of ['colour', 'contrast', 'corners', 'glow'] as const) u[key].value = mix(from[key], to[key]);
    u.night.value = mix(from.night ?? 0, to.night ?? 0);
    this.glow = u.glow.value as number;
    this.streams = mix(from.shafts ?? 0, to.shafts ?? 0);
  }
  private glow = 0;
  private streams = 0;

  /** The bright parts of the finished picture, softened: into this.steps[0]. And with `rays` the sun's shafts from that. */
  private spill(renderer: THREE.WebGLRenderer, rays: boolean): void {
    const draw = (material: THREE.ShaderMaterial, from: THREE.Texture, wide: number, high: number, into: THREE.WebGLRenderTarget, reach: number) => {
      material.uniforms.seen.value = from;
      (material.uniforms.step1.value as THREE.Vector2).set(reach / wide, reach / high);
      this.quad.material = material;
      renderer.setRenderTarget(into);
      this.quad.render(renderer);
    };
    const kept = renderer.autoClear;
    renderer.autoClear = false;
    const { steps } = this;
    draw(this.bright, this.copy!, this.size.x, this.size.y, steps[0], 1);
    for (let i = 1; i < steps.length; i++) draw(this.smaller, steps[i - 1].texture, steps[i].width, steps[i].height, steps[i], 0.5);
    for (let i = steps.length - 1; i > 0; i--) draw(this.larger, steps[i].texture, steps[i - 1].width, steps[i - 1].height, steps[i - 1], 1);
    if (rays) draw(this.streaks, steps[0].texture, 1, 1, this.rays!, 0);
    renderer.setRenderTarget(null);
    renderer.autoClear = kept;
  }

  /** Draw the scene to the screen, then the grade over it. `sun` is the way to an evening sun, for its shafts. */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, sun?: THREE.Vector3): void {
    paintClouds(renderer);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    if (!this.on) return;
    renderer.getDrawingBufferSize(this.size);
    if (!this.copy || this.copy.image.width !== this.size.x || this.copy.image.height !== this.size.y) {
      this.copy?.dispose();
      this.copy = new THREE.FramebufferTexture(this.size.x, this.size.y);
      this.copy.minFilter = this.copy.magFilter = THREE.LinearFilter;
      for (const each of this.steps) each.dispose();
      this.rays?.dispose();
      this.steps = [];
    }
    // (A phone's graphics chip works on the picture in small tiles and writes each one out before it is copied. How far off
    // everything was is wanted by nobody any more: told so, it leaves that out, which is more than the picture itself.)
    const gl = renderer.getContext() as WebGL2RenderingContext;
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH, gl.STENCIL]);
    renderer.copyFramebufferToTexture(this.copy);
    const glows = this.glowing && this.glow > 0;
    const u = this.look.uniforms;
    u.glow.value = glows ? this.glow : 0;
    u.shafts.value = 0;
    if (glows) {
      // (The shafts are drawn the first time whether the sun is in the picture or not: their shader is made then, behind the
      // garage, and not on the road when the car first turns toward the sun.)
      const first = !this.steps.length;
      if (first) {
        const smaller = (by: number) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(this.size.x / by)), Math.max(1, Math.round(this.size.y / by)), { type: THREE.HalfFloatType, depthBuffer: false });
        for (let i = 0; i <= HALVINGS; i++) this.steps.push(smaller(4 * 2 ** i));
        this.rays = smaller(4);
      }
      if (sun && this.streams > 0) {
        const at = this.sunSeen.copy(sun).multiplyScalar(1000).applyMatrix4(this.turned.extractRotation(camera.matrixWorldInverse));
        const ahead = -at.z / 1000;
        at.applyMatrix4(camera.projectionMatrix);
        (this.streaks.uniforms.sunAt.value as THREE.Vector2).set(at.x * 0.5 + 0.5, at.y * 0.5 + 0.5);
        // (None once the sun is well out of the picture.)
        u.shafts.value = ahead <= 0 ? 0 : this.streams * (1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(at.x), Math.abs(at.y)), 1, 1.7));
      }
      this.spill(renderer, first || u.shafts.value > 0);
      u.spill.value = this.steps[0].texture;
      u.rays.value = this.rays!.texture;
    }
    u.seen.value = this.copy;
    u.rush.value = this.rush;
    this.quad.material = this.look;
    // (The shader writes its numbers out as they are: the copied picture is already developed.)
    this.quad.render(renderer);
  }
  private sunSeen = new THREE.Vector3();
  private turned = new THREE.Matrix4();
}
