import * as THREE from 'three';
import type { Pace } from './pace';

/**
 * Everything of a world handed to the graphics chip before it is first seen: its pictures, its shaders, its shapes. Each
 * of these stops the page when it is met for the first time, on a phone for a tenth of a second or more. Here each is met
 * by itself, or with a few others that have nothing new about them but their shapes, and between two the page may draw.
 *
 * WHILE SOMEBODY STANDS AT THE SHUT DOOR (`pace.wanted`) only what is seen from the door is waited for. The rest is given
 * back as a list, to be drawn one by one while the door flies up and the car rolls out through it.
 */
interface World {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  pace: Pace;
}
export interface ReadyAsks {
  camera: THREE.PerspectiveCamera;
  /** The car may stand in another scene meanwhile: it is borrowed for a moment, and put back. */
  car: THREE.Object3D;
  /** Do this at an hour (0 the day, 1 the evening), and put the hour back. */
  evening(hour: number, then: () => void): void;
  /** Draw the world as the page does, with all that is laid over the picture. */
  finish(): void;
  /** Once everything has been drawn: whatever could only be made after that. */
  between?(): void;
  /** Whether he will come out in the evening: that is asked when it is needed. */
  late(): boolean;
}

/** The layer on which the one thing is that is being drawn now. */
const ALONE = 31;
/** So many corners of shapes are handed over in one go: about two megabytes. */
const AT_ONCE = 40000;
/** How large it is drawn, in the page's points: it only has to be drawn at all. */
const SMALL = 48;

/** Draw in the lower left corner of the page's picture, so many of its dots wide and high, and nowhere else. */
export function inCorner(renderer: THREE.WebGLRenderer, wide: number, high: number, then: () => void): void {
  const view = renderer.getViewport(new THREE.Vector4());
  const cut = renderer.getScissor(new THREE.Vector4());
  const was = renderer.getScissorTest();
  const ratio = renderer.getPixelRatio();
  renderer.setViewport(0, 0, wide / ratio, high / ratio);
  renderer.setScissor(0, 0, wide / ratio, high / ratio);
  renderer.setScissorTest(true);
  then();
  renderer.setViewport(view);
  renderer.setScissor(cut);
  renderer.setScissorTest(was);
}

const isDrawn = (o: THREE.Object3D) => (o as THREE.Mesh).isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints;
/** Whatever is alike in this has one shader between it, and of the second one only the shape is new to the chip. */
const paintOf = (mesh: THREE.Mesh): string =>
  [[mesh.material].flat().map((m) => m.uuid), (mesh as THREE.InstancedMesh).isInstancedMesh, mesh.receiveShadow, mesh.castShadow, Object.keys(mesh.geometry.attributes)].join();

/**
 * Three draws most shadows with one paint for all, turns it to the side that each thing needs, and does not notice that
 * another side is another shader: whatever came before had to do. The right one was then made on the road, for the car's
 * own shadow, in the first picture after the door. Told that the paint is new, it looks.
 */
const asksAnew: THREE.Object3D['onBeforeShadow'] = (_renderer, _object, _camera, _sun, _shape, paint) => void (paint.needsUpdate = true);

export class Readying {
  /** The paints whose shader has been asked for, and when it is there. */
  private asked = new Map<string, Promise<unknown>>();
  /** (To ask for a shader any eye will do.) */
  private any = new THREE.PerspectiveCamera();

  constructor(private world: World) {}

  private async rest(who: string): Promise<void> {
    const { pace } = this.world;
    if (pace.due) await pace.rest();
    pace.who = who;
  }

