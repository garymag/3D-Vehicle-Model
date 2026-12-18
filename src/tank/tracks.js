import * as THREE from 'three';
import {
  createBeveledPlate,
  createPerforatedPlate,
} from '../utils/geometryHelpers.js';
import {
  TRACK_X,
  ROADWHEEL_ZS,
  ROADWHEEL_Y,
  ROADWHEEL_R,
  IDLER_Z,
  IDLER_Y,
  IDLER_R,
  SPROCKET_Z,
  SPROCKET_Y,
  SPROCKET_R,
  ROLLER_ZS,
  ROLLER_Y,
  ROLLER_R,
} from './suspension.js';

/**
 * Generates a closed tangent-arc spline around the idler, 7 roadwheels,
 * rear drive sprocket, and 2 return rollers (with realistic top catenary sag).
 */
function buildTrackSpline() {
  const halfThick = 0.022;
  const pts = [];

  const rIdler = IDLER_R + halfThick;
  for (let i = 0; i <= 8; i++) {
    const ang = THREE.MathUtils.lerp(Math.PI * 0.48, -Math.PI * 0.68, i / 8);
    pts.push(new THREE.Vector3(0, IDLER_Y + Math.sin(ang) * rIdler, IDLER_Z + Math.cos(ang) * rIdler));
  }

  const rWheel = ROADWHEEL_R + halfThick;
  pts.push(new THREE.Vector3(0, ROADWHEEL_Y - rWheel * 0.92, ROADWHEEL_ZS[0] + 0.14));
  for (const wz of ROADWHEEL_ZS) {
    pts.push(new THREE.Vector3(0, ROADWHEEL_Y - rWheel, wz));
  }
  pts.push(new THREE.Vector3(0, ROADWHEEL_Y - rWheel * 0.92, ROADWHEEL_ZS[6] - 0.16));

  const rSprocket = SPROCKET_R + halfThick;
  for (let i = 0; i <= 8; i++) {
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.65, -Math.PI * 1.48, i / 8);
    pts.push(
      new THREE.Vector3(
        0,
        SPROCKET_Y + Math.sin(ang) * rSprocket,
        SPROCKET_Z + Math.cos(ang) * rSprocket
      )
    );
  }

  const topY = ROLLER_Y + ROLLER_R + halfThick;
  pts.push(new THREE.Vector3(0, topY - 0.022, (SPROCKET_Z + ROLLER_ZS[1]) * 0.5));
  pts.push(new THREE.Vector3(0, topY, ROLLER_ZS[1]));
  pts.push(new THREE.Vector3(0, topY - 0.024, (ROLLER_ZS[1] + ROLLER_ZS[0]) * 0.5));
  pts.push(new THREE.Vector3(0, topY, ROLLER_ZS[0]));
  pts.push(new THREE.Vector3(0, topY - 0.022, (ROLLER_ZS[0] + IDLER_Z) * 0.5));

  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);
}

/**
 * Builds museum-grade animated T158LL double-pin live tracks (86 links/side = 172 total):
 * - Binocular twin-barrel steel track shoes
 * - Twin beveled octagonal outer rubber road pads + inner wheel cushion pads
 * - Perforated hollow forged center guide horns
 * - Wedge-profiled outer/inner end connectors + center pin clamps
 */
