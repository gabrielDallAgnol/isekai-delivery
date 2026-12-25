import * as THREE from 'three';
import { addDaylight, TOWARD_SUN, type Daylight } from '../../look/daylight';
import { toonMaterial } from '../../look/toon';
import { buildDoor, cutLeaves, doorInPicture, doorOnWall, doorOutline, openDoor, type BuiltDoor, type Door, type DoorNumbers, type Leaves } from './door';
import { pictureTexture, type Picture } from './pictures';
import { paperNote } from './shell';

/**
 * The painted scene: one whole picture of a place, seen by a camera that never moves, with the real car driving on
 * ground that is not drawn at all. The picture is a backdrop; under it lies flat, unseen ground that takes only the
 * car's shadow. The car looks as if it stands in the picture when the unseen camera is where the painter's eye was:
 * as high, tilted as far down, seeing as wide. Those three numbers are the fit, and the prompt asks for them.
 *
 * The camera stands over the origin and looks toward -z; the road in the picture crosses from left to right.
 *
 * A scene may have a door in the wall it looks at (door.ts): the car can then drive through it, out of this picture
 * and into another (rooms.ts). A scene is either out of doors, in the game's daylight, or indoors, where the picture
 * is shown as it is by day but the car stands in a room's dim light.
 */

export interface Fit {
  /** The eye's height above the ground, metres. */
  height: number;
  /** How far the eye looks down from level, degrees. */
  pitch: number;
  /** How much the whole picture sees from top to bottom, degrees. */
  fov: number;
}

/** What the scene's prompt asks for: an eye 5 m up, the horizon a fifth of the way down the picture, a normal lens. */
export const FIT_ASKED: Fit = { height: 5, pitch: 12.3, fov: 40 };
/** Where the prompt puts the road, in metres in front of the eye's foot: its near edge and its far edge. */
export const ROAD = { near: 9.5, far: 14.5 };
/** The picture's shape when none is drawn. */
const WIDE = 16 / 9;
const DEEP = 900;

/** The way to the light that comes in at a door, seen from inside the room: from beyond the door, over it, a little to the right. */
const TOWARD_DOOR_LIGHT = new THREE.Vector3(0.3, 0.6, -0.8).normalize();

/**
 * The light of a room: dim and warm, with daylight coming in at the door the eye looks toward. The car is lit from
 * behind as it comes in and throws a soft shadow toward the eye. Much dimmer than the day: a car that has driven
 * indoors must not glow as if it still stood in the sun.
 */
function addRoomLight(scene: THREE.Scene, mapSize: number): Daylight {
  scene.add(new THREE.HemisphereLight(0xead9bb, 0x3b2c21, 0.62));
  const sun = new THREE.DirectionalLight(0xfff0d6, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mapSize, mapSize);
  const eye = sun.shadow.camera;
  eye.near = 1;
  eye.far = 70;
  eye.left = eye.bottom = -9;
  eye.right = eye.top = 9;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  // (A wide, blurred edge: light that has come through a doorway and off a floor, not the sun itself.)
  sun.shadow.radius = 7;
  scene.add(sun, sun.target);
  const follow = (x: number, z: number) => {
    sun.target.position.set(x, 0, z);
    sun.position.copy(sun.target.position).addScaledVector(TOWARD_DOOR_LIGHT, 34);
    sun.target.updateMatrixWorld();
  };
  follow(0, 0);
  return { sun, follow };
}

/**
 * What the daylight makes of a flat picture that faces the sun: the colour the yard's picture is multiplied by when it
 * is shown. An indoor picture is multiplied by the same, so both are developed alike whatever lamps the room has.
 * (Read off the daylight itself, so it stays true if the daylight is changed.)
 */
export function byDay(): THREE.Color {
  const probe = new THREE.Scene();
  addDaylight(probe, 1, 16);
  const lit = new THREE.Color(0, 0, 0);
  for (const light of probe.children) {
    if (light instanceof THREE.HemisphereLight) lit.add(light.groundColor.clone().lerp(light.color, 0.5 + 0.5 * TOWARD_SUN.y).multiplyScalar(light.intensity / Math.PI));
    else if (light instanceof THREE.DirectionalLight) lit.add(light.color.clone().multiplyScalar(light.intensity / Math.PI));
  }
  return lit;
}

