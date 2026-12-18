import * as THREE from 'three';
import {
  createBeveledPlate,
  createBoltInstancedMesh,
  createPerforatedPlate,
  enableShadows,
} from '../utils/geometryHelpers.js';

export const TRACK_X = 1.49;
export const ROADWHEEL_ZS = [2.35, 1.52, 0.76, 0.0, -0.76, -1.52, -2.28];
export const ROADWHEEL_Y = 0.3625;
export const ROADWHEEL_R = 0.3175;

export const IDLER_Z = 3.28;
export const IDLER_Y = 0.68;
export const IDLER_R = 0.30;

export const SPROCKET_Z = -3.32;
export const SPROCKET_Y = 0.72;
export const SPROCKET_R = 0.33;

export const ROLLER_ZS = [1.10, -1.15];
export const ROLLER_Y = 0.97;
export const ROLLER_R = 0.10;

/**
 * Ensures a LatheGeometry profile has outward normals (clockwise in (r, y)).
 */
function createOutwardLathe(profileRY, segments = 32) {
  let area = 0;
  for (let i = 0; i < profileRY.length; i++) {
    const [r1, y1] = profileRY[i];
    const [r2, y2] = profileRY[(i + 1) % profileRY.length];
    area += r1 * y2 - r2 * y1;
  }
  // Negative signed area in (r, y) = clockwise = outward normals in Three.js LatheGeometry
  const ordered = area < 0 ? profileRY : [...profileRY].reverse();
  const pts = ordered.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a true LatheGeometry dished dual roadwheel / tensioner idler with
 * profiled rubber tires, conical dished alloy discs, bolted rock-guard ring,
 * 10 lug nuts + 8 hub bolts, and transparent amber oil sight-glass hubcap.
 */
function createDualWheelGroup(radius, materials, { isIdler = false } = {}) {
  const { armorMat, armorAccentMat, rubberMat, gunmetalMat, darkIronMat, amberHubMat, brassAmmoMat } = materials;
  const wheelGroup = new THREE.Group();

  const tireR = radius;
  const rimR = radius * 0.79;
  const discOffset = 0.145; // Center ~0.105m channel for hollow track guide horns

  // Profiled vulcanized rubber tire band (beveled tread shoulders & sidewall groove)
  const tireProfile = [
    [rimR - 0.004, 0.088],
    [tireR - 0.012, 0.088],
    [tireR, 0.072],
    [tireR, -0.072],
    [tireR - 0.012, -0.088],
    [rimR - 0.004, -0.088],
    [rimR - 0.004, 0.088],
  ];
  const tireGeo = createOutwardLathe(tireProfile, 36);
  tireGeo.rotateZ(-Math.PI * 0.5); // +Y lathe becomes +X outward

  // Conical dished forged alloy wheel disc (deeply dished toward axle boss)
  const rimGeo = createOutwardLathe(
    [
      [rimR * 0.36, 0.036],
      [rimR * 0.52, 0.022],
      [rimR * 0.78, 0.056],
      [rimR * 0.90, 0.082],
      [rimR, 0.090],
      [rimR, -0.090],
      [rimR * 0.88, -0.080],
      [rimR * 0.65, -0.028],
      [rimR * 0.36, -0.036],
      [rimR * 0.36, 0.036],
    ],
    32
  );
  rimGeo.rotateZ(-Math.PI * 0.5);

  const beadRingGeo = new THREE.TorusGeometry(rimR * 0.93, 0.013, 8, 28);
  beadRingGeo.rotateY(Math.PI * 0.5);

  for (const dSide of [1, -1]) {
    const sub = new THREE.Group();
    sub.position.x = dSide * discOffset;
    if (dSide === -1) sub.rotation.y = Math.PI; // Mirror inner disc dish outward

    const tire = new THREE.Mesh(tireGeo, rubberMat);
    const rim = new THREE.Mesh(rimGeo, armorMat);
    const bead = new THREE.Mesh(beadRingGeo, armorAccentMat);
    bead.position.x = 0.086;

    sub.add(tire, rim, bead);
    wheelGroup.add(sub);
  }

  // Center axle drum & mud-relief ribs joining both wheel halves
  const axleTube = new THREE.Mesh(
    new THREE.CylinderGeometry(rimR * 0.38, rimR * 0.38, 0.42, 18),
    gunmetalMat
  );
  axleTube.rotation.z = Math.PI * 0.5;
  wheelGroup.add(axleTube);

  if (!isIdler) {
    // Stepped protective hub housing & transparent amber oil sight-glass dome
    const hubRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.118, 0.065, 20),
      armorAccentMat
    );
    hubRing.rotation.z = Math.PI * 0.5;
    hubRing.position.x = 0.22;

    // Dark recessed oil cavity + brass drain/fill plug behind amber sight glass
    const oilBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.02, 16),
      darkIronMat
    );
    oilBack.rotation.z = Math.PI * 0.5;
    oilBack.position.x = 0.25;

    const oilPlug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.024, 6),
      brassAmmoMat
    );
    oilPlug.rotation.z = Math.PI * 0.5;
    oilPlug.position.set(0.262, 0.022, 0);

    const sightGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.056, 0.060, 0.024, 20),
      amberHubMat
    );
    sightGlass.rotation.z = Math.PI * 0.5;
    sightGlass.position.x = 0.268;

    // 10 outer wheel lug nuts + 8 hub cap retaining bolts
    const boltList = [];
    for (let b = 0; b < 10; b++) {
      const a = (b / 10) * Math.PI * 2;
      boltList.push({
        pos: [0.225, Math.cos(a) * (rimR * 0.62), Math.sin(a) * (rimR * 0.62)],
        rot: [0, 0, Math.PI * 0.5],
        scale: 1.05,
      });
    }
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      boltList.push({
        pos: [0.256, Math.cos(a) * 0.088, Math.sin(a) * 0.088],
        rot: [0, 0, Math.PI * 0.5],
        scale: 0.72,
      });
    }
    wheelGroup.add(
      hubRing,
      oilBack,
      oilPlug,
      sightGlass,
      createBoltInstancedMesh(boltList, gunmetalMat, 0.012, 0.018)
    );
  } else {
    // Tensioner idler central grease cap & 8 retaining bolts
    const idlerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.09, 0.05, 16),
      armorAccentMat
    );
    idlerCap.rotation.z = Math.PI * 0.5;
    idlerCap.position.x = 0.21;
    const idlerBolts = [];
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      idlerBolts.push({
        pos: [0.215, Math.cos(a) * (rimR * 0.56), Math.sin(a) * (rimR * 0.56)],
        rot: [0, 0, Math.PI * 0.5],
      });
    }
    wheelGroup.add(idlerCap, createBoltInstancedMesh(idlerBolts, gunmetalMat, 0.011, 0.016));
  }

  return wheelGroup;
}