export function createTracksAssembly(materials) {
  const root = new THREE.Group();
  root.name = 'TracksAssembly';

  const { gunmetalMat, rubberMat, darkIronMat } = materials;

  const LINKS_PER_SIDE = 86;
  const spline = buildTrackSpline();
  const loopLength = spline.getLength();

  // 1. Binocular double-barrel T158 steel shoe profile in (Z, Y) extruded across X (0.605m)
  const shoeGeo = createBeveledPlate(
    [
      [-0.068, -0.012],
      [-0.022, -0.012],
      [-0.012, -0.006],
      [0.012, -0.006],
      [0.022, -0.012],
      [0.068, -0.012],
      [0.072, 0.004],
      [0.064, 0.012],
      [0.018, 0.012],
      [0.010, 0.006],
      [-0.010, 0.006],
      [-0.018, 0.012],
      [-0.064, 0.012],
      [-0.072, 0.004],
    ],
    0.605,
    0.003,
    0.003
  );
  shoeGeo.rotateY(Math.PI * 0.5);

  // 2. Beveled octagonal replaceable rubber road pad (in XZ, extruded in Y)
  const roadPadGeo = createBeveledPlate(
    [
      [-0.105, -0.056],
      [0.105, -0.056],
      [0.125, -0.036],
      [0.125, 0.036],
      [0.105, 0.056],
      [-0.105, 0.056],
      [-0.125, 0.036],
      [-0.125, -0.036],
    ],
    0.018,
    0.004,
    0.004
  );
  roadPadGeo.rotateX(Math.PI * 0.5);

  // 3. Inner roadwheel-contact rubber cushion pad
  const innerPadGeo = new THREE.BoxGeometry(0.22, 0.009, 0.112);

  // 4. Perforated hollow forged T158 center guide horn (trapezoidal tooth with triangular hole)
  // Built in (Z, -Y) so tip points inward (-Y) between dual roadwheels
  const hornGeo = createPerforatedPlate(
    [
      [-0.044, 0.0],
      [0.044, 0.0],
      [0.019, -0.092],
      [-0.019, -0.092],
    ],
    [
      [
        [-0.020, -0.018],
        [0.020, -0.018],
        [0.0, -0.064],
      ],
    ],
    0.028,
    0.003,
    0.003
  );
  hornGeo.rotateY(Math.PI * 0.5);

  // 5. Wedge-profiled end connector & center pin clamp
  const endConnGeo = createBeveledPlate(
    [
      [-0.026, -0.016],
      [0.026, -0.016],
      [0.018, 0.018],
      [-0.018, 0.018],
    ],
    0.032,
    0.003,
    0.003
  );
  endConnGeo.rotateY(Math.PI * 0.5);

  const centerClampGeo = new THREE.BoxGeometry(0.052, 0.026, 0.036);

  const trackSides = {};

  for (const side of [1, -1]) {
    const sideKey = side === 1 ? 'left' : 'right';
    const sideGroup = new THREE.Group();
    sideGroup.name = side === 1 ? 'LeftTrack' : 'RightTrack';
    sideGroup.position.x = side * TRACK_X;
    root.add(sideGroup);

    const shoeInst = new THREE.InstancedMesh(shoeGeo, gunmetalMat, LINKS_PER_SIDE);
    const padInst = new THREE.InstancedMesh(roadPadGeo, rubberMat, LINKS_PER_SIDE * 2);
    const innerPadInst = new THREE.InstancedMesh(innerPadGeo, rubberMat, LINKS_PER_SIDE * 2);
    const hornInst = new THREE.InstancedMesh(hornGeo, darkIronMat, LINKS_PER_SIDE);
    const connInst = new THREE.InstancedMesh(endConnGeo, darkIronMat, LINKS_PER_SIDE * 2);
    const clampInst = new THREE.InstancedMesh(centerClampGeo, gunmetalMat, LINKS_PER_SIDE);

    for (const inst of [shoeInst, padInst, innerPadInst, hornInst, connInst, clampInst]) {
      inst.castShadow = true;
      inst.receiveShadow = true;
      sideGroup.add(inst);
    }

    trackSides[sideKey] = {
      uOffset: 0,
      shoeInst,
      padInst,
      innerPadInst,
      hornInst,
      connInst,
      clampInst,
    };
  }

  const pos = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3(1, 0, 0);
  const basisMat = new THREE.Matrix4();
  const linkQuat = new THREE.Quaternion();
  const dummy = new THREE.Object3D();
  const offsetPos = new THREE.Vector3();

  function updateSideMatrices(sideKey) {
    const s = trackSides[sideKey];
    for (let i = 0; i < LINKS_PER_SIDE; i++) {
      let u = (i / LINKS_PER_SIDE + s.uOffset) % 1;
      if (u < 0) u += 1;

      spline.getPointAt(u, pos);
      spline.getTangentAt(u, tangent).normalize();
      normal.crossVectors(tangent, binormal).normalize();
      basisMat.makeBasis(binormal, normal, tangent);
      linkQuat.setFromRotationMatrix(basisMat);

      // 1. Binocular Steel Shoe
      dummy.position.copy(pos);
      dummy.quaternion.copy(linkQuat);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      s.shoeInst.setMatrixAt(i, dummy.matrix);

      // 2. Twin Beveled Octagonal Outer Road Pads + Inner Cushion Pads
      for (let p = 0; p < 2; p++) {
        const px = p === 0 ? -0.155 : 0.155;
        offsetPos.set(px, 0.011, 0).applyQuaternion(linkQuat).add(pos);
        dummy.position.copy(offsetPos);
        dummy.quaternion.copy(linkQuat);
        dummy.updateMatrix();
        s.padInst.setMatrixAt(i * 2 + p, dummy.matrix);

        offsetPos.set(px, -0.013, 0).applyQuaternion(linkQuat).add(pos);
        dummy.position.copy(offsetPos);
        dummy.quaternion.copy(linkQuat);
        dummy.updateMatrix();
        s.innerPadInst.setMatrixAt(i * 2 + p, dummy.matrix);
      }

      // 3. Perforated Hollow Forged Center Guide Horn
      offsetPos.set(0, -0.008, 0).applyQuaternion(linkQuat).add(pos);
      dummy.position.copy(offsetPos);
      dummy.quaternion.copy(linkQuat);
      dummy.updateMatrix();
      s.hornInst.setMatrixAt(i, dummy.matrix);

      // 4. Outer/Inner End Connectors + Center Pin Clamp
      for (let c = 0; c < 2; c++) {
        const cx = c === 0 ? -0.320 : 0.320;
        offsetPos.set(cx, 0, 0.075).applyQuaternion(linkQuat).add(pos);
        dummy.position.copy(offsetPos);
        dummy.quaternion.copy(linkQuat);
        dummy.updateMatrix();
        s.connInst.setMatrixAt(i * 2 + c, dummy.matrix);
      }

      offsetPos.set(0, 0.002, 0.075).applyQuaternion(linkQuat).add(pos);
      dummy.position.copy(offsetPos);
      dummy.quaternion.copy(linkQuat);
      dummy.updateMatrix();
      s.clampInst.setMatrixAt(i, dummy.matrix);
    }

    s.shoeInst.instanceMatrix.needsUpdate = true;
    s.padInst.instanceMatrix.needsUpdate = true;
    s.innerPadInst.instanceMatrix.needsUpdate = true;
    s.hornInst.instanceMatrix.needsUpdate = true;
    s.connInst.instanceMatrix.needsUpdate = true;
    s.clampInst.instanceMatrix.needsUpdate = true;
  }

  updateSideMatrices('left');
  updateSideMatrices('right');

  function updateTrackMotion(sideKey, linearDelta) {
    const s = trackSides[sideKey];
    s.uOffset = (s.uOffset + linearDelta / loopLength) % 1;
    updateSideMatrices(sideKey);
  }

  return {
    root,
    loopLength,
    updateTrackMotion,
  };
}
