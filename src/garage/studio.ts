import * as THREE from 'three';
import { snapshot } from '../labs/house/standIns';

/**
 * Small pictures of the real car, for the shop: each thing that can be bolted on is shown by photographing it on the
 * car that would wear it, so there is nothing to draw and nothing to keep up to date, and another car brings its own.
 */
export interface Pose {
  /** Where the eye looks, in the car's own metres (nose -z, its right +x), and how many metres the picture is wide. */
  at: [number, number, number];
  wide: number;
  /** From where round the car: 0 is dead ahead of its nose, a quarter turn is its left side. And how far up, both in degrees. */
  round: number;
  up: number;
  /** How wide the lens is, degrees, if not the usual one: a very long one sees the car as a drawing does, without perspective. */
  lens?: number;
}

export class Studio {
  private scene = new THREE.Scene();
  private eye = new THREE.PerspectiveCamera(20, 1, 0.5, 80);

  constructor(private renderer: THREE.WebGLRenderer) {
    this.scene.add(new THREE.HemisphereLight(0xf4f2ee, 0x8a7a6a, 1.9));
    const sun = new THREE.DirectionalLight(0xfff2dc, 2.2);
    sun.position.set(-4, 9, -6);
    this.scene.add(sun, sun.target);
  }

  /**
   * Its shaders, made beside the page: the studio's light is another than the room's, so the car needs all of its shaders a
   * second time here. Taken unasked, the first photograph stood in the way of the garage's own first picture.
   */
  async ready(car: THREE.Object3D): Promise<void> {
    const { renderer } = this;
    const was = renderer.toneMapping;
    // (As `snapshot` draws.)
    renderer.toneMapping = THREE.NoToneMapping;
    const made = renderer.compileAsync(car, this.eye, this.scene);
    renderer.toneMapping = was;
    await made;
  }

  /** The car is borrowed for the picture and put back where it was. */
  shoot(car: THREE.Object3D, pose: Pose, width: number, height: number, paper: THREE.ColorRepresentation = 0xe3d3ae): HTMLCanvasElement {
    const was = { parent: car.parent, at: car.position.clone(), turn: car.rotation.clone() };
    this.scene.background = new THREE.Color(paper);
    this.scene.add(car);
    car.position.set(0, 0, 0);
    car.rotation.set(0, 0, 0);
    const { eye } = this;
    eye.fov = pose.lens ?? 20;
    eye.aspect = width / height;
    eye.updateProjectionMatrix();
    const far = pose.wide / 2 / Math.tan(THREE.MathUtils.degToRad(eye.fov / 2)) / eye.aspect;
    const [round, up] = [THREE.MathUtils.degToRad(pose.round), THREE.MathUtils.degToRad(pose.up)];
    const at = new THREE.Vector3(...pose.at);
    eye.position.set(at.x - Math.sin(round) * Math.cos(up) * far, at.y + Math.sin(up) * far, at.z - Math.cos(round) * Math.cos(up) * far);
    eye.lookAt(at);
    eye.updateMatrixWorld();
    const picture = snapshot(this.renderer, this.scene, eye, width, height);
    was.parent?.add(car);
    car.position.copy(was.at);
    car.rotation.copy(was.turn);
    return picture;
  }
}

/** A renderer of its own, for looking at shapes without the garage. */
export const testRenderer = (): THREE.WebGLRenderer => new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