/**
 * Builds the authentic perforated 11-tooth dual rear drive sprocket with
 * involute teeth, mud-relief holes, stepped Lathe planetary final drive, and 16 bolts.
 */
function createDriveSprocketGroup(materials) {
  const { armorMat, armorAccentMat, castArmorMat, gunmetalMat, darkIronMat } = materials;
  const group = new THREE.Group();

  const teethCount = 11;
  const rootR = 0.292;
  const tipR = 0.348;

  // Build 11-tooth involute sprocket contour in 2D
  const outerPts = [];
  const subSteps = 6;
  for (let i = 0; i < teethCount; i++) {
    const baseA = (i / teethCount) * Math.PI * 2;
    const stepA = (Math.PI * 2) / teethCount;
    for (let s = 0; s < subSteps; s++) {
      const f = s / subSteps;
      const a = baseA + f * stepA;
      // Tooth occupies ~36% of pitch, circular root valley occupies ~64%
      let r = rootR;
      if (f >= 0.18 && f <= 0.52) {
        const tf = (f - 0.18) / 0.34;
        r = rootR + Math.sin(tf * Math.PI) * (tipR - rootR);
      }
      outerPts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  // Punched mud-clearing holes (11 around web + 1 center bore)
  const holes = [];
  for (let i = 0; i < teethCount; i++) {
    const a = ((i + 0.5) / teethCount) * Math.PI * 2;
    const cx = Math.cos(a) * 0.232;
    const cy = Math.sin(a) * 0.232;
    const hole = [];
    for (let k = 0; k < 10; k++) {
      const ha = (k / 10) * Math.PI * 2;
      hole.push([cx + Math.cos(ha) * 0.025, cy + Math.sin(ha) * 0.025]);
    }
    holes.push(hole);
  }
  const centerBore = [];
  for (let k = 0; k < 16; k++) {
    const ha = (k / 16) * Math.PI * 2;
    centerBore.push([Math.cos(ha) * 0.11, Math.sin(ha) * 0.11]);
  }
  holes.push(centerBore);

  const sprocketRingGeo = createPerforatedPlate(outerPts, holes, 0.032, 0.004, 0.004);
  sprocketRingGeo.rotateY(Math.PI * 0.5);

  for (const dx of [-0.172, 0.172]) {
    const ring = new THREE.Mesh(sprocketRingGeo, darkIronMat);
    ring.position.x = dx;
    group.add(ring);
  }

  // Stepped LatheGeometry planetary final-drive drum & outer hub dome
  const drumGeo = createOutwardLathe(
    [
      [0.001, 0.275],
      [0.105, 0.275],
      [0.125, 0.245],
      [0.155, 0.235],
      [0.170, 0.195],
      [0.205, 0.180],
      [0.215, -0.215],
      [0.001, -0.215],
    ],
    24
  );
  drumGeo.rotateZ(-Math.PI * 0.5);
  const drumMesh = new THREE.Mesh(drumGeo, castArmorMat);

  const centerBoss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.075, 0.04, 16),
    armorAccentMat
  );
  centerBoss.rotation.z = Math.PI * 0.5;
  centerBoss.position.x = 0.28;

  const boltTransforms = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    boltTransforms.push({
      pos: [0.245, Math.cos(a) * 0.135, Math.sin(a) * 0.135],
      rot: [0, 0, Math.PI * 0.5],
    });
  }
  group.add(drumMesh, centerBoss, createBoltInstancedMesh(boltTransforms, gunmetalMat, 0.010, 0.015));

  return group;
}