  /**
   * The pictures and the shaders of some things, asked for and not waited for: they are made beside the page. Done for each
   * part of a world as soon as there is one, the chip has begun long before the last part is made.
   */
  private async askFor(things: Iterable<THREE.Mesh>, camera: THREE.Camera, lend = (then: () => void) => then()): Promise<void> {
    const { renderer, scene } = this.world;
    const pictures = new Set<THREE.Texture>();
    const paints = new Map<string, THREE.Mesh>();
    for (const mesh of things) {
      const paint = paintOf(mesh);
      if (this.asked.has(paint) || paints.has(paint)) continue;
      paints.set(paint, mesh);
      for (const { uniforms, ...own } of [mesh.material].flat() as THREE.ShaderMaterial[])
        for (const value of [...Object.values(own), ...Object.values(uniforms ?? {}).map((u) => u.value)]) {
          const picture = value as THREE.Texture & { isRenderTargetTexture?: boolean; isFramebufferTexture?: boolean };
          if (picture?.isTexture && picture.image && !picture.isRenderTargetTexture && !picture.isFramebufferTexture) pictures.add(picture);
        }
    }
    for (const picture of pictures) {
      await this.rest('a picture handed over');
      renderer.initTexture(picture);
    }
    for (const [paint, mesh] of paints) {
      await this.rest('a shader asked for');
      // (One that fails is met again when it is drawn.)
      lend(() => this.asked.set(paint, renderer.compileAsync(mesh, camera, scene).catch(() => {})));
    }
  }

  /** What can be done for a part of the world while the others are still to be made. */
  async ahead(part: THREE.Object3D): Promise<void> {
    const things: THREE.Mesh[] = [];
    part.traverse((o) => void (isDrawn(o) && things.push(o as THREE.Mesh)));
    await this.askFor(things, this.any);
  }

  /** Some things drawn once, very small, whether they are to be seen or not; and their shadow with them. */
  private draw(some: THREE.Mesh[], camera: THREE.Camera): void {
    const { renderer, scene, pace } = this.world;
    pace.drawnOn = true;
    const back: Array<() => void> = [];
    for (const mesh of some as THREE.InstancedMesh[]) {
      const { visible, frustumCulled, count, onBeforeShadow, onAfterShadow } = mesh;
      for (let up = mesh.parent; up; up = up.parent) if (!up.visible) { const top = up; back.push(() => (top.visible = false)), (up.visible = true); }
      Object.assign(mesh, { visible: true, frustumCulled: false, onBeforeShadow: asksAnew, onAfterShadow() {} }, mesh.isInstancedMesh ? { count: Math.max(1, count) } : null);
      mesh.layers.enable(ALONE);
      back.push(() => {
        mesh.layers.disable(ALONE);
        // (A thing that lets itself be left out once it has been drawn keeps that.)
        Object.assign(mesh, { visible, frustumCulled: frustumCulled || mesh.frustumCulled, onBeforeShadow, onAfterShadow }, mesh.isInstancedMesh ? { count } : null);
      });
    }
    const { mask } = camera.layers;
    camera.layers.set(ALONE);
    // (Nothing of these throws a shadow: the shadow's own picture, a thousand dots a side, is not drawn again for them.)
    const { shadowMap } = renderer;
    shadowMap.autoUpdate = some.some((mesh) => mesh.castShadow);
    const small = SMALL * renderer.getPixelRatio();
    inCorner(renderer, small, small, () => renderer.render(scene, camera));
    shadowMap.autoUpdate = true;
    camera.layers.mask = mask;
    for (const put of back.reverse()) put();
  }

