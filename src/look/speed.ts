import * as THREE from 'three';

/**
 * Speed lines: the thin ink strokes a comic draws in from the edges of a panel when something is going fast. Each
 * is a long thin wedge that stands on the edge of the picture and points at its middle, and stops well short of it:
 * the middle, where the car and the road are, is never drawn over. The faster, the more of them and the further in
 * they reach. They are redrawn somewhere new nine times a second, as a hand-drawn film redraws them, and not slid
 * about: a line that glides reads as a thing in the world, and these are marks on the page.
 *
 * By day they are ink. At night ink on a dark edge would be lost, so they are the pale blue of the moonlight.
 *
 * It is one mesh and one draw call of a few dozen triangles, placed straight onto the screen by its own vertex
 * shader. Nothing is made or written while it runs, and at a walking pace it is not drawn at all. It is drawn with
 * the scene, before the grade, so the grade's darker corners and glow lie over it as over everything else.
 */
export interface SpeedLines {
  mesh: THREE.Mesh;
  /** Once a frame. `amount` is how fast, 0 (none) to 1; `night` is how dark it is; `aspect` the picture's width over its height. */
  update(dt: number, amount: number, night: number, aspect: number): void;
}

export function makeSpeedLines(most = 56): SpeedLines {
  // Each line is three corners: two on the edge of the picture and one toward the middle. A corner knows which
  // line it is of (x) and which corner (y: -1 and 1 on the edge, 0 the point); the shader does the rest.
  const corners = new Float32Array(most * 9);
  for (let i = 0; i < most; i++) corners.set([i, -1, 0, i, 1, 0, i, 0, 0], i * 9);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(corners, 3));
  const uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uNight: { value: 0 }, uAspect: { value: 1 }, uMost: { value: most } };
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      name: 'Speed_Lines',
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uAmount;
        uniform float uAspect;
        uniform float uMost;
        float chance(float n) { return fract(sin(n) * 43758.5453); }
        void main() {
          float which = position.x;
          // Nine drawings a second, and not every line redrawn on the same one.
          float drawing = floor(uTime * 9.0 + chance(which * 3.7));
          float a = chance(which * 12.9898 + drawing * 78.233);
          float b = chance(which * 39.346 + drawing * 11.135);
          float c = chance(which * 73.156 + drawing * 52.235);
          float turn = 6.2831853 * (which + a) / uMost;
          vec2 way = vec2(cos(turn), sin(turn));
          // How far out the edge of the picture is, this way from its middle.
          float edge = 1.0 / max(abs(way.x), abs(way.y));
          // Fewer from straight above and below, where the road runs out of the picture and into it.
          float drawn = step(c, uAmount * mix(0.4, 1.0, abs(way.x)));
          float reach = (0.07 + 0.2 * b) * (0.45 + 0.55 * uAmount);
          vec2 across = vec2(-way.y, way.x) * (uAspect > 1.0 ? vec2(1.0 / uAspect, 1.0) : vec2(1.0, uAspect));
          vec2 at = way * edge * (position.y == 0.0 ? 1.0 - reach : 1.06) + across * position.y * (0.004 + 0.011 * a * a);
          // (A line that is not drawn this time is folded away to nothing.)
          gl_Position = vec4(at * drawn, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        uniform float uAmount;
        void main() {
          gl_FragColor = vec4(mix(vec3(0.07, 0.06, 0.12), vec3(0.72, 0.82, 1.0), uNight), mix(0.6, 0.32, uNight) * min(1.0, uAmount * 3.0));
        }`,
    })
  );
  mesh.name = 'Speed_Lines';
  mesh.frustumCulled = false;
  // (Over everything: it is a mark on the picture and not a thing in the world.)
  mesh.renderOrder = 50;
  mesh.visible = false;
  return {
    mesh,
    update(dt, amount, night, aspect) {
      mesh.visible = amount > 0.02;
      if (!mesh.visible) return;
      uniforms.uTime.value = (uniforms.uTime.value + dt) % 600;
      uniforms.uAmount.value = amount;
      uniforms.uNight.value = night;
      uniforms.uAspect.value = aspect;
    },
  };
}