export class PaintedScene {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, WIDE, 0.5, 2000);
  readonly daylight: Daylight;
  /** Lines on the unseen ground, to fit it to the picture: a grid, the road's two edges in a warmer colour, the door. */
  readonly grid = new THREE.Group();
  fit: Fit = { ...FIT_ASKED };
  /** The door in the wall the picture looks at, in this scene's metres; null when the picture has none that is known. */
  door: Door | null = null;
  private back: THREE.Mesh;
  private aspect = WIDE;
  private view = WIDE;
  /** Where the door is: as shares of the picture (measured on a drawn one), or in metres (a picture made in code). */
  private doorAt: DoorNumbers | Door | null = null;
  private doorParts: BuiltDoor | null = null;
  /** The door's leaves as the painter drew them, cut from the picture; and how far they have slid open, 0 to 1. */
  private leaves: Leaves | null = null;
  private slid = 0;
  private doorLines: THREE.LineSegments;
  private black: THREE.Mesh;

  /**
   * @param shadowSize the shadow map's side in pixels
   * @param indoors a room: the car in a room's dim light, the picture shown as by day
   */
  constructor(
    shadowSize: number,
    readonly indoors = false
  ) {
    this.daylight = indoors ? addRoomLight(this.scene, Math.min(1024, shadowSize)) : addDaylight(this.scene, 16, shadowSize);
    this.scene.add(this.camera);
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
    this.back.position.z = -DEEP;
    this.back.frustumCulled = false;
    this.camera.add(this.back);
    this.back.renderOrder = -10;

    // A black sheet right in front of the eye, clear until the scene is faded out.
    this.black = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
    this.black.position.z = -1;
    this.black.renderOrder = 60;
    this.black.frustumCulled = false;
    this.black.visible = false;
    this.camera.add(this.black);

    // The unseen ground: nothing of it is drawn but the shadows that fall on it.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial(indoors ? { color: 0x140d0a, opacity: 0.42 } : { color: 0x1d1830, opacity: 0.34 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const lines = (points: number[], colour: number, opacity: number) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      const mesh = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity, depthTest: false }));
      mesh.renderOrder = 5;
      mesh.frustumCulled = false;
      return mesh;
    };
    const mesh: number[] = [];
    if (indoors) {
      // (A room is small: a line every metre.)
      for (let z = 1; z <= 24; z++) mesh.push(-12, 0.02, -z, 12, 0.02, -z);
      for (let x = -12; x <= 12; x++) mesh.push(x, 0.02, -1, x, 0.02, -24);
    } else {
      for (let z = 5; z <= 80; z += 5) mesh.push(-60, 0.02, -z, 60, 0.02, -z);
      for (let x = -60; x <= 60; x += 5) mesh.push(x, 0.02, -5, x, 0.02, -80);
    }
    this.grid.add(lines(mesh, 0xffffff, 0.35));
    if (!indoors) this.grid.add(lines([-60, 0.03, -ROAD.near, 60, 0.03, -ROAD.near, -60, 0.03, -ROAD.far, 60, 0.03, -ROAD.far], 0xffb347, 0.95));
    this.doorLines = lines([], 0x6fe0ff, 0.95);
    this.grid.add(this.doorLines);
    this.grid.visible = false;
    this.scene.add(this.grid);
    this.setPicture(undefined);
    this.apply();
  }

  /**
   * Show a picture. `door` says where its door is: four shares of the picture (measured on a drawn one), or the door
   * itself in metres (a picture made in code knows its own); with neither, the scene has no door.
   */
  setPicture(scene: Picture | undefined, door: DoorNumbers | Door | null = null): void {
    let canvas = scene?.canvas ?? paperNote([this.indoors ? 'inside.png' : 'scene.png', 'not drawn yet', 'the car stands where the picture would be'], 1920, 1080);
    this.aspect = canvas.width / canvas.height;
    this.doorAt = scene ? door : null;
    // Out of doors the picture shows the door shut. Its leaves are cut out, to be hung in the opening and slid apart
    // when the car comes; under them the picture is given an open doorway. A room's picture is drawn with its doorway
    // open already.
    this.leaves = null;
    this.dropDoor();
    if (this.doorAt && !this.indoors) {
      const marks = 'z' in this.doorAt ? doorInPicture(this.doorAt, this.fit, this.aspect) : this.doorAt;
      this.leaves = cutLeaves(canvas, marks);
      canvas = openDoor(canvas, marks);
    }
    const old = this.back.material as THREE.Material & { map?: THREE.Texture | null };
    old.map?.dispose();
    old.dispose();
    // The backdrop is lit like a wall that faces the sun, so the picture is developed exactly as the painted shell's
    // walls are and the three ways of showing the house can be compared like for like. Indoors the lamps are the
    // room's, so the picture is given the day's light as a plain number instead.
    const backdrop = this.indoors ? new THREE.MeshBasicMaterial({ map: pictureTexture(canvas), color: byDay() }) : toonMaterial({ map: pictureTexture(canvas), facing: TOWARD_SUN });
    backdrop.depthTest = backdrop.depthWrite = false;
    backdrop.fog = false;
    this.back.material = backdrop;
    this.apply();
  }

  setFit(fit: Partial<Fit>): void {
    Object.assign(this.fit, fit);
    this.apply();
  }

  /** The picture as it hangs behind everything, for a scene that takes pieces out of it (the garage's roller door). */
  get backdrop(): THREE.Texture | null {
    return (this.back.material as THREE.Material & { map?: THREE.Texture | null }).map ?? null;
  }

  /**
   * Show only part of the picture: a window on it, in shares of its width and height (left, top, width, height), which
   * fills the page. The eye does not move, so the car still stands where the painter put the ground: this is cropping
   * the picture, not turning the head. It may run past the picture's edges, if something covers the page there. Null
   * goes back to showing as much of the picture as the page holds.
   */
  look(at: { u: number; v: number; w: number; h: number } | null): void {
    this.window = at;
    this.apply();
  }
  private window: { u: number; v: number; w: number; h: number } | null = null;

  /** The page's shape, width over height. */
  resize(view: number): void {
    this.view = view;
    this.apply();
  }

  /** Fade the whole scene toward black: 0 is clear, 1 is black. */
  set veil(amount: number) {
    const paint = this.black.material as THREE.MeshBasicMaterial;
    paint.opacity = Math.min(1, Math.max(0, amount));
    this.black.visible = paint.opacity > 0.001;
  }
  get veil(): number {
    return (this.black.material as THREE.MeshBasicMaterial).opacity;
  }

  private apply(): void {
    const half = Math.tan(THREE.MathUtils.degToRad(this.fit.fov) / 2);
    // The picture always covers the page. On a page wider than the picture its top and bottom are lost; on a narrower
    // one its sides are. Either way the eye is the same eye, so the ground still lies where the picture says.
    const tall = this.view >= this.aspect ? (half * this.aspect) / this.view : half;
    this.camera.fov = THREE.MathUtils.radToDeg(Math.atan(tall)) * 2;
    this.camera.aspect = this.view;
    this.camera.position.set(0, this.fit.height, 0);
    this.camera.rotation.set(-THREE.MathUtils.degToRad(this.fit.pitch), 0, 0);
    if (this.window) {
      const { u, v, w, h } = this.window;
      this.camera.fov = this.fit.fov;
      this.camera.aspect = this.aspect;
      this.camera.setViewOffset(1000 * this.aspect, 1000, u * 1000 * this.aspect, v * 1000, w * 1000 * this.aspect, h * 1000);
    } else if (this.camera.view) this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.back.scale.set(2 * DEEP * half * this.aspect, 2 * DEEP * half, 1);
    this.placeDoor();
  }

  /**
   * Slide the door's leaves: 0 is shut, as the picture was painted; 1 is open. (Only a door seen from outside has
   * leaves; a room's doorway is painted open.)
   */
  set doorOpen(open: number) {
    this.slid = Math.min(1, Math.max(0, open));
    this.doorParts?.slide(this.slid);
  }
  get doorOpen(): number {
    return this.slid;
  }

  private dropDoor(): void {
    this.door = null;
    this.doorLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    if (!this.doorParts) return;
    this.scene.remove(this.doorParts.group);
    this.doorParts.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      const paint = mesh.material as THREE.Material & { map?: THREE.Texture | null };
      paint.map?.dispose();
      paint.dispose();
    });
    this.doorParts = null;
  }

  /** The door follows the fit: the same marks on the picture are another place on the ground when the eye moves. */
  private placeDoor(): void {
    const door = !this.doorAt ? null : 'z' in this.doorAt ? this.doorAt : doorOnWall(this.doorAt, this.fit, this.aspect);
    const same = door && this.door && door.z === this.door.z && door.left === this.door.left && door.right === this.door.right && door.top === this.door.top;
    if (same || (!door && !this.door)) return;
    this.dropDoor();
    this.door = door;
    if (door) {
      this.doorParts = buildDoor(door, !this.indoors, TOWARD_SUN, this.leaves);
      this.doorParts.slide(this.slid);
      this.scene.add(this.doorParts.group);
      this.doorLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(doorOutline(door), 3));
    }
  }

  /** How far to each side of the middle the page shows the ground at this distance in front of the eye's foot. */
  halfWidthAt(distance: number): number {
    const pitch = THREE.MathUtils.degToRad(this.fit.pitch);
    const depth = this.fit.height * Math.sin(pitch) + distance * Math.cos(pitch);
    return depth * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.view;
  }
}
