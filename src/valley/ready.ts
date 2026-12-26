import * as THREE from 'three';
import type { Pace } from './pace';

/**
 * Everything of a world handed to the graphics chip before it is first seen: its pictures, its shaders, its shapes. Each
 * of these stops the page when it is met for the first time, on a phone for a tenth of a second or more. Here each is met
 * by itself, or with a few others that have nothing new about them but their shapes, and between two the page may draw.
 */
export interface ReadyAsks {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** The car may stand in another scene meanwhile: it is borrowed for a moment, and put back. */
  car: THREE.Object3D;
  pace: Pace;
  /** Do this at an hour (0 the day, 1 the evening), and put the hour back. */
  evening(hour: number, then: () => void): void;
  /** Draw the world as the page does, with all that is laid over the picture. */
  finish(): void;
  /** Once everything has been drawn: whatever could only be made after that. */
  between?(): void;
  /** Something else than the page that the world will be drawn on: shaders are made for the one or for the other. */
  other?: THREE.WebGLRenderTarget;
}

/** The layer on which the one thing is that is being drawn now. */
const ALONE = 31;
/** So many corners of shapes are handed over in one go: about two megabytes. */
const AT_ONCE = 40000;
/** How large it is drawn, in the page's points: it only has to be drawn at all. */
const SMALL = 48;

type Asks = Pick<ReadyAsks, 'renderer' | 'scene' | 'pace' | 'other'> & { camera: THREE.Camera };
const isDrawn = (o: THREE.Object3D) => (o as THREE.Mesh).isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints;

/**
 * The pictures and the shaders of some things of a world, asked for and not waited for: they are made beside the page. Done
 * for each part of a world as soon as there is one, the chip has begun long before the last part is made. What was asked
 * for once costs next to nothing the second time.
 */
export async function askFor(things: Iterable<THREE.Mesh>, { renderer, scene, camera, pace, other }: Asks, lend = (then: () => void) => then(), lent = (_: THREE.Object3D) => false): Promise<Array<Promise<unknown>>> {
  const rest = async (who: string) => {
    if (pace.due) await pace.rest();
    pace.who = who;
  };
  const pictures = new Set<THREE.Texture>();
  const paints = new Map<string, THREE.Mesh>();
  for (const mesh of things)
    for (const paint of [mesh.material].flat() as THREE.Material[]) {
      const { uniforms } = paint as THREE.ShaderMaterial;
      for (const value of [...Object.values(paint), ...Object.values(uniforms ?? {}).map((u) => u.value)]) {
        const picture = value as THREE.Texture & { isRenderTargetTexture?: boolean; isFramebufferTexture?: boolean };
        if (picture?.isTexture && picture.image && !picture.isRenderTargetTexture && !picture.isFramebufferTexture) pictures.add(picture);
      }
      paints.set([paint.uuid, (mesh as THREE.InstancedMesh).isInstancedMesh, mesh.receiveShadow, Object.keys(mesh.geometry.attributes)].join(), mesh);
    }
  for (const picture of pictures) {
    await rest('a picture handed over');
    renderer.initTexture(picture);
  }
  const coming: Array<Promise<unknown>> = [];
  for (const mesh of paints.values()) {
    await rest('a shader asked for');
    lend(() => coming.push(renderer.compileAsync(mesh, camera, scene)));
    if (!other || lent(mesh)) continue;
    await rest('a shader asked for');
    renderer.setRenderTarget(other);
    coming.push(renderer.compileAsync(mesh, camera, scene));
    renderer.setRenderTarget(null);
  }
  return coming;
}
/** The same for a part of a world. (Whether its shaders are there yet is asked in the end, by makeReady.) */
export const askAhead = async (part: THREE.Object3D, asks: Asks): Promise<void> => {
  const things: THREE.Mesh[] = [];
  part.traverse((o) => void (isDrawn(o) && things.push(o as THREE.Mesh)));
  // (One that fails is met again when it is drawn.)
  for (const each of await askFor(things, asks)) each.catch(() => {});
};

