import * as THREE from 'three';
import {
  createFacetedSolid,
  createBeveledPlate,
  createPerforatedPlate,
  createWeldBead,
  createSegmentedConduit,
  createDShackle,
  createBoltInstancedMesh,
  createLouverBlock,
  createCableMesh,
  enableShadows,
} from '../utils/geometryHelpers.js';

function buildHullTubFromZY(zyPoints, halfWidth) {
  const n = zyPoints.length;
  const vertices = [];
  for (const [z, y] of zyPoints) vertices.push([halfWidth, y, z]);
  for (const [z, y] of zyPoints) vertices.push([-halfWidth, y, z]);

  const faces = [];
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push([i, next, n + next, n + i]);
  }
  const shapePts = zyPoints.map(([z, y]) => new THREE.Vector2(z, y));
  const tris = THREE.ShapeUtils.triangulateShape(shapePts, []);
  for (const [a, b, c] of tris) {
    faces.push([a, b, c]);
    faces.push([n + a, n + b, n + c]);
  }

  return createFacetedSolid(vertices, faces, new THREE.Vector3(0, 0.9, 0));
}

/**
 * Builds the museum-grade M1A2 Abrams SEPv3 composite hull, NGAP front nose,
 * double-ear tow clevises & D-shackles, stamped front fenders, LED brush cages,
 * openable driver hatch with 3 M17 periscopes, detailed engine deck + UAAPU,
 * 3-panel turbine exhaust, 7-segment perforated NBS skirts, and ARAT-1 ERA tiles.
 */
