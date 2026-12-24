import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/**
 * The grade: the last touch on the finished picture, as evolution gives its own (its src/game/picture.ts): the
 * "storybook" look by day, with full colour, lifted violet shade, golden light and darker corners. The world is drawn
 * to the screen as always, the finished picture is copied once, and the grade is drawn over it. Evolution's shade in
 * creases and its bloom are left out: its own light quality does without both.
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
}
export const STORYBOOK_DAY: Look = { dark: [0.01, 0.018, 0.045], light: [1.05, 1.02, 0.93], colour: 1.18, contrast: 0.24, corners: 0.18 };

export class Grade {
  /** Off shows the picture as it is before the grade, to set the two side by side. */
  on = true;
  private quad: FullScreenQuad;
  private copy: THREE.FramebufferTexture | null = null;
  private size = new THREE.Vector2();

  constructor(look: Look = STORYBOOK_DAY) {
    this.quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: {
          seen: { value: null as THREE.Texture | null },
          dark: { value: new THREE.Vector3().fromArray(look.dark) },
          light: { value: new THREE.Vector3().fromArray(look.light) },
          colour: { value: look.colour },
          contrast: { value: look.contrast },
          corners: { value: look.corners },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D seen;
          uniform vec3 dark;
          uniform vec3 light;
          uniform float colour;
          uniform float contrast;
          uniform float corners;
          varying vec2 vUv;
          const vec3 WEIGHT = vec3(0.2126, 0.7152, 0.0722);
          void main() {
            vec3 c = texture2D(seen, vUv).rgb;
            float l = dot(c, WEIGHT);
            // (The dark is tinted where there is something to see in it: black stays black.)
            c += dark * smoothstep(0.015, 0.16, l) * (1.0 - smoothstep(0.2, 0.55, l));
            c *= mix(vec3(1.0), light, smoothstep(0.35, 1.0, l));
            c = clamp(c, 0.0, 1.0);
            c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
            c = mix(vec3(dot(c, WEIGHT)), c, colour);
            vec2 off = (vUv - 0.5) * vec2(1.25, 1.0);
            c *= 1.0 - corners * smoothstep(0.35, 0.85, length(off));
            gl_FragColor = vec4(c, 1.0);
          }`,
      })
    );
  }

  /** Draw the scene to the screen, then the grade over it. */
  draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    if (!this.on) return;
    renderer.getDrawingBufferSize(this.size);
    if (!this.copy || this.copy.image.width !== this.size.x || this.copy.image.height !== this.size.y) {
      this.copy?.dispose();
      this.copy = new THREE.FramebufferTexture(this.size.x, this.size.y);
      this.copy.minFilter = this.copy.magFilter = THREE.NearestFilter;
    }
    renderer.copyFramebufferToTexture(this.copy);
    (this.quad.material as THREE.ShaderMaterial).uniforms.seen.value = this.copy;
    // (The shader writes its numbers out as they are: the copied picture is already developed.)
    this.quad.render(renderer);
  }
}