  /**
   * All that is left, once the whole world is made. What is given back is what need not be waited for: each call does one
   * piece of it, before the page's own picture is drawn, until it says that there is no more.
   */
  async all({ camera, car, evening, finish, between, late }: ReadyAsks): Promise<() => boolean> {
    const { renderer, scene, pace } = this.world;
    const meshes: THREE.Mesh[] = [];
    const lend = (then: () => void) => {
      const stood = car.parent;
      const { visible } = car;
      scene.add(car);
      car.visible = true;
      then();
      car.visible = visible;
      if (stood && stood !== scene) stood.add(car);
      else if (!stood) scene.remove(car);
    };
    // What is seen from the door goes first: the car, and whatever stands before the eye now.
    const ahead = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const seen = new Set<THREE.Mesh>();
    lend(() => {
      scene.updateMatrixWorld();
      const look = (o: THREE.Object3D, shown: boolean, ours: boolean): void => {
        shown &&= o.visible;
        ours ||= o === car;
        const mesh = o as THREE.InstancedMesh;
        if (isDrawn(o)) {
          meshes.push(mesh);
          if (ours || (shown && mesh.count !== 0 && (!mesh.frustumCulled || ahead.intersectsObject(mesh)))) seen.add(mesh);
        }
        for (const child of o.children) look(child, shown, ours);
      };
      look(scene, true, false);
    });
    meshes.sort((a, b) => +seen.has(b) - +seen.has(a));

    // ---- The pictures and the shaders. Most have been asked for already, part by part.
    await this.askFor(meshes, camera, lend);
    await Promise.all(this.asked.values());
    pace.fresh();

    // ---- Everything drawn once. (From here on the picture on the page is drawn on, so it has to be this page's turn:
    // `rest` is only over at the start of a frame, before the page has drawn its own.)
    scene.traverse((o) => void ((o as THREE.Light).isLight && o.layers.enable(ALONE)));
    if (pace.limited) await pace.rest();
    // One of each paint by itself, since it is the shader that takes long. Of the others only the shapes are new to the chip:
    // those go together, so many corners at a time. (Each by itself, two hundred times, was most of the time between
    // "Drive" and the road, for every one of them begins the picture and the shadow's picture anew.)
    const sets: THREE.Mesh[][] = [];
    let together: THREE.Mesh[] = [];
    let corners = 0;
    const first = new Set<string>();
    const known = new Set<THREE.BufferGeometry>();
    for (const mesh of meshes) {
      const paint = paintOf(mesh);
      if (!first.has(paint)) {
        first.add(paint);
        sets.push([mesh]);
        known.add(mesh.geometry);
        continue;
      }
      const more = known.has(mesh.geometry) ? 0 : (mesh.geometry.getAttribute('position')?.count ?? 0);
      known.add(mesh.geometry);
      // (What is seen and what is not do not go together: the one is waited for.)
      if (together.length && (corners + more > AT_ONCE || seen.has(together[0]) !== seen.has(mesh))) [together, corners] = [[], 0];
      if (!together.length) sets.push(together);
      together.push(mesh);
      corners += more;
    }
    const small = SMALL * renderer.getPixelRatio();
    const whole = (hour: number) => {
      pace.drawnOn = true;
      lend(() => evening(hour, () => inCorner(renderer, small, small, finish)));
    };
    /** Whether it is still a part of the world: on the road what is left behind is let go of. */
    const stands = (o: THREE.Object3D): boolean => o === scene || o === car || (!!o.parent && stands(o.parent));
    const later: Array<() => void> = [];
    for (const some of sets) {
      if (pace.wanted && !seen.has(some[0])) {
        later.push(() => {
          const still = some.filter(stands);
          if (still.length) lend(() => evening(0, () => this.draw(still, camera)));
        });
        continue;
      }
      await this.rest('a thing drawn once');
      lend(() => evening(0, () => this.draw(some, camera)));
    }
    if (between) {
      const mirror = () => lend(between);
      if (pace.wanted) later.push(mirror);
      else await this.rest('a mirror drawn once'), mirror();
    }
    for (const hour of [1, 0]) {
      // (By day it is drawn next in any case, for the view through the door, and the evening can wait until he has gone, if he goes by day.)
      if (pace.wanted && !(hour && late())) {
        if (hour) later.push(() => whole(hour));
        continue;
      }
      if (pace.limited) await pace.rest();
      pace.who = 'the whole picture drawn once';
      whole(hour);
    }
    void pace.due;
    this.asked.clear();
    return () => (later.shift()?.(), later.length > 0);
  }
}
