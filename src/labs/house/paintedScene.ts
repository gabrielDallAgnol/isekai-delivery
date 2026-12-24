import * as THREE from 'three';
import { addDaylight, TOWARD_SUN, type Daylight } from '../../look/daylight';
import { toonMaterial } from '../../look/toon';
import { pictureTexture, type Picture } from './pictures';
import { paperNote } from './shell';

/**
 * The painted scene: one whole picture of a place, seen by a camera that never moves, with the real car driving on
 * ground that is not drawn at all. The picture is a backdrop; under it lies flat, unseen ground that takes only the
 * car's shadow. The car looks as if it stands in the picture when the unseen camera is where the painter's eye was:
 * as high, tilted as far down, seeing as wide. Those three numbers are the fit, and the prompt asks for them.
 *
 * The camera stands over the origin and looks toward -z; the road in the picture crosses from left to right.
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

export class PaintedScene {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(40, WIDE, 0.5, 2000);
  readonly daylight: Daylight;
  /** Lines on the unseen ground, to fit it to the picture: a 5 m grid, and the road's two edges in a warmer colour. */
  readonly grid = new THREE.Group();
  fit: Fit = { ...FIT_ASKED };
  private back: THREE.Mesh;
  private aspect = WIDE;
  private view = WIDE;

  constructor(shadowSize: number) {
    this.daylight = addDaylight(this.scene, 16, shadowSize);
    this.scene.add(this.camera);
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
    this.back.position.z = -DEEP;
    this.back.frustumCulled = false;
    this.camera.add(this.back);
    this.back.renderOrder = -10;

    // The unseen ground: nothing of it is drawn but the shadows that fall on it.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ color: 0x1d1830, opacity: 0.34 }));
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
    for (let z = 5; z <= 80; z += 5) mesh.push(-60, 0.02, -z, 60, 0.02, -z);
    for (let x = -60; x <= 60; x += 5) mesh.push(x, 0.02, -5, x, 0.02, -80);
    this.grid.add(lines(mesh, 0xffffff, 0.35));
    this.grid.add(lines([-60, 0.03, -ROAD.near, 60, 0.03, -ROAD.near, -60, 0.03, -ROAD.far, 60, 0.03, -ROAD.far], 0xffb347, 0.95));
    this.grid.visible = false;
    this.scene.add(this.grid);
    this.setPicture(undefined);
    this.apply();
  }

  setPicture(scene: Picture | undefined): void {
    const canvas = scene?.canvas ?? paperNote(['scene.png', 'not drawn yet', 'the car stands where the picture would be'], 1920, 1080);
    this.aspect = canvas.width / canvas.height;
    const old = this.back.material as THREE.Material & { map?: THREE.Texture | null };
    old.map?.dispose();
    old.dispose();
    // The backdrop is lit like a wall that faces the sun, so the picture is developed exactly as the painted shell's
    // walls are and the three ways of showing the house can be compared like for like.
    const backdrop = toonMaterial({ map: pictureTexture(canvas), facing: TOWARD_SUN });
    backdrop.depthTest = backdrop.depthWrite = false;
    backdrop.fog = false;
    this.back.material = backdrop;
    this.apply();
  }

  setFit(fit: Partial<Fit>): void {
    Object.assign(this.fit, fit);
    this.apply();
  }

  /** The page's shape, width over height. */
  resize(view: number): void {
    this.view = view;
    this.apply();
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
    this.camera.updateProjectionMatrix();
    this.back.scale.set(2 * DEEP * half * this.aspect, 2 * DEEP * half, 1);
  }

  /** How far to each side of the middle the page shows the ground at this distance in front of the eye's foot. */
  halfWidthAt(distance: number): number {
    const pitch = THREE.MathUtils.degToRad(this.fit.pitch);
    const depth = this.fit.height * Math.sin(pitch) + distance * Math.cos(pitch);
    return depth * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.view;
  }
}