/**
 * Builds the complete M1A2 SEPv3 torsion-bar suspension, Lathe roadwheels,
 * bump stops, trailing swing arms, idlers, perforated sprockets, and return rollers.
 */
export function createSuspensionAssembly(materials) {
  const root = new THREE.Group();
  root.name = 'SuspensionAssembly';

  const { armorAccentMat, castArmorMat, gunmetalMat, darkIronMat, rubberMat } = materials;

  const sides = {
    left: { roadwheels: [], rollers: [], idler: null, sprocket: null, wheelPivots: [] },
    right: { roadwheels: [], rollers: [], idler: null, sprocket: null, wheelPivots: [] },
  };

  // Teardrop forged trailing swing-arm side profile in (Z, Y)
  const swingArmGeo = createBeveledPlate(
    [
      [0.22, -0.055],
      [-0.20, -0.045],
      [-0.24, 0.0],
      [-0.20, 0.045],
      [0.22, 0.058],
      [0.26, 0.0],
    ],
    0.095,
    0.008,
    0.008
  );
  swingArmGeo.rotateY(Math.PI * 0.5);

  for (const side of [1, -1]) {
    const sideKey = side === 1 ? 'left' : 'right';
    const sideGroup = new THREE.Group();
    sideGroup.name = side === 1 ? 'LeftSuspension' : 'RightSuspension';
    root.add(sideGroup);

    ROADWHEEL_ZS.forEach((wz, idx) => {
      const anchorZ = wz + 0.30;
      const anchorY = 0.50;

      // Hull torsion-bar mount housing + 4 flange bolts
      const blister = new THREE.Mesh(
        new THREE.CylinderGeometry(0.088, 0.098, 0.14, 14),
        castArmorMat
      );
      blister.rotation.z = Math.PI * 0.5;
      blister.position.set(side * 1.15, anchorY, anchorZ);
      sideGroup.add(blister);

      // Rotary hydraulic shock absorber housings & link arms at stations 1, 2, and 7
      if (idx === 0 || idx === 1 || idx === 6) {
        const shock = new THREE.Mesh(
          new THREE.CylinderGeometry(0.098, 0.098, 0.13, 16),
          gunmetalMat
        );
        shock.rotation.z = Math.PI * 0.5;
        shock.position.set(side * 1.17, anchorY + 0.09, anchorZ - 0.12);
        const linkRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), darkIronMat);
        linkRod.position.set(side * 1.24, anchorY - 0.02, anchorZ - 0.16);
        linkRod.rotation.x = 0.45;
        sideGroup.add(shock, linkRod);
      }

      // Conical elastomer bump stops above stations 1, 2, 3, 5, 6, 7
      if (idx !== 3) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.12), armorAccentMat);
        bracket.position.set(side * 1.21, 0.77, wz);
        const rubberStop = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.032, 0.085, 12),
          rubberMat
        );
        rubberStop.position.set(side * 1.24, 0.71, wz);
        sideGroup.add(bracket, rubberStop);
      }

      // Tapered forged trailing swing arm
      const dz = wz - anchorZ;
      const dy = ROADWHEEL_Y - anchorY;
      const armAngle = Math.atan2(dy, dz);
      const arm = new THREE.Mesh(swingArmGeo, gunmetalMat);
      arm.position.set(side * 1.24, (anchorY + ROADWHEEL_Y) * 0.5, (anchorZ + wz) * 0.5);
      arm.rotation.x = -armAngle;
      sideGroup.add(arm);

      // Roadwheel assembly
      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(side * TRACK_X, ROADWHEEL_Y, wz);
      const wheel = createDualWheelGroup(ROADWHEEL_R, materials);
      if (side === -1) wheel.rotation.y = Math.PI;
      wheelPivot.add(wheel);
      sideGroup.add(wheelPivot);

      sides[sideKey].roadwheels.push(wheel);
      sides[sideKey].wheelPivots.push(wheelPivot);
    });

    // Front Compensating Tensioner Idler + Crank Arm
    const idlerCrank = new THREE.Mesh(swingArmGeo, gunmetalMat);
    idlerCrank.position.set(side * 1.24, 0.62, 3.12);
    idlerCrank.rotation.x = -0.35;
    sideGroup.add(idlerCrank);

    const idler = createDualWheelGroup(IDLER_R, materials, { isIdler: true });
    idler.position.set(side * TRACK_X, IDLER_Y, IDLER_Z);
    if (side === -1) idler.rotation.y = Math.PI;
    sideGroup.add(idler);
    sides[sideKey].idler = idler;

    // Rear Planetary Final-Drive Housing + Mud-Scraper Guard Ring + 11-Tooth Sprocket
    const finalDrive = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.275, 0.28, 18),
      castArmorMat
    );
    finalDrive.rotation.z = Math.PI * 0.5;
    finalDrive.position.set(side * 1.20, SPROCKET_Y, SPROCKET_Z);
    sideGroup.add(finalDrive);

    const mudScraper = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.022, 8, 18, Math.PI * 0.68),
      gunmetalMat
    );
    mudScraper.rotation.y = Math.PI * 0.5;
    mudScraper.rotation.z = 0.45;
    mudScraper.position.set(side * 1.29, SPROCKET_Y, SPROCKET_Z);
    sideGroup.add(mudScraper);

    const sprocket = createDriveSprocketGroup(materials);
    sprocket.position.set(side * TRACK_X, SPROCKET_Y, SPROCKET_Z);
    if (side === -1) sprocket.rotation.y = Math.PI;
    sideGroup.add(sprocket);
    sides[sideKey].sprocket = sprocket;

    // Upper Return Rollers (2 dual rollers per side)
    for (const rz of ROLLER_ZS) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.12), darkIronMat);
      bracket.position.set(side * 1.24, ROLLER_Y, rz);
      sideGroup.add(bracket);

      const rollerGroup = new THREE.Group();
      rollerGroup.position.set(side * TRACK_X, ROLLER_Y, rz);
      for (const dx of [-0.11, 0.11]) {
        const rWheel = new THREE.Mesh(
          new THREE.CylinderGeometry(ROLLER_R, ROLLER_R, 0.075, 16),
          rubberMat
        );
        rWheel.rotation.z = Math.PI * 0.5;
        rWheel.position.x = dx;
        rollerGroup.add(rWheel);
      }
      const rollerHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.036, 0.30, 12),
        gunmetalMat
      );
      rollerHub.rotation.z = Math.PI * 0.5;
      rollerGroup.add(rollerHub);
      sideGroup.add(rollerGroup);
      sides[sideKey].rollers.push(rollerGroup);
    }
  }

  enableShadows(root, true, true);

  function updateWheelSpin(sideKey, linearDelta) {
    const s = sides[sideKey];
    const dir = sideKey === 'left' ? 1 : -1;
    for (const rw of s.roadwheels) {
      rw.rotation.x += dir * (linearDelta / ROADWHEEL_R);
    }
    if (s.idler) {
      s.idler.rotation.x += dir * (linearDelta / IDLER_R);
    }
    if (s.sprocket) {
      s.sprocket.rotation.x += dir * (linearDelta / SPROCKET_R);
    }
    for (const r of s.rollers) {
      r.rotation.x += linearDelta / ROLLER_R;
    }
  }

  return {
    root,
    sides,
    updateWheelSpin,
  };
}
