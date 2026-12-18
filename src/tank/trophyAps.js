import * as THREE from 'three';
import {
  createBeveledPlate,
  createSegmentedConduit,
  createBoltInstancedMesh,
  enableShadows,
} from '../utils/geometryHelpers.js';

/**
 * Builds the toggleable Rafael/DRS Trophy HV Active Protection System (APS)
 * mounted on the M1A2 Abrams SEPv3 turret sides:
 * - Left & Right structural mounting sponsons with RF Hazard placards
 * - 4 chamfered octagonal EL/M-2133 WindGuard AESA radar panels with heat-sink fins & conduits
 * - Rotating countermeasure launchers with dimpled MEFP faceplates, gimbal trunnions,
 *   curved inboard blast shields, and vertical autoloader magazine boxes.
 */
export function createTrophyApsAssembly(materials) {
  const root = new THREE.Group();
  root.name = 'TrophyHV_APS';

  const {
    armorMat,
    armorAccentMat,
    castArmorMat,
    gunmetalMat,
    darkIronMat,
    radarRadomeMat,
    rfWarningMat,
  } = materials;
  const launchers = [];
  const boltList = [];

  // Chamfered octagonal radar housing contour
  const bezelGeo = createBeveledPlate(
    [
      [-0.20, -0.17],
      [0.20, -0.17],
      [0.24, -0.13],
      [0.24, 0.13],
      [0.20, 0.17],
      [-0.20, 0.17],
      [-0.24, 0.13],
      [-0.24, -0.13],
    ],
    0.11,
    0.008,
    0.008
  );

  for (const side of [1, -1]) {
    const sponsonGroup = new THREE.Group();
    sponsonGroup.name = side === 1 ? 'TrophyLeft' : 'TrophyRight';
    root.add(sponsonGroup);

    // 1. Turret Side Structural Mounting Sponson & Truss Struts
    const sponsonFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.42, 1.88),
      armorAccentMat
    );
    sponsonFrame.position.set(side * 1.54, 0.62, -0.35);
    sponsonGroup.add(sponsonFrame);

    for (const sz of [0.38, -0.35, -1.08]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.085), gunmetalMat);
      strut.position.set(side * 1.48, 0.36, sz);
      strut.rotation.z = side * 0.45;
      sponsonGroup.add(strut);
    }

    // CAUTION RF HAZARD Placard on outer sponson wall
    const placard = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.10), rfWarningMat);
    placard.position.set(side * 1.705, 0.62, -0.35);
    placard.rotation.y = side * Math.PI * 0.5;
    sponsonGroup.add(placard);

    // 2. Armored Vertical Autoloader Magazine Box & Inboard Crew Blast Shield
    const magBox = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.48, 0.68), armorMat);
    magBox.position.set(side * 1.62, 0.88, -0.82);
    const magDoor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.40, 0.56), armorAccentMat);
    magDoor.position.set(side * 1.77, 0.88, -0.82);
    const magLatch = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.08, 0.06), gunmetalMat);
    magLatch.position.set(side * 1.785, 0.88, -0.60);
    sponsonGroup.add(magBox, magDoor, magLatch);

    const blastShield = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.58, 0.86), armorAccentMat);
    blastShield.position.set(side * 1.44, 0.93, -0.40);
    sponsonGroup.add(blastShield);

    // 3. Rotating Countermeasure Launcher Pedestal + Gimbal Trunnions + MEFP Pod
    const launcherPivot = new THREE.Group();
    launcherPivot.position.set(side * 1.64, 0.92, -0.18);

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.135, 0.16, 16),
      castArmorMat
    );
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.14), armorAccentMat);
    yoke.position.y = 0.14;

    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.17, 0.36), armorMat);
    pod.position.set(0, 0.22, 0.04);

    // Dimpled MEFP countermeasure faceplate + twin launch barrels
    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.025), gunmetalMat);
    faceplate.position.set(0, 0.22, 0.225);
    launcherPivot.add(faceplate);

    for (const dx of [-0.055, 0.055]) {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 0.24, 14),
        darkIronMat
      );
      tube.rotation.x = Math.PI * 0.5;
      tube.position.set(dx, 0.22, 0.14);
      launcherPivot.add(tube);
    }

    launcherPivot.add(pedestal, yoke, pod);
    launcherPivot.rotation.y = side * 0.35;
    sponsonGroup.add(launcherPivot);
    launchers.push(launcherPivot);

    // 4. Two Chamfered EL/M-2133 WindGuard AESA Flat Radar Panels per Side (360° coverage)
    const radarConfigs = [
      { z: 0.48, y: 0.86, yaw: side * Math.PI * 0.26, pitch: -0.14 },
      { z: -1.32, y: 0.86, yaw: side * Math.PI * 0.74, pitch: -0.14 },
    ];

    for (const rc of radarConfigs) {
      const radarGroup = new THREE.Group();
      radarGroup.position.set(side * 1.66, rc.y, rc.z);
      radarGroup.rotation.order = 'YXZ';
      radarGroup.rotation.y = rc.yaw;
      radarGroup.rotation.x = rc.pitch;

      const housing = new THREE.Mesh(bezelGeo, armorAccentMat);
      const radome = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.038), radarRadomeMat);
      radome.position.z = 0.058;
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.14), gunmetalMat);
      bracket.position.set(0, -0.22, -0.05);

      // Rear cooling fins on radar backplate
      for (let fx = -0.14; fx <= 0.14; fx += 0.045) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.045), darkIronMat);
        fin.position.set(fx, 0, -0.072);
        radarGroup.add(fin);
      }

      radarGroup.add(housing, radome, bracket);
      sponsonGroup.add(radarGroup);

      // Thick armored power conduit feeding radar from sponson
      sponsonGroup.add(
        createSegmentedConduit(
          [
            [side * 1.54, 0.72, rc.z],
            [side * 1.62, 0.76, rc.z],
            [side * 1.65, rc.y - 0.12, rc.z],
          ],
          0.016,
          darkIronMat,
          6
        )
      );

      for (const bx of [-0.19, 0.19]) {
        for (const by of [-0.13, 0.13]) {
          boltList.push({
            pos: [
              side * 1.66 + Math.sin(rc.yaw) * 0.072 + Math.cos(rc.yaw) * bx,
              rc.y + by,
              rc.z + Math.cos(rc.yaw) * 0.072 - Math.sin(rc.yaw) * bx,
            ],
            rot: [Math.PI * 0.5, 0, -rc.yaw],
          });
        }
      }
    }
  }

  root.add(createBoltInstancedMesh(boltList, gunmetalMat, 0.009, 0.012));
  enableShadows(root, true, true);

  return {
    root,
    launchers,
  };
}