export function createHullAssembly(materials) {
  const root = new THREE.Group();
  root.name = 'HullAssembly';

  const {
    armorMat,
    armorAccentMat,
    castArmorMat,
    antiSlipArmorMat,
    gunmetalMat,
    darkIronMat,
    cableSteelMat,
    rubberMat,
    exhaustSteelMat,
    opticGlassMat,
    headlightLensMat,
    tailLightMat,
    innerWellMat,
    crashPadMat,
    fireHandleMat,
    chevronDecalMat,
    stencilDecalMat,
    bridgeClassMat,
  } = materials;

  const hullCoreGroup = new THREE.Group();
  hullCoreGroup.name = 'HullCore';
  root.add(hullCoreGroup);

  // 1. Lower & Central Composite Hull Tub (x in [-1.14, +1.14])
  const tubProfileZY = [
    [3.88, 0.98],
    [3.88, 0.93],
    [2.85, 0.43],
    [-3.55, 0.43],
    [-3.93, 0.62],
    [-3.93, 1.42],
    [-1.25, 1.42],
    [-1.20, 1.36],
    [1.75, 1.36],
  ];
  const tubMesh = new THREE.Mesh(buildHullTubFromZY(tubProfileZY, 1.14), armorMat);
  hullCoreGroup.add(tubMesh);

  // Turret ring armored collar & recessed ballistic race around (0, 1.36, +0.25)
  const collarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.10, 1.15, 0.055, 40),
    armorAccentMat
  );
  collarMesh.position.set(0, 1.365, 0.25);
  hullCoreGroup.add(collarMesh);

  // 3D TIG Weld Beads along nose apex & upper glacis seams
  hullCoreGroup.add(
    createWeldBead(
      [
        [-1.13, 0.98, 3.875],
        [0, 0.98, 3.875],
        [1.13, 0.98, 3.875],
      ],
      0.011,
      armorAccentMat,
      20
    )
  );
  for (const side of [1, -1]) {
    hullCoreGroup.add(
      createWeldBead(
        [
          [side * 1.14, 0.98, 3.85],
          [side * 1.14, 1.16, 2.85],
          [side * 1.14, 1.36, 1.75],
        ],
        0.009,
        armorAccentMat,
        18
      )
    );
  }

  // Lower glacis tie-down / shipping eyes & weld strip
  for (const side of [1, -1]) {
    const tieLug = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.12), castArmorMat);
    tieLug.position.set(side * 0.96, 0.56, 3.09);
    tieLug.rotation.x = 0.45;
    hullCoreGroup.add(tieLug);
  }

  // 2. Left & Right Upper Sponsons (x from ±1.14 to ±1.79)
  const sponsonProfileZY = [
    [3.62, 1.04],
    [3.50, 0.96],
    [2.75, 1.12],
    [-3.58, 1.14],
    [-3.93, 1.16],
    [-3.93, 1.42],
    [-1.25, 1.42],
    [-1.20, 1.36],
    [1.75, 1.36],
  ];
  const sponsonGeo = buildHullTubFromZY(sponsonProfileZY, 0.325);

  for (const side of [1, -1]) {
    const sponson = new THREE.Mesh(sponsonGeo, armorMat);
    sponson.position.x = side * 1.465;
    hullCoreGroup.add(sponson);

    // Contoured Sloped Front Fenders + 3 Stamped Longitudinal Ribs + Spring Hinge
    const fenderGroup = new THREE.Group();
    fenderGroup.position.set(side * 1.48, 1.11, 3.62);
    fenderGroup.rotation.x = 0.27;

    const fenderPlate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.042, 0.62), armorAccentMat);
    fenderGroup.add(fenderPlate);

    for (const rx of [-0.20, 0.0, 0.20]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.52), armorMat);
      rib.position.set(rx, 0.025, 0.0);
      fenderGroup.add(rib);
    }

    // Outer & inner fender side gussets
    const gussetGeo = new THREE.BoxGeometry(0.036, 0.16, 0.54);
    const outerGusset = new THREE.Mesh(gussetGeo, armorAccentMat);
    outerGusset.position.set(side * 0.308, -0.075, -0.02);
    const innerGusset = new THREE.Mesh(gussetGeo, armorAccentMat);
    innerGusset.position.set(-side * 0.308, -0.075, -0.02);

    // Front spring-hinge barrel & bolted rubber mudflap
    const hingePin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.64, 10),
      gunmetalMat
    );
    hingePin.rotation.z = Math.PI * 0.5;
    hingePin.position.set(0, -0.015, 0.31);

    const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.25, 0.030), rubberMat);
    mudFlap.position.set(0, -0.15, 0.32);
    mudFlap.rotation.x = -0.34;
    const flapStrip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.038), gunmetalMat);
    flapStrip.position.set(0, -0.04, 0.32);

    fenderGroup.add(outerGusset, innerGusset, hingePin, mudFlap, flapStrip);
    hullCoreGroup.add(fenderGroup);

    // SEPv3 Open-Frame Welded Brush-Guard Cage & Multi-Lamp Headlight Cluster
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 1.46, 1.24, 3.48);

    const hlBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.16), armorAccentMat);
    const mainLed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 0.032, 16),
      headlightLensMat
    );
    mainLed.rotation.x = Math.PI * 0.5;
    mainLed.position.set(side * 0.048, 0.008, 0.075);

    const irDrive = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.032, 14),
      darkIronMat
    );
    irDrive.rotation.x = Math.PI * 0.5;
    irDrive.position.set(-side * 0.052, 0.008, 0.075);

    const blackoutSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.014, 0.02),
      headlightLensMat
    );
    blackoutSlot.position.set(-side * 0.052, -0.03, 0.082);

    // Welded steel brush-guard frame
    const topShield = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.016, 0.22), gunmetalMat);
    topShield.position.set(0, 0.082, 0.03);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.014, 0.018), gunmetalMat);
    botBar.position.set(0, -0.062, 0.13);
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.012, 0.014), gunmetalMat);
    midBar.position.set(0, 0.042, 0.13);
    for (const bx of [-0.14, 0.0, 0.14]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.155, 0.018), gunmetalMat);
      post.position.set(bx, 0.01, 0.13);
      hlGroup.add(post);
    }
    const conduit = createSegmentedConduit(
      [
        [0, -0.02, -0.08],
        [-side * 0.06, -0.02, -0.18],
        [-side * 0.10, -0.03, -0.32],
      ],
      0.012,
      darkIronMat,
      6
    );
    hlGroup.add(hlBase, mainLed, irDrive, blackoutSlot, topShield, botBar, midBar, conduit);
    hullCoreGroup.add(hlGroup);
  }

  // 3. Upper Glacis Anti-Slip Grit Panels & External Fire-Extinguisher Pull Recess
  const glacisAngle = Math.atan2(1.36 - 0.98, 3.88 - 1.75);
  for (const side of [1, -1]) {
    const glacisPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.012, 1.74),
      antiSlipArmorMat
    );
    glacisPad.position.set(side * 0.72, 1.182, 2.78);
    glacisPad.rotation.x = glacisAngle;
    hullCoreGroup.add(glacisPad);

    const sponsonStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.012, 2.55),
      antiSlipArmorMat
    );
    sponsonStrip.position.set(side * 1.47, 1.366, 0.35);
    hullCoreGroup.add(sponsonStrip);
  }

  // External Fire Extinguisher T-Handle Pull Pocket (+X hull roof ahead of turret)
  const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.026, 0.16), darkIronMat);
  fireBox.position.set(0.62, 1.348, 2.15);
  fireBox.rotation.x = glacisAngle;
  const fireHandle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.022), fireHandleMat);
  fireHandle.position.set(0.62, 1.362, 2.15);
  fireHandle.rotation.x = glacisAngle;
  hullCoreGroup.add(fireBox, fireHandle);

  // 4. SEPv3 Heavy Double-Ear Clevis Tow Lugs, Forged D-Shackles & Braided Tow Cables
  for (const side of [1, -1]) {
    const lugGroup = new THREE.Group();
    lugGroup.position.set(side * 0.79, 0.955, 3.86);

    // Twin parallel cast-steel clevis ears
    for (const ex of [-0.042, 0.042]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.26), castArmorMat);
      ear.position.x = ex;
      lugGroup.add(ear);
    }

    const shackle = createDShackle(0.062, 0.019, darkIronMat, gunmetalMat);
    shackle.rotation.y = Math.PI * 0.5;
    shackle.rotation.z = -0.35;
    shackle.position.set(0, -0.025, 0.11);
    lugGroup.add(shackle);
    hullCoreGroup.add(lugGroup);

    // Braided steel recovery cable routed over glacis & sponson deck clips
    const cablePts = [
      [side * 0.80, 1.005, 3.74],
      [side * 1.10, 1.135, 3.12],
      [side * 1.46, 1.392, 2.15],
      [side * 1.62, 1.392, 1.05],
      [side * 1.56, 1.392, -0.25],
    ];
    hullCoreGroup.add(createCableMesh(cablePts, 0.021, cableSteelMat, gunmetalMat, 30));

    for (const zClamp of [2.55, 1.75, 0.45]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.034, 0.065), gunmetalMat);
      clamp.position.set(side * 1.54, 1.388, zClamp);
      hullCoreGroup.add(clamp);
    }
  }

  // Bridge classification disc "80" on starboard front glacis
  const discMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), bridgeClassMat);
  discMesh.position.set(-1.32, 1.08, 3.66);
  discMesh.rotation.x = -0.35;
  hullCoreGroup.add(discMesh);

  // 5. Openable Teardrop Driver's Hatch + Dark Crew Well + 3 M17 Periscopes + DVE Socket
  const driverStation = new THREE.Group();
  driverStation.name = 'DriverStation';
  driverStation.position.set(0, 1.24, 2.55);
  hullCoreGroup.add(driverStation);

  const hatchRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.39, 0.045, 24),
    castArmorMat
  );
  // Dark driver's compartment well visible when hatch opens
  const driverWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.06, 20),
    innerWellMat
  );
  driverWell.position.y = 0.002;
  driverStation.add(hatchRing, driverWell);

  // Forward DVE (Driver's Vision Enhancer) mounting socket ahead of center periscope
  const dveSocket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.036, 0.09), gunmetalMat);
  dveSocket.position.set(0, 0.03, 0.36);
  driverStation.add(dveSocket);

  // Openable Hatch Pivot (pivots cleanly at left-rear hinge without exceeding y=1.35 when closed)
  const driverHatchGroup = new THREE.Group();
  driverHatchGroup.name = 'DriverHatchPivot';
  driverHatchGroup.position.set(0.30, 0.03, -0.14);
  driverStation.add(driverHatchGroup);

  const hatchLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.34, 0.034, 24),
    armorMat
  );
  hatchLid.position.set(-0.30, 0.015, 0.14);
  const innerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.014, 18),
    crashPadMat
  );
  innerPad.position.set(-0.30, -0.005, 0.14);
  const hatchLatch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.07), gunmetalMat);
  hatchLatch.position.set(-0.30, 0.038, -0.08);
  driverHatchGroup.add(hatchLid, innerPad, hatchLatch);

  // 3 wide-angle M17 periscope armored hoods (-22°, 0°, +22°)
  for (const angDeg of [-22, 0, 22]) {
    const pGroup = new THREE.Group();
    const rad = THREE.MathUtils.degToRad(angDeg);
    pGroup.position.set(
      -0.30 + Math.sin(rad) * 0.23,
      0.048,
      0.14 + 0.16 + Math.cos(rad) * 0.055
    );
    pGroup.rotation.y = rad;

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.052, 0.115), castArmorMat);
    const visorRecess = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.036, 0.022), darkIronMat);
    visorRecess.position.set(0, -0.004, 0.048);
    const visorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.028, 0.014), opticGlassMat);
    visorGlass.position.set(0, -0.004, 0.054);
    pGroup.add(hood, visorRecess, visorGlass);
    driverHatchGroup.add(pGroup);
  }

  // 6. Hyper-Detailed Rear Engine Deck (z in [-3.92, -1.25], y = 1.42)
  // Forward left & right AGT1500 intake louver grille doors (22 fine slats + stiffeners)
  for (const side of [1, -1]) {
    const intakeLouver = createLouverBlock(
      0.88,
      1.22,
      22,
      0.010,
      0.44,
      darkIronMat,
      armorAccentMat,
      0.034
    );
    intakeLouver.position.set(side * 0.92, 1.425, -2.18);
    hullCoreGroup.add(intakeLouver);

    // Transverse deck stiffener bars & T-handle latches
    const stiffBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.024, 0.04), armorAccentMat);
    stiffBar.position.set(side * 0.92, 1.44, -2.18);
    hullCoreGroup.add(stiffBar);
  }

  // Central double-leaf transmission & turbine access doors + circular breather dome
  const centerHatch1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.024, 1.15), armorAccentMat);
  centerHatch1.position.set(0, 1.425, -2.15);
  const centerHatch2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.024, 0.88), armorAccentMat);
  centerHatch2.position.set(0, 1.425, -3.28);
  const breatherDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.042, 18),
    castArmorMat
  );
  breatherDome.position.set(0, 1.445, -2.55);
  hullCoreGroup.add(centerHatch1, centerHatch2, breatherDome);

  // SEPv3 Under-Armor APU (UAAPU) compartment hatch & heat-shielded exhaust on left-rear (+X)
  const uaapuGroup = new THREE.Group();
  uaapuGroup.position.set(1.08, 1.425, -3.26);
  const uaapuDeck = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.028, 0.78), armorAccentMat);
  const uaapuExhaust = createLouverBlock(0.36, 0.36, 9, 0.009, 0.48, exhaustSteelMat, darkIronMat, 0.032);
  uaapuExhaust.position.set(0.06, 0.016, -0.14);
  const uaapuLatch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.04), gunmetalMat);
  uaapuLatch.position.set(-0.22, 0.022, 0.22);
  uaapuGroup.add(uaapuDeck, uaapuExhaust, uaapuLatch);
  hullCoreGroup.add(uaapuGroup);

  // 4 Armored Fuel Filler Caps with hinges & padlock tabs
  for (const [fx, fy, fz] of [
    [1.45, 1.37, 2.25],
    [-1.45, 1.37, 2.25],
    [1.48, 1.43, -1.55],
    [-1.48, 1.43, -1.55],
  ]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.094, 0.028, 18), darkIronMat);
    cap.position.set(fx, fy, fz);
    const capLatch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.022, 0.05), gunmetalMat);
    capLatch.position.set(fx, fy + 0.015, fz - 0.08);
    hullCoreGroup.add(cap, capLatch);
  }

  // Instanced bolts across engine deck hatches
  const deckBolts = [];
  for (let z = -3.68; z <= -1.62; z += 0.22) {
    deckBolts.push({ pos: [0.40, 1.44, z] });
    deckBolts.push({ pos: [-0.40, 1.44, z] });
  }
  for (let x = -0.52; x <= 0.52; x += 0.26) {
    deckBolts.push({ pos: [x, 1.44, -2.86] });
    deckBolts.push({ pos: [x, 1.44, -3.68] });
  }
  hullCoreGroup.add(createBoltInstancedMesh(deckBolts, gunmetalMat, 0.011, 0.01));

  // 7. Rear Bulkhead (z = -3.94): 3-Part AGT1500 Turbine Exhaust + Infantry Phone + 4-Lamp Lights
  const rearGroup = new THREE.Group();
  rearGroup.name = 'RearBulkhead';
  hullCoreGroup.add(rearGroup);

  const grillConfigs = [
    { x: 0.92, w: 0.56, h: 0.56 },
    { x: 0.0, w: 1.06, h: 0.56 },
    { x: -0.92, w: 0.56, h: 0.56 },
  ];
  for (const cfg of grillConfigs) {
    const grill = createLouverBlock(
      cfg.w,
      cfg.h,
      14,
      0.012,
      0.46,
      exhaustSteelMat,
      armorAccentMat,
      0.046
    );
    grill.rotation.x = Math.PI * 0.5;
    grill.position.set(cfg.x, 1.07, -3.945);
    rearGroup.add(grill);
  }

  // Center plume-deflector mounting post & heavy door hinges
  for (const hx of [-1.22, -0.56, 0.0, 0.56, 1.22]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.58, 0.06), armorAccentMat);
    post.position.set(hx, 1.07, -3.945);
    rearGroup.add(post);
  }

  // Starboard (-X): Sloped-top Infantry Communication Phone Box + armored conduit
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-1.38, 1.04, -3.96);
  const phoneBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.27, 0.11), armorAccentMat);
  const phoneRoof = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.13), castArmorMat);
  phoneRoof.position.y = 0.14;
  phoneRoof.rotation.x = -0.22;
  const phoneLatch = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.08, 0.03), gunmetalMat);
  phoneLatch.position.set(0.09, 0, -0.06);
  phoneGroup.add(phoneBox, phoneRoof, phoneLatch);
  rearGroup.add(phoneGroup);

  // Port (+X): NATO slave start receptacle + UAAPU rear cooling vent + unit stencil
  const slaveBox = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.18, 0.09), darkIronMat);
  slaveBox.position.set(1.36, 1.08, -3.95);
  const slaveSocket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14),
    gunmetalMat
  );
  slaveSocket.rotation.x = Math.PI * 0.5;
  slaveSocket.position.set(1.36, 1.08, -4.00);
  rearGroup.add(slaveBox, slaveSocket);

  const rearStencil = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), stencilDecalMat);
  rearStencil.rotation.y = Math.PI;
  rearStencil.position.set(1.38, 0.88, -3.936);
  rearGroup.add(rearStencil);

  // Recessed 4-Lamp Armored Tail-Light Clusters, Mudflaps & Recovery D-Shackles
  for (const side of [1, -1]) {
    const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.095), armorAccentMat);
    tailHousing.position.set(side * 1.56, 1.24, -3.95);
    const tailRed = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.048, 0.025), tailLightMat);
    tailRed.position.set(side * 1.56 + 0.055, 1.24, -3.996);
    const tailBlackout = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.048, 0.025), darkIronMat);
    tailBlackout.position.set(side * 1.56 - 0.045, 1.24, -3.996);
    const tailGuard = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.015, 0.03), gunmetalMat);
    tailGuard.position.set(side * 1.56, 1.29, -4.00);
    rearGroup.add(tailHousing, tailRed, tailBlackout, tailGuard);

    const rearFlap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.032), rubberMat);
    rearFlap.position.set(side * 1.49, 0.90, -3.95);
    rearFlap.rotation.x = 0.14;
    const flapRetainer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), gunmetalMat);
    flapRetainer.position.set(side * 1.49, 1.05, -3.95);
    rearGroup.add(rearFlap, flapRetainer);

    const rLug = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.15), castArmorMat);
    rLug.position.set(side * 0.76, 0.65, -3.92);
    const rShackle = createDShackle(0.058, 0.018, darkIronMat, gunmetalMat);
    rShackle.rotation.y = -Math.PI * 0.5;
    rShackle.position.set(side * 0.76, 0.63, -4.02);
    rearGroup.add(rLug, rShackle);
  }

  // Central Forged Rotating Tow Pintle
  const pintleBase = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.12), castArmorMat);
  pintleBase.position.set(0, 0.66, -3.94);
  const pintleHook = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 8, 16), darkIronMat);
  pintleHook.rotation.y = Math.PI * 0.5;
  pintleHook.position.set(0, 0.66, -4.03);
  rearGroup.add(pintleBase, pintleHook);

  // 8. Authentic 7-Segment NBS Ballistic Side Skirts (Chamfered #1, Stepped #6, Perforated #7)
  const leftSkirtsGroup = new THREE.Group();
  leftSkirtsGroup.name = 'LeftSkirts';
  const rightSkirtsGroup = new THREE.Group();
  rightSkirtsGroup.name = 'RightSkirts';
  root.add(leftSkirtsGroup, rightSkirtsGroup);

  const skirtSegments = [
    { zStart: 3.55, zEnd: 2.60, yBot: 0.50, yTop: 1.28, chamferFront: true },
    { zStart: 2.58, zEnd: 1.62, yBot: 0.50, yTop: 1.28 },
    { zStart: 1.60, zEnd: 0.64, yBot: 0.50, yTop: 1.28 },
    { zStart: 0.62, zEnd: -0.34, yBot: 0.50, yTop: 1.28 },
    { zStart: -0.36, zEnd: -1.32, yBot: 0.50, yTop: 1.28 },
    { zStart: -1.34, zEnd: -2.40, yBot: 0.62, yTop: 1.34, stepped: true },
    { zStart: -2.42, zEnd: -3.68, yBot: 0.66, yTop: 1.34, sprocketAccess: true },
  ];

  const skirtBoltsLeft = [];
  const skirtBoltsRight = [];

  for (const side of [1, -1]) {
    const targetGroup = side === 1 ? leftSkirtsGroup : rightSkirtsGroup;
    const boltList = side === 1 ? skirtBoltsLeft : skirtBoltsRight;

    skirtSegments.forEach((seg, idx) => {
      const len = seg.zStart - seg.zEnd;
      const h = seg.yTop - seg.yBot;
      const zCenter = (seg.zStart + seg.zEnd) * 0.5;
      const yCenter = (seg.yTop + seg.yBot) * 0.5;

      let plateGeo;
      if (seg.chamferFront) {
        // Skirt #1: 40° chamfered front-lower corner matching front idler profile
        // Local coords in plate plane: X maps to -Z when rotated PI/2 around Y!
        //Wait: rotation.y = +PI/2 maps +X_local -> -Z_world, and -X_local -> +Z_world.
        const pts = [
          [-len * 0.5, 0.04],             // Front chamfered corner (+Z)
          [-len * 0.16, -h * 0.5],        // Bottom front bevel end
          [len * 0.5 - 0.01, -h * 0.5],   // Bottom rear
          [len * 0.5, h * 0.5],           // Top rear
          [-len * 0.5, h * 0.5],          // Top front
        ];
        plateGeo = createBeveledPlate(pts, 0.068, 0.008, 0.008);
      } else if (seg.sprocketAccess) {
        // Skirt #7: Punched circular sprocket hub inspection port + 2 crew step footholds
        const outer = [
          [-len * 0.5, -h * 0.5],
          [len * 0.5 - 0.04, -h * 0.5],
          [len * 0.5, -h * 0.25],
          [len * 0.5, h * 0.5],
          [-len * 0.5, h * 0.5],
        ];
        // Circular port around sprocket center (z = -3.32 -> local_x = -( -3.32 - zCenter ) = +0.27)
        const portX = -(SPROCKET_Z_REF - zCenter);
        const portY = 0.72 - yCenter;
        const portLoop = [];
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          portLoop.push([portX + Math.cos(a) * 0.16, portY + Math.sin(a) * 0.16]);
        }
        // Crew step foothold cutout ahead of sprocket
        const stepHole = [
          [-len * 0.34, -h * 0.28],
          [-len * 0.14, -h * 0.28],
          [-len * 0.14, -h * 0.06],
          [-len * 0.34, -h * 0.06],
        ];
        plateGeo = createPerforatedPlate(outer, [portLoop, stepHole], 0.056, 0.006, 0.006);
      } else {
        const pts = [
          [-len * 0.5 + 0.01, -h * 0.5],
          [len * 0.5 - 0.01, -h * 0.5],
          [len * 0.5, h * 0.5],
          [-len * 0.5, h * 0.5],
        ];
        plateGeo = createBeveledPlate(pts, 0.068, 0.008, 0.008);
      }

      const plate = new THREE.Mesh(plateGeo, armorMat);
      plate.rotation.y = Math.PI * 0.5;
      plate.position.set(side * 1.815, yCenter, zCenter);
      targetGroup.add(plate);

      // Top twin-knuckle hinge brackets + locking pins
      for (const zOff of [-len * 0.32, len * 0.32]) {
        const hinge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.095, 10),
          gunmetalMat
        );
        hinge.rotation.x = Math.PI * 0.5;
        hinge.position.set(side * 1.81, seg.yTop + 0.012, zCenter + zOff);
        targetGroup.add(hinge);
      }

      // Recessed circular lifting sockets on heavy panels #2-#5
      if (idx >= 1 && idx <= 4) {
        const liftSocket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.016, 12),
          darkIronMat
        );
        liftSocket.rotation.z = Math.PI * 0.5;
        liftSocket.position.set(side * 1.852, yCenter, zCenter);
        targetGroup.add(liftSocket);
      }

      // Skirt bolts
      for (const zB of [zCenter - len * 0.36, zCenter, zCenter + len * 0.36]) {
        boltList.push({
          pos: [side * 1.856, seg.yTop - 0.06, zB],
          rot: [0, 0, side * Math.PI * 0.5],
        });
        boltList.push({
          pos: [side * 1.856, seg.yBot + 0.07, zB],
          rot: [0, 0, side * Math.PI * 0.5],
        });
      }
    });

    // Tactical chevron decal on skirt #3 & unit stencil on skirt #4
    const chev = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), chevronDecalMat);
    chev.rotation.y = side * Math.PI * 0.5;
    chev.position.set(side * 1.858, 0.90, 1.12);
    targetGroup.add(chev);

    const stencil = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.29), stencilDecalMat);
    stencil.rotation.y = side * Math.PI * 0.5;
    stencil.position.set(side * 1.858, 0.90, 0.14);
    targetGroup.add(stencil);
  }

  leftSkirtsGroup.add(createBoltInstancedMesh(skirtBoltsLeft, gunmetalMat, 0.011, 0.014));
  rightSkirtsGroup.add(createBoltInstancedMesh(skirtBoltsRight, gunmetalMat, 0.011, 0.014));

  // 9. Toggleable M19 ARAT-1 Explosive Reactive Armor Tiles on Skirts #1 - #5
  const aratGroup = new THREE.Group();
  aratGroup.name = 'ARAT_ReactiveArmor';
  root.add(aratGroup);

  const tileGeo = createBeveledPlate(
    [
      [-0.125, -0.145],
      [0.125, -0.145],
      [0.125, 0.145],
      [-0.125, 0.145],
    ],
    0.056,
    0.008,
    0.008
  );

  const tileCols = [];
  for (let s = 0; s < 5; s++) {
    const seg = skirtSegments[s];
    const zSpan = seg.zStart - seg.zEnd - 0.10;
    const zMid = (seg.zStart + seg.zEnd) * 0.5;
    for (let c = -1; c <= 1; c++) {
      tileCols.push(zMid + c * (zSpan / 3));
    }
  }

  const totalAratTiles = tileCols.length * 2 * 2;
  const aratInstanced = new THREE.InstancedMesh(tileGeo, armorAccentMat, totalAratTiles);
  const dummy = new THREE.Object3D();
  const aratBolts = [];
  let tIdx = 0;

  for (const side of [1, -1]) {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.04, 4.82), gunmetalMat);
    topRail.position.set(side * 1.858, 1.21, 1.11);
    const botRail = topRail.clone();
    botRail.position.y = 0.60;
    aratGroup.add(topRail, botRail);

    for (const zTile of tileCols) {
      for (const yTile of [1.04, 0.72]) {
        dummy.position.set(side * 1.884, yTile, zTile);
        dummy.rotation.set(0, side * Math.PI * 0.5, side * 0.08);
        dummy.updateMatrix();
        aratInstanced.setMatrixAt(tIdx++, dummy.matrix);

        aratBolts.push({
          pos: [side * 1.918, yTile + 0.09, zTile - 0.08],
          rot: [0, 0, side * Math.PI * 0.5],
        });
        aratBolts.push({
          pos: [side * 1.918, yTile - 0.09, zTile + 0.08],
          rot: [0, 0, side * Math.PI * 0.5],
        });
      }
    }
  }
  aratInstanced.instanceMatrix.needsUpdate = true;
  aratGroup.add(aratInstanced);
  aratGroup.add(createBoltInstancedMesh(aratBolts, gunmetalMat, 0.009, 0.012));

  enableShadows(root, true, true);

  return {
    root,
    hullCoreGroup,
    leftSkirtsGroup,
    rightSkirtsGroup,
    aratGroup,
    driverHatchGroup,
  };
}

const SPROCKET_Z_REF = -3.32;
