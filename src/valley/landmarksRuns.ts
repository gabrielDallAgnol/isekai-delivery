import * as THREE from 'three';

/**
 * What of a group of landmarks is drawn. Things that stand near each other are one shape and one thing to draw
 * (landmarks.ts), and a square of ground with a bridge at its one end and a gate at its other was drawn whole whenever a
 * corner of it was in the view, and whole again for the shadows, which reach only 34 m round the car on a phone.
 *
 * So each thing of a group is one run of its list, with the room it takes up. For the picture the run is drawn from the
 * first thing to the last that is in the view and is not behind a row of houses; for the shadows from the first to the
 * last that the sun's picture reaches. It is one thing to draw still, and what lies between two that are seen goes with them.
 */
export interface Run {
  /** Where in the list it is. */
  from: number;
  count: number;
  /** The room it takes up. */
  box: THREE.Box3;
  /** Houses stand before all of it. */
  hidden: boolean;
}

/** What can be seen in the picture that is being drawn: worked out once for each. */
const seen = { picture: -1, camera: null as THREE.Camera | null, frustum: new THREE.Frustum(), by: new THREE.Matrix4() };

export function drawRuns(mesh: THREE.Mesh, runs: Run[]): void {
  const was = { start: 0, count: 0 };
  /** (With less than nothing in it, a run is not even asked for.) */
  const only = (geometry: THREE.BufferGeometry, wanted: (run: Run) => boolean) => {
    Object.assign(was, geometry.drawRange);
    let [from, to] = [0, -1];
    for (const run of runs) {
      if (!run.count || !wanted(run)) continue;
      if (to < 0) from = run.from;
      to = run.from + run.count;
    }
    geometry.setDrawRange(from, to < 0 ? -1 : to - from);
  };
  const back = (geometry: THREE.BufferGeometry) => geometry.setDrawRange(was.start, was.count);

  mesh.onBeforeRender = (renderer, _scene, camera, geometry) => {
    // (All of it is wanted when it is handed to the graphics chip: ready.ts.)
    if (!mesh.frustumCulled) return void Object.assign(was, geometry.drawRange);
    if (seen.picture !== renderer.info.render.frame || seen.camera !== camera) {
      (seen.picture = renderer.info.render.frame), (seen.camera = camera);
      seen.frustum.setFromProjectionMatrix(seen.by.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    }
    only(geometry, ({ box, hidden }) => !hidden && seen.frustum.intersectsBox(box));
  };
  mesh.onAfterRender = (_renderer, _scene, _camera, geometry) => back(geometry);

  // (A thing behind a row of houses throws its shadow all the same: it may be higher than they are.)
  mesh.onBeforeShadow = (_renderer, _object, _camera, sun, geometry) => {
    const { right, top, matrixWorldInverse } = sun as THREE.OrthographicCamera;
    const e = matrixWorldInverse.elements;
    only(geometry, ({ box: { min, max } }) => {
      const [x, y, z] = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2];
      const [w, h, d] = [(max.x - min.x) / 2, (max.y - min.y) / 2, (max.z - min.z) / 2];
      return (
        Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) < right + Math.abs(e[0]) * w + Math.abs(e[4]) * h + Math.abs(e[8]) * d &&
        Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) < top + Math.abs(e[1]) * w + Math.abs(e[5]) * h + Math.abs(e[9]) * d
      );
    });
  };
  mesh.onAfterShadow = (_renderer, _object, _camera, _sun, geometry) => back(geometry);
}
