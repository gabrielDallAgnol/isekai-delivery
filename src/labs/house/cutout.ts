import * as THREE from 'three';
import { toonMaterial } from '../../look/toon';
import { pictureTexture, type Picture } from './pictures';
import { paperNote } from './shell';

/**
 * The cut-out: the whole house as one flat picture standing on the ground. It is lit as if all of it faced the sun, so
 * it keeps the light it was drawn with; it throws a shadow of its own outline and takes the shadows of other things.
 *
 * It stands on the origin and faces +z. Seen from behind it shows the same picture the wrong way round: that is the
 * cardboard this test is here to judge, so it is not hidden.
 */
export interface Cutout {
  mesh: THREE.Mesh;
  /** Its width on the ground, for keeping the car out. */
  width: number;
}

export function buildCutout(picture: Picture | undefined, height: number, towardSun: THREE.Vector3): Cutout {
  const canvas = picture?.canvas ?? paperNote(['cutout.png', 'not drawn yet'], 1024, 768);
  const aspect = canvas.width / canvas.height;
  const map = pictureTexture(canvas);
  // A little of the sun's own lift, so the card is as bright as a lit wall of the shell and not as a roof at noon.
  const facing = towardSun.clone().setY(towardSun.y * 0.6).normalize();
  const material = toonMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, facing });
  const geometry = new THREE.PlaneGeometry(height * aspect, height);
  geometry.translate(0, height / 2, 0);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'house_cutout';
  // It throws a shadow and takes none. Turned from the sun it would fall into its own: the lookup is pushed along
  // the card's own normal, which is then the wrong way, and edge on to the sun no push is enough.
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  // The shadow is the picture's outline, not the card's rectangle.
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
  return { mesh, width: height * aspect };
}