export async function makeReady({ renderer, scene, camera, car, pace, evening, finish, between, other }: ReadyAsks): Promise<void> {
  const rest = async (who: string) => {
    if (pace.due) await pace.rest();
    pace.who = who;
  };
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
  lend(() => scene.traverse((o) => void (isDrawn(o) && meshes.push(o as THREE.Mesh))));

  // ---- The pictures and the shaders. Most have been asked for already, part by part.
  const coming = await askFor(meshes, { renderer, scene, camera, pace, other }, lend, (mesh) => mesh.parent === car || !!car.getObjectById(mesh.id));
  await Promise.all(coming);
  pace.fresh();

  // ---- Everything drawn once, its shadow with it. (From here on the picture on the page is drawn on, so it has to
  // be this page's turn: `rest` is only over at the start of a frame, before the page has drawn its own.)
  scene.traverse((o) => void ((o as THREE.Light).isLight && o.layers.enable(ALONE)));
  const view = new THREE.Vector4();
  const cut = new THREE.Vector4();
  const inCorner = (then: () => void) => {
    renderer.getViewport(view);
    renderer.getScissor(cut);
    const was = renderer.getScissorTest();
    renderer.setViewport(0, 0, SMALL, SMALL);
    renderer.setScissor(0, 0, SMALL, SMALL);
    renderer.setScissorTest(true);
    then();
    renderer.setViewport(view);
    renderer.setScissor(cut);
    renderer.setScissorTest(was);
  };
  // (Three draws most shadows with one paint for all, turns it to the side that each thing needs, and does not notice that
  // another side is another shader: whatever came before had to do. The right one was then made on the road, for the car's
  // own shadow, in the first picture after the door. Told that the paint is new, it looks.)
  const asksAnew: THREE.Object3D['onBeforeShadow'] = (_renderer, _object, _camera, _sun, _shape, paint) => void (paint.needsUpdate = true);
  const drawn = (some: THREE.Mesh[]) => {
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
    renderer.render(scene, camera);
    shadowMap.autoUpdate = true;
    camera.layers.mask = mask;
    for (const put of back.reverse()) put();
  };
  if (pace.limited) await pace.rest();
  // One of each paint by itself, since it is the shader that takes long. Of the others only the shapes are new to the chip:
  // those go together, so many corners at a time. (Each by itself, two hundred times, was most of the time between
  // "Drive" and the road, for every one of them begins the picture and the shadow's picture anew.)
  const first = new Set<string>();
  const sets: THREE.Mesh[][] = [];
  let together: THREE.Mesh[] = [];
  let corners = 0;
  const known = new Set<THREE.BufferGeometry>();
  for (const mesh of meshes) {
    const paint = [[mesh.material].flat().map((m) => m.uuid), (mesh as THREE.InstancedMesh).isInstancedMesh, mesh.receiveShadow, mesh.castShadow, Object.keys(mesh.geometry.attributes)].join();
    if (!first.has(paint)) {
      first.add(paint);
      sets.push([mesh]);
      known.add(mesh.geometry);
      continue;
    }
    const more = known.has(mesh.geometry) ? 0 : (mesh.geometry.getAttribute('position')?.count ?? 0);
    known.add(mesh.geometry);
    if (together.length && corners + more > AT_ONCE) [together, corners] = [[], 0];
    if (!together.length) sets.push(together);
    together.push(mesh);
    corners += more;
  }
  for (const some of sets) {
    await rest('a thing drawn once');
    lend(() => evening(0, () => inCorner(() => drawn(some))));
  }
  if (between) {
    await rest('a mirror drawn once');
    lend(between);
  }
  for (const hour of [1, 0]) {
    if (pace.limited) await pace.rest();
    pace.who = 'the whole picture drawn once';
    lend(() => evening(hour, () => inCorner(finish)));
  }
  void pace.due;
}
