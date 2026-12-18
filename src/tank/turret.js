import * as THREE from 'three';
import {
  createFacetedSolid,
  createLoftedPrism,
  createPerforatedPlate,
  createWeldBead,
  createBoltInstancedMesh,
  enableShadows,
} from '../utils/geometryHelpers.js';

/**
 * Builds the 3-tier asymmetric compound-angled M1A2 SEPv3 NGAP main turret body
 * with upswept front cheek chins, mid-armor bevel crease, and forward-sloping roof.
 */
function buildMainTurretShellGeo() {
  // 10-point footprint per tier: [x, y, z]
  // Note: Right cheek (-X, gunner side) projects ~0.14m further forward than Left (+X)
  const tier0 = [
    [0.40, 0.04, 1.08],   // 0: Left gun throat inner
    [0.46, 0.22, 1.90],   // 1: Left cheek upswept inner tip
    [1.22, 0.22, 1.66],   // 2: Left NGAP cheek outer corner
    [1.66, 0.10, 0.48],   // 3: Left shoulder
    [1.56, 0.16, -0.95],  // 4: Left bustle join
    [-1.56, 0.16, -0.95], // 5: Right bustle join
    [-1.66, 0.10, 0.48],  // 6: Right shoulder
    [-1.24, 0.22, 1.80],  // 7: Right NGAP cheek outer corner (+0.14m)
    [-0.46, 0.22, 2.04],  // 8: Right cheek upswept inner tip (+0.14m)
    [-0.40, 0.04, 1.08],  // 9: Right gun throat inner
  ];

  const tier1 = [
    [0.39, 0.46, 1.04],
    [0.45, 0.50, 1.68],
    [1.16, 0.48, 1.46],
    [1.58, 0.46, 0.44],
    [1.48, 0.48, -0.95],
    [-1.48, 0.48, -0.95],
    [-1.58, 0.46, 0.44],
    [-1.18, 0.48, 1.60],
    [-0.45, 0.50, 1.82],
    [-0.39, 0.46, 1.04],
  ];

  const tier2 = [
    [0.36, 1.02, 0.96],
    [0.42, 1.02, 1.28],
    [1.02, 1.02, 1.10],
    [1.32, 1.08, 0.35],
    [1.28, 1.08, -0.95],
    [-1.28, 1.08, -0.95],
    [-1.32, 1.08, 0.35],
    [-1.04, 1.02, 1.22],
    [-0.42, 1.02, 1.40],
    [-0.36, 1.02, 0.96],
  ];

  const n = 10;
  const vertices = [...tier0, ...tier1, ...tier2];
  const faces = [];

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push([i, next, n + next, n + i]);
    faces.push([n + i, n + next, 2 * n + next, 2 * n + i]);
  }

  const botPts = tier0.map(([x, , z]) => new THREE.Vector2(x, z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(botPts, [])) {
    faces.push([a, b, c]);
  }

  const topPts = tier2.map(([x, , z]) => new THREE.Vector2(x, z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(topPts, [])) {
    faces.push([2 * n + a, 2 * n + b, 2 * n + c]);
  }

  return createFacetedSolid(vertices, faces, new THREE.Vector3(0, 0.56, 0.25));
}

/**
 * Builds the wedge-cut overhanging rear ammunition bustle (y_world 1.54..2.44).
 */
function buildBustleGeo() {
  const bottom = [
    [1.54, 0.18, -0.88],
    [1.44, 0.24, -2.85],
    [1.18, 0.25, -2.95],
    [-1.18, 0.25, -2.95],
    [-1.44, 0.24, -2.85],
    [-1.54, 0.18, -0.88],
  ];
  const top = [
    [1.28, 1.08, -0.88],
    [1.24, 1.08, -2.78],
    [1.05, 1.08, -2.88],
    [-1.05, 1.08, -2.88],
    [-1.24, 1.08, -2.78],
    [-1.28, 1.08, -0.88],
  ];
  const n = 6;
  const vertices = [...bottom, ...top];
  const faces = [];
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push([i, next, n + next, n + i]);
  }
  const bPts = bottom.map(([x, , z]) => new THREE.Vector2(x, z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(bPts, [])) faces.push([a, b, c]);
  const tPts = top.map(([x, , z]) => new THREE.Vector2(x, z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(tPts, [])) faces.push([n + a, n + b, n + c]);

  return createFacetedSolid(vertices, faces, new THREE.Vector3(0, 0.65, -1.9));
}

/**
 * Builds the asymmetric compound-angled M1A2 SEPv3 NGAP turret shell,
 * TIG weld seams, split blow-off blast panels, cylindrical rotor mantlet,
 * and profiled 120mm M256 L/44 smoothbore cannon with deep hollow bore & MRS.
 */
export function createTurretAssembly(materials) {
  const turretPivot = new THREE.Group();
  turretPivot.name = 'TurretPivot';
  turretPivot.position.set(0, 1.36, 0.25);

  const turretShellGroup = new THREE.Group();
  turretShellGroup.name = 'TurretShell';
  turretPivot.add(turretShellGroup);

  const {
    armorMat,
    armorAccentMat,
    castArmorMat,
    antiSlipArmorMat,
    gunmetalMat,
    darkIronMat,
    opticGlassMat,
    rubberMat,
    barrelStencilMat,
  } = materials;

  // 1. Main 3-Tier Compound-Angled Turret Body (Child 0)
  const mainBodyMesh = new THREE.Mesh(buildMainTurretShellGeo(), armorMat);
  mainBodyMesh.name = 'TurretMainBody';
  turretShellGroup.add(mainBodyMesh);

  // 2. Wedge-Cut Overhanging Rear Ammunition Bustle (Child 1)
  const bustleMesh = new THREE.Mesh(buildBustleGeo(), armorMat);
  bustleMesh.name = 'TurretBustle';
  turretShellGroup.add(bustleMesh);

  // Turret ring under-collar sealing turret to hull ring
  const ringSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.08, 0.12, 36),
    darkIronMat
  );
  ringSkirt.position.set(0, 0.085, 0);
  turretShellGroup.add(ringSkirt);

  // 3. 3D TIG Weld Beads directly along Turret Cheek, Roof & Bustle Edges
  const weldLines = [
    // Port (+X) cheek-to-roof & cheek-to-side
    [[0.42, 1.02, 1.28], [1.02, 1.02, 1.10], [1.32, 1.08, 0.35]],
    [[1.22, 0.22, 1.66], [1.16, 0.48, 1.46], [1.02, 1.02, 1.10]],
    // Starboard (-X) cheek-to-roof & cheek-to-side
    [[-0.42, 1.02, 1.40], [-1.04, 1.02, 1.22], [-1.32, 1.08, 0.35]],
    [[-1.24, 0.22, 1.80], [-1.18, 0.48, 1.60], [-1.04, 1.02, 1.22]],
    // Bustle join vertical welds
    [[1.55, 0.18, -0.92], [1.48, 0.48, -0.92], [1.28, 1.08, -0.92]],
    [[-1.55, 0.18, -0.92], [-1.48, 0.48, -0.92], [-1.28, 1.08, -0.92]],
  ];
  for (const pts of weldLines) {
    turretShellGroup.add(createWeldBead(pts, 0.0085, armorAccentMat, 16));
  }

  // 4. Forged Triangular Lifting Lugs with Punched Eyes (Port Cheek, Starboard Cheek, Rear Bustle)
  const lugOuter = [
    [-0.065, -0.02],
    [0.065, -0.02],
    [0.04, 0.075],
    [-0.04, 0.075],
  ];
  const lugHole = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    lugHole.push([Math.cos(a) * 0.024, 0.032 + Math.sin(a) * 0.024]);
  }
  const liftingLugGeo = createPerforatedPlate(lugOuter, [lugHole], 0.032, 0.004, 0.004);

  for (const [lx, ly, lz, ry] of [
    [1.14, 1.06, 0.65, Math.PI * 0.5],
    [-1.14, 1.06, 0.65, Math.PI * 0.5],
    [0, 1.08, -2.72, 0],
  ]) {
    const lug = new THREE.Mesh(liftingLugGeo, gunmetalMat);
    lug.position.set(lx, ly, lz);
    lug.rotation.y = ry;
    turretShellGroup.add(lug);
  }

  // 5. Anti-Slip Roof Walkways & Authentic Split Port/Starboard Blow-Off Blast Panels
  const roofAntiSlip = new THREE.Mesh(
    new THREE.BoxGeometry(2.10, 0.012, 1.24),
    antiSlipArmorMat
  );
  roofAntiSlip.position.set(0, 1.084, -0.18);
  turretShellGroup.add(roofAntiSlip);

  // Front sloped anti-slip brow pads
  const frontSlip = new THREE.Mesh(
    new THREE.BoxGeometry(1.90, 0.010, 0.54),
    antiSlipArmorMat
  );
  frontSlip.position.set(0, 1.045, 0.70);
  frontSlip.rotation.x = 0.078;
  turretShellGroup.add(frontSlip);

  // Longitudinal central spine separating Port & Starboard blow-off panels
  const centralSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.028, 1.78),
    armorAccentMat
  );
  centralSpine.position.set(0, 1.09, -1.90);
  turretShellGroup.add(centralSpine);

  const blowOffBolts = [];
  for (const side of [1, -1]) {
    const px = side * 0.56;
    const panelFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 0.022, 1.68),
      armorAccentMat
    );
    panelFrame.position.set(px, 1.088, -1.90);
    const panelLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.028, 1.58),
      armorMat
    );
    panelLid.position.set(px, 1.096, -1.90);
    turretShellGroup.add(panelFrame, panelLid);

    // 2 circular NBC / access plugs + rear blast hinges per blow-off panel
    for (const pz of [-1.46, -2.34]) {
      const plug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.072, 0.016, 14),
        gunmetalMat
      );
      plug.position.set(px, 1.112, pz);
      turretShellGroup.add(plug);
    }
    for (const hx of [px - 0.28, px + 0.28]) {
      const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.036, 0.09), gunmetalMat);
      hinge.position.set(hx, 1.106, -2.74);
      turretShellGroup.add(hinge);
    }

    // Perimeter shear bolts
    for (let bz = -2.62; bz <= -1.18; bz += 0.28) {
      blowOffBolts.push({ pos: [px - 0.38, 1.112, bz] });
      blowOffBolts.push({ pos: [px + 0.38, 1.112, bz] });
    }
  }
  turretShellGroup.add(createBoltInstancedMesh(blowOffBolts, gunmetalMat, 0.011, 0.014));

  // Rear bustle armored latches & seal bar
  const bustleLatch = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.06), gunmetalMat);
  bustleLatch.position.set(0, 0.64, -2.94);
  turretShellGroup.add(bustleLatch);

  // 6. Cylindrical Rotor Mantlet & 120mm M256 L/44 Smoothbore Cannon
  // Trunnion pivot at local (0, 0.52, +1.60) -> world (0, 1.88, +1.85)
  const gunElevationGroup = new THREE.Group();
  gunElevationGroup.name = 'GunElevationGroup';
  gunElevationGroup.position.set(0, 0.52, 1.60);
  turretPivot.add(gunElevationGroup);

  // Cylindrical Rotor Drum inside gun throat
  const rotorDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.74, 24),
    castArmorMat
  );
  rotorDrum.rotation.z = Math.PI * 0.5;
  gunElevationGroup.add(rotorDrum);

  // Chamfered cast-steel frontal rotor mask plate
  const maskGeo = new THREE.BoxGeometry(0.72, 0.52, 0.24);
  const maskPlate = new THREE.Mesh(maskGeo, castArmorMat);
  maskPlate.position.set(0, 0, 0.22);
  gunElevationGroup.add(maskPlate);

  // Pleated rubber ballistic dust-boot seal ribs above & below mantlet
  for (const dy of [-0.27, 0.27]) {
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.025, 0.05), rubberMat);
      rib.position.set(0, dy, -0.10 - r * 0.075);
      gunElevationGroup.add(rib);
    }
  }

  // Stepped armored collar ring around barrel root
  const barrelCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.235, 0.24, 24),
    castArmorMat
  );
  barrelCollar.rotation.x = Math.PI * 0.5;
  barrelCollar.position.set(0, 0, 0.36);
  gunElevationGroup.add(barrelCollar);

  // Coaxial M240 7.62mm Flash Cone & Recessed M939 Auxiliary Gunner Sight (GAS) on -X side
  const coaxPort = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.028, 0.22, 12),
    gunmetalMat
  );
  coaxPort.rotation.x = Math.PI * 0.5;
  coaxPort.position.set(-0.24, 0.04, 0.36);
  const coaxFlash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.012, 0.06, 10),
    darkIronMat
  );
  coaxFlash.rotation.x = Math.PI * 0.5;
  coaxFlash.position.set(-0.24, 0.04, 0.48);

  const auxSightBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.052, 0.09, 16),
    castArmorMat
  );
  auxSightBezel.rotation.x = Math.PI * 0.5;
  auxSightBezel.position.set(-0.24, -0.12, 0.33);
  const auxLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.02, 16),
    opticGlassMat
  );
  auxLens.rotation.x = Math.PI * 0.5;
  auxLens.position.set(-0.24, -0.12, 0.372);
  gunElevationGroup.add(coaxPort, coaxFlash, auxSightBezel, auxLens);

  // Recoil Group (translates along -Z on fire)
  const gunRecoilGroup = new THREE.Group();
  gunRecoilGroup.name = 'GunRecoilGroup';
  gunElevationGroup.add(gunRecoilGroup);

  // SEPv3 ADL (Ammunition Data Link) armored cable boss near mantlet collar
  const adlBoss = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.065, 0.16), gunmetalMat);
  adlBoss.position.set(0.115, 0.08, 0.52);
  gunRecoilGroup.add(adlBoss);

  // Rear thermal shroud tube (z_gun: 0.42 to 1.56)
  const rearShroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.110, 0.122, 1.16, 36),
    armorMat
  );
  rearShroud.rotation.x = Math.PI * 0.5;
  rearShroud.position.set(0, 0, 0.99);
  gunRecoilGroup.add(rearShroud);

  // Longitudinal thermal shroud indexing rib along 12 o'clock
  const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.018, 1.12), armorAccentMat);
  rearSeam.position.set(0, 0.114, 0.99);
  gunRecoilGroup.add(rearSeam);

  // Eccentric Bore Evacuator (Fume Extractor) offset +0.034m UP in +Y
  const evacuatorGroup = new THREE.Group();
  evacuatorGroup.position.set(0, 0.034, 1.94);

  const evacBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.165, 0.58, 36),
    armorAccentMat
  );
  evacBody.rotation.x = Math.PI * 0.5;

  const evacConeRear = new THREE.Mesh(
    new THREE.CylinderGeometry(0.165, 0.112, 0.13, 36),
    armorAccentMat
  );
  evacConeRear.rotation.x = Math.PI * 0.5;
  evacConeRear.position.z = -0.355;

  const evacConeFront = new THREE.Mesh(
    new THREE.CylinderGeometry(0.100, 0.165, 0.13, 36),
    armorAccentMat
  );
  evacConeFront.rotation.x = Math.PI * 0.5;
  evacConeFront.position.z = 0.355;

  // Gas-port ring seams & 12 perimeter clamp bolts
  for (const ez of [-0.27, 0.27]) {
    const seamRing = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.008, 8, 28), gunmetalMat);
    seamRing.position.z = ez;
    evacuatorGroup.add(seamRing);
  }
  const evacBolts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    evacBolts.push({
      pos: [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.295],
      rot: [Math.PI * 0.5, 0, 0],
    });
  }
  evacuatorGroup.add(createBoltInstancedMesh(evacBolts, gunmetalMat, 0.008, 0.012));

  // "IRON DUKE" Barrel Stencil Decals on both sides of bore evacuator
  for (const side of [1, -1]) {
    const stencil = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.115), barrelStencilMat);
    stencil.position.set(side * 0.167, 0.01, 0);
    stencil.rotation.y = side * Math.PI * 0.5;
    evacuatorGroup.add(stencil);
  }

  evacuatorGroup.add(evacBody, evacConeRear, evacConeFront);
  gunRecoilGroup.add(evacuatorGroup);

  // Forward thermal shroud tube (z_gun: 2.30 to 3.70)
  const fwdShroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.094, 0.104, 1.42, 36),
    armorMat
  );
  fwdShroud.rotation.x = Math.PI * 0.5;
  fwdShroud.position.set(0, 0, 3.00);
  const fwdSeam = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 1.38), armorAccentMat);
  fwdSeam.position.set(0, 0.099, 3.00);
  gunRecoilGroup.add(fwdShroud, fwdSeam);

  // 6 Stainless/Gunmetal Retention Clamp Bands with Tensioning Bolt Blocks
  for (const [cz, cr] of [
    [0.58, 0.122],
    [1.02, 0.118],
    [1.46, 0.114],
    [2.52, 0.105],
    [3.04, 0.102],
    [3.60, 0.098],
  ]) {
    const clamp = new THREE.Mesh(
      new THREE.CylinderGeometry(cr, cr, 0.030, 28),
      gunmetalMat
    );
    clamp.rotation.x = Math.PI * 0.5;
    clamp.position.set(0, 0, cz);
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.034), darkIronMat);
    block.position.set(0, cr + 0.004, cz);
    gunRecoilGroup.add(clamp, block);
  }

  // Hollow Deep-Bore Muzzle Section (tip at z_gun = 3.95 -> z_world = +5.80)
  // Built via LatheGeometry with hollow 0.060m bore recessed 0.45m inside barrel!
  const muzzleLathePts = [
    new THREE.Vector2(0.060, -0.20), // Deep inner bore bottom
    new THREE.Vector2(0.060, 0.25),  // Bore mouth edge
    new THREE.Vector2(0.088, 0.25),  // Front muzzle lip
    new THREE.Vector2(0.106, 0.24),  // Reinforced SEPv3 muzzle collar
    new THREE.Vector2(0.106, 0.16),
    new THREE.Vector2(0.090, 0.15),
    new THREE.Vector2(0.092, -0.02),
    new THREE.Vector2(0.060, -0.20),
  ];
  // Enforce clockwise (r, y) winding for outward normals in LatheGeometry
  let latheArea = 0;
  for (let i = 0; i < muzzleLathePts.length; i++) {
    const p1 = muzzleLathePts[i];
    const p2 = muzzleLathePts[(i + 1) % muzzleLathePts.length];
    latheArea += p1.x * p2.y - p2.x * p1.y;
  }
  const orderedMuzzlePts = latheArea < 0 ? muzzleLathePts : [...muzzleLathePts].reverse();
  const muzzleGeo = new THREE.LatheGeometry(orderedMuzzlePts, 36);
  muzzleGeo.rotateX(Math.PI * 0.5);
  muzzleGeo.computeVertexNormals();
  const muzzleMesh = new THREE.Mesh(muzzleGeo, armorAccentMat);
  muzzleMesh.position.set(0, 0, 3.70);

  const boreDarkRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.059, 0.059, 0.36, 20, 1, true),
    darkIronMat
  );
  boreDarkRing.rotation.x = Math.PI * 0.5;
  boreDarkRing.position.set(0, 0, 3.76);
  // Make inner bore sleeve double-sided so deep interior looks pitch black from any angle
  const innerPlug = new THREE.Mesh(
    new THREE.CircleGeometry(0.059, 20),
    darkIronMat
  );
  innerPlug.position.set(0, 0, 3.58);
  gunRecoilGroup.add(muzzleMesh, boreDarkRing, innerPlug);

  // Detailed Muzzle Reference Sensor (MRS) Finned Collimator Mirror at 12 o'clock
  const mrsGroup = new THREE.Group();
  mrsGroup.position.set(0, 0.125, 3.905);
  const mrsStem = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.055, 0.045), gunmetalMat);
  const mrsHead = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.064, 0.050), armorAccentMat);
  mrsHead.position.y = 0.048;
  const mrsHood = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.014, 0.066), gunmetalMat);
  mrsHood.position.set(0, 0.082, -0.004);
  const mrsMirror = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.036, 0.014), opticGlassMat);
  mrsMirror.position.set(0, 0.048, -0.024);
  mrsGroup.add(mrsStem, mrsHead, mrsHood, mrsMirror);
  gunRecoilGroup.add(mrsGroup);

  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.position.set(0, 0, 3.96);
  gunRecoilGroup.add(muzzleAnchor);

  enableShadows(turretPivot, true, true);

  return {
    turretPivot,
    turretShellGroup,
    gunElevationGroup,
    gunRecoilGroup,
    muzzleAnchor,
  };
}
