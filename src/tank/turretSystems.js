import * as THREE from 'three';
import {
  createLoftedPrism,
  createPerforatedPlate,
  createSegmentedConduit,
  createBoltInstancedMesh,
  enableShadows,
} from '../utils/geometryHelpers.js';

/**
 * Builds hyper-detailed M1A2 SEPv3 turret roof systems, openable hatches,
 * GPS doghouse with articulated ballistic doors, CITV with wiper & cooling fins,
 * CROWS-LP (.50 cal M2A1 + 3-lens TIM pod + recoil dampers + feed chute),
 * Loader's skate-ring M240B with brass belt & ballistic-glass gun shields,
 * M250 launchers + ammo storage boxes, bustle rack/BRE/CIPs/stowage, and JBC-P dome.
 */
export function createTurretSystemsAssembly(materials) {
  const root = new THREE.Group();
  root.name = 'TurretSystems';

  const {
    armorMat,
    armorAccentMat,
    castArmorMat,
    cipPanelMat,
    gunmetalMat,
    darkIronMat,
    rubberMat,
    brassAmmoMat,
    opticGlassMat,
    ballisticGlassMat,
    stowageFabricMat,
    stowageCaseMat,
    innerWellMat,
    crashPadMat,
    vs17PanelMat,
  } = materials;

  // 1. Gunner's Primary Sight (GPS) Tapered Doghouse & Articulated Ballistic Doors (-X)
  const gpsGroup = new THREE.Group();
  gpsGroup.name = 'GPS_Doghouse';
  gpsGroup.position.set(-0.68, 1.05, 0.96);

  const gpsBodyGeo = createLoftedPrism(
    [
      [0.24, 0.28],
      [-0.24, 0.28],
      [-0.26, -0.28],
      [0.26, -0.28],
    ],
    [
      [0.22, 0.24],
      [-0.22, 0.24],
      [-0.24, -0.26],
      [0.24, -0.26],
    ],
    0,
    0.35
  );
  const gpsBody = new THREE.Mesh(gpsBodyGeo, armorMat);
  const gpsTopCover = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.032, 0.54), armorAccentMat);
  gpsTopCover.position.y = 0.36;
  const gpsRecess = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.06), darkIronMat);
  gpsRecess.position.set(0, 0.19, 0.25);
  const gpsOpticMain = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.024), opticGlassMat);
  gpsOpticMain.position.set(-0.055, 0.19, 0.275);
  const gpsOpticDay = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.024, 16),
    opticGlassMat
  );
  gpsOpticDay.rotation.x = Math.PI * 0.5;
  gpsOpticDay.position.set(0.105, 0.21, 0.275);
  const gpsOpticLRF = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.024, 12),
    opticGlassMat
  );
  gpsOpticLRF.rotation.x = Math.PI * 0.5;
  gpsOpticLRF.position.set(0.105, 0.12, 0.275);

  const gpsBolts = [];
  for (const bx of [-0.19, 0, 0.19]) {
    gpsBolts.push({ pos: [bx, 0.378, 0.22] });
    gpsBolts.push({ pos: [bx, 0.378, -0.22] });
  }
  gpsGroup.add(createBoltInstancedMesh(gpsBolts, gunmetalMat, 0.008, 0.01));

  // Articulated Twin Ballistic Shutter Doors
  const gpsDoorLeftPivot = new THREE.Group();
  gpsDoorLeftPivot.position.set(0.22, 0.19, 0.27);
  const gpsDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.25, 0.028), armorAccentMat);
  gpsDoorLeft.position.set(-0.10, 0, 0.014);
  gpsDoorLeftPivot.add(gpsDoorLeft);
  gpsDoorLeftPivot.rotation.y = 1.95; // Open by default

  const gpsDoorRightPivot = new THREE.Group();
  gpsDoorRightPivot.position.set(-0.22, 0.19, 0.27);
  const gpsDoorRight = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.25, 0.028), armorAccentMat);
  gpsDoorRight.position.set(0.10, 0, 0.014);
  gpsDoorRightPivot.add(gpsDoorRight);
  gpsDoorRightPivot.rotation.y = -1.95;

  gpsGroup.add(
    gpsBody,
    gpsTopCover,
    gpsRecess,
    gpsOpticMain,
    gpsOpticDay,
    gpsOpticLRF,
    gpsDoorLeftPivot,
    gpsDoorRightPivot
  );
  root.add(gpsGroup);

  // 2. CITV (Commander's Independent Thermal Viewer) with Cooling Fins & Wiper (+X)
  const citvBase = new THREE.Group();
  citvBase.name = 'CITV_Station';
  citvBase.position.set(0.72, 1.05, 0.90);

  const citvCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.23, 0.10, 20),
    castArmorMat
  );
  citvCollar.position.y = 0.05;
  citvBase.add(citvCollar);

  const citvPivot = new THREE.Group();
  citvPivot.name = 'CITV_Head';
  citvPivot.position.y = 0.10;
  citvBase.add(citvPivot);

  const citvHeadBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.195, 0.26, 8),
    armorMat
  );
  citvHeadBody.position.y = 0.13;
  const citvBrow = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.048, 0.23), armorAccentMat);
  citvBrow.position.set(0, 0.265, 0.055);
  const citvRecess = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.04), darkIronMat);
  citvRecess.position.set(0, 0.15, 0.165);
  const citvWindow = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.125, 0.024), opticGlassMat);
  citvWindow.position.set(0, 0.15, 0.182);
  // Window wiper arm & rear cooling fins
  const citvWiper = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.012), darkIronMat);
  citvWiper.position.set(0.06, 0.15, 0.198);
  citvWiper.rotation.z = 0.22;
  for (let f = -2; f <= 2; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.05), gunmetalMat);
    fin.position.set(f * 0.045, 0.14, -0.185);
    citvPivot.add(fin);
  }
  citvPivot.add(citvHeadBody, citvBrow, citvRecess, citvWindow, citvWiper);
  root.add(citvBase);

  // 3. Commander's Cupola + Openable Armored Hatch + 8 Framed Periscopes (-X)
  const cmdrCupola = new THREE.Group();
  cmdrCupola.name = 'CommanderCupola';
  cmdrCupola.position.set(-0.65, 1.08, -0.14);

  const cupolaRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.39, 0.15, 8),
    castArmorMat
  );
  cupolaRing.position.y = 0.075;
  const cmdrWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18),
    innerWellMat
  );
  cmdrWell.position.y = 0.135;
  cmdrCupola.add(cupolaRing, cmdrWell);

  // 8 framed & brow-guarded cupola vision blocks
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const vGroup = new THREE.Group();
    vGroup.position.set(Math.sin(a) * 0.355, 0.095, Math.cos(a) * 0.355);
    vGroup.rotation.y = a;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.085, 0.042), gunmetalMat);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.055, 0.022), opticGlassMat);
    glass.position.z = 0.015;
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.018, 0.055), armorAccentMat);
    brow.position.set(0, 0.045, 0.012);
    vGroup.add(frame, glass, brow);
    cmdrCupola.add(vGroup);
  }

  // Openable Commander Hatch Pivot (rear hinge)
  const cmdrHatchPivot = new THREE.Group();
  cmdrHatchPivot.name = 'CommanderHatchPivot';
  cmdrHatchPivot.position.set(0, 0.155, -0.32);
  cmdrCupola.add(cmdrHatchPivot);

  const cmdrLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.315, 0.325, 0.038, 18),
    armorMat
  );
  cmdrLid.position.set(0, 0.018, 0.32);
  const cmdrPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.016, 16),
    crashPadMat
  );
  cmdrPad.position.set(0, -0.004, 0.32);
  const cmdrHandle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.03), gunmetalMat);
  cmdrHandle.position.set(0, 0.046, 0.52);
  cmdrHatchPivot.add(cmdrLid, cmdrPad, cmdrHandle);
  root.add(cmdrCupola);

  // 4. Hyper-Detailed SEPv3 CROWS-LP (.50 cal M2A1 RWS) ahead of Commander's Cupola
  const crowsMount = new THREE.Group();
  crowsMount.position.set(-0.63, 1.07, 0.34);

  const crowsPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.185, 0.14, 16),
    castArmorMat
  );
  crowsPedestal.position.y = 0.07;
  crowsMount.add(crowsPedestal);

  // Power conduit entering CROWS-LP base
  crowsMount.add(
    createSegmentedConduit(
      [
        [0.14, 0.02, -0.10],
        [0.12, 0.08, -0.04],
        [0.08, 0.14, 0.0],
      ],
      0.015,
      darkIronMat,
      8
    )
  );

  const crowsAzimuthGroup = new THREE.Group();
  crowsAzimuthGroup.name = 'CROWS_LP_Azimuth';
  crowsAzimuthGroup.position.y = 0.14;
  crowsMount.add(crowsAzimuthGroup);

  const crowsBaseDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.185, 0.055, 18),
    gunmetalMat
  );
  crowsBaseDeck.position.y = 0.028;
  const servoMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.12, 12),
    darkIronMat
  );
  servoMotor.position.set(0.12, 0.09, -0.12);
  crowsAzimuthGroup.add(crowsBaseDeck, servoMotor);

  for (const dx of [-0.15, 0.15]) {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.16), armorAccentMat);
    upright.position.set(dx, 0.16, -0.02);
    crowsAzimuthGroup.add(upright);
  }

  // Ribbed 400-rd .50 cal armored ammo box + segmented flexible feed chute
  const ammoChest = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.22, 0.29), armorMat);
  ammoChest.position.set(-0.245, 0.15, -0.02);
  const chestLatch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.05), gunmetalMat);
  chestLatch.position.set(-0.335, 0.17, -0.02);
  const feedChute = createSegmentedConduit(
    [
      [-0.18, 0.23, -0.01],
      [-0.13, 0.26, -0.01],
      [-0.07, 0.26, -0.01],
    ],
    0.028,
    brassAmmoMat,
    6
  );
  crowsAzimuthGroup.add(ammoChest, chestLatch, feedChute);

  const crowsElevationGroup = new THREE.Group();
  crowsElevationGroup.name = 'CROWS_LP_Elevation';
  crowsElevationGroup.position.set(0, 0.25, -0.02);
  crowsAzimuthGroup.add(crowsElevationGroup);

  // EO/IR Multi-Sensor Pod (+X side): 3 distinct lenses (FLIR + Day + LRF) + cooling fins
  const sensorPod = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.185, 0.24), armorAccentMat);
  sensorPod.position.set(0.185, 0.02, 0.04);
  const sensorBezel = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.03), darkIronMat);
  sensorBezel.position.set(0.185, 0.02, 0.155);
  const lensFLIR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.02, 14),
    opticGlassMat
  );
  lensFLIR.rotation.x = Math.PI * 0.5;
  lensFLIR.position.set(0.16, 0.04, 0.168);
  const lensDay = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.02), opticGlassMat);
  lensDay.position.set(0.22, 0.04, 0.168);
  const lensLRF = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12),
    opticGlassMat
  );
  lensLRF.rotation.x = Math.PI * 0.5;
  lensLRF.position.set(0.19, -0.03, 0.168);
  crowsElevationGroup.add(sensorPod, sensorBezel, lensFLIR, lensDay, lensLRF);

  // M2A1 .50 cal HMG + Twin Hydraulic Recoil Dampers + Perforated Cooling Jacket
  const m2Receiver = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.115, 0.42), gunmetalMat);
  m2Receiver.position.set(-0.01, 0.02, 0.02);
  const m2TopCover = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.34), darkIronMat);
  m2TopCover.position.set(-0.01, 0.085, 0.02);
  const m2Solenoid = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.08), darkIronMat);
  m2Solenoid.position.set(-0.01, 0.02, -0.22);

  // Twin under-receiver hydraulic recoil damper tubes
  for (const rx of [-0.042, 0.022]) {
    const damper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10),
      gunmetalMat
    );
    damper.rotation.x = Math.PI * 0.5;
    damper.position.set(rx, -0.045, 0.18);
    crowsElevationGroup.add(damper);
  }

  // Perforated barrel cooling jacket (sleeve + dark vent bands)
  const m2Jacket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.030, 0.030, 0.28, 14),
    gunmetalMat
  );
  m2Jacket.rotation.x = Math.PI * 0.5;
  m2Jacket.position.set(-0.01, 0.03, 0.36);
  for (let v = 0; v < 6; v++) {
    const ventRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.031, 0.018, 12),
      darkIronMat
    );
    ventRing.rotation.x = Math.PI * 0.5;
    ventRing.position.set(-0.01, 0.03, 0.25 + v * 0.044);
    crowsElevationGroup.add(ventRing);
  }

  const m2Barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.017, 0.62, 14),
    gunmetalMat
  );
  m2Barrel.rotation.x = Math.PI * 0.5;
  m2Barrel.position.set(-0.01, 0.03, 0.72);
  const m2FlashHider = new THREE.Mesh(
    new THREE.CylinderGeometry(0.021, 0.016, 0.075, 12),
    darkIronMat
  );
  m2FlashHider.rotation.x = Math.PI * 0.5;
  m2FlashHider.position.set(-0.01, 0.03, 1.04);

  crowsElevationGroup.add(m2Receiver, m2TopCover, m2Solenoid, m2Jacket, m2Barrel, m2FlashHider);
  root.add(crowsMount);

  // 5. Loader's Openable Hatch + Skate-Ring M240B + Brass Belt + SEPv3 Ballistic Glass Shields (+X)
  const loaderGroup = new THREE.Group();
  loaderGroup.name = 'LoaderStation';
  loaderGroup.position.set(0.62, 1.08, -0.15);

  const lRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.07, 24),
    castArmorMat
  );
  lRing.position.y = 0.035;
  const loaderWell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.04, 18),
    innerWellMat
  );
  loaderWell.position.y = 0.052;
  loaderGroup.add(lRing, loaderWell);

  // Openable Loader Hatch Pivot (rear hinge)
  const loaderHatchPivot = new THREE.Group();
  loaderHatchPivot.name = 'LoaderHatchPivot';
  loaderHatchPivot.position.set(0, 0.072, -0.29);
  loaderGroup.add(loaderHatchPivot);

  const lHatch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.295, 0.305, 0.035, 22),
    armorMat
  );
  lHatch.position.set(0, 0.016, 0.29);
  const lPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.23, 0.015, 16),
    crashPadMat
  );
  lPad.position.set(0, -0.004, 0.29);
  loaderHatchPivot.add(lHatch, lPad);

  // Full 360° Skate Rail Ring & Rotating Carriage
  const skateRail = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.016, 8, 32),
    gunmetalMat
  );
  skateRail.rotation.x = Math.PI * 0.5;
  skateRail.position.y = 0.08;
  loaderGroup.add(skateRail);

  const m240Group = new THREE.Group();
  m240Group.position.set(0.14, 0.25, 0.32);
  m240Group.rotation.y = 0.16;

  const pintle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 10), gunmetalMat);
  pintle.position.y = -0.11;
  const m240Rec = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.38), gunmetalMat);
  const m240Stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.085, 0.22), darkIronMat);
  m240Stock.position.set(0, -0.015, -0.28);
  const m240Barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.013, 0.50, 12),
    darkIronMat
  );
  m240Barrel.rotation.x = Math.PI * 0.5;
  m240Barrel.position.set(0, 0.016, 0.39);
  const m240Gas = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.010, 0.34, 8),
    gunmetalMat
  );
  m240Gas.rotation.x = Math.PI * 0.5;
  m240Gas.position.set(0, -0.015, 0.30);

  // 200-rd Ammo Box + Exposed Brass 7.62mm Cartridge Belt feeding into receiver!
  const m240Ammo = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.16), stowageCaseMat);
  m240Ammo.position.set(0.085, -0.02, 0.02);
  const brassBelt = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.07), brassAmmoMat);
  brassBelt.position.set(0.05, 0.032, 0.02);
  brassBelt.rotation.z = -0.35;

  // SEPv3 Armored Steel Lower Shields + Perforated Steel Frames holding Thick Ballistic Glass Blocks
  const frameOuter = [
    [-0.085, -0.09],
    [0.085, -0.09],
    [0.085, 0.09],
    [-0.085, 0.09],
  ];
  const frameHole = [
    [-0.062, -0.066],
    [0.062, -0.066],
    [0.062, 0.066],
    [-0.062, 0.066],
  ];
  const glassFrameGeo = createPerforatedPlate(frameOuter, [frameHole], 0.024, 0.003, 0.003);

  for (const sSide of [1, -1]) {
    const steelShield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.026), armorMat);
    steelShield.position.set(sSide * 0.15, 0.02, 0.14);
    steelShield.rotation.y = -sSide * 0.28;

    const glassFrame = new THREE.Mesh(glassFrameGeo, armorAccentMat);
    glassFrame.position.set(sSide * 0.15, 0.22, 0.14);
    glassFrame.rotation.y = -sSide * 0.28;

    const glassBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.124, 0.132, 0.020),
      ballisticGlassMat
    );
    glassBlock.position.set(sSide * 0.15, 0.22, 0.14);
    glassBlock.rotation.y = -sSide * 0.28;

    m240Group.add(steelShield, glassFrame, glassBlock);
  }
  const frontLowerShield = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.026), armorAccentMat);
  frontLowerShield.position.set(0, -0.09, 0.18);
  m240Group.add(
    pintle,
    m240Rec,
    m240Stock,
    m240Barrel,
    m240Gas,
    m240Ammo,
    brassBelt,
    frontLowerShield
  );
  loaderGroup.add(m240Group);
  root.add(loaderGroup);

  // 6. Dual 6-Tube M250 Smoke Grenade Launchers + Cheek Ready-Ammo Storage Boxes
  for (const side of [1, -1]) {
    const smokeGroup = new THREE.Group();
    smokeGroup.position.set(side * 1.44, 0.68, 0.72);
    smokeGroup.rotation.y = side * 0.48;

    const mountBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.24), castArmorMat);
    smokeGroup.add(mountBox);

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.22, 12),
          gunmetalMat
        );
        tube.rotation.x = Math.PI * 0.5 - (0.35 + row * 0.18);
        tube.rotation.z = (col - 1) * -0.14;
        tube.position.set(side * 0.04, 0.04 + row * 0.085, 0.10 + (col - 1) * 0.02);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.034, 0.034, 0.022, 12),
          rubberMat
        );
        cap.position.y = 0.115;
        tube.add(cap);
        smokeGroup.add(tube);
      }
    }
    root.add(smokeGroup);

    // Armored Smoke-Grenade Ready-Storage Box directly behind launcher on turret cheek
    const smokeAmmoBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.42), armorAccentMat);
    smokeAmmoBox.position.set(side * 1.54, 0.64, 0.24);
    const smokeBoxLatch = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.06), gunmetalMat);
    smokeBoxLatch.position.set(side * 1.625, 0.66, 0.24);
    root.add(smokeAmmoBox, smokeBoxLatch);
  }

  // 7. Tubular Bustle Rack, Bustle Rack Extension (BRE) & Louvered CIP Panels
  const bustleRackGroup = new THREE.Group();
  bustleRackGroup.name = 'BustleRack';
  root.add(bustleRackGroup);

  const railR = 0.018;
  for (const side of [1, -1]) {
    for (const ry of [0.36, 0.94]) {
      const sideBar = new THREE.Mesh(
        new THREE.CylinderGeometry(railR, railR, 2.25, 10),
        armorAccentMat
      );
      sideBar.rotation.x = Math.PI * 0.5;
      sideBar.position.set(side * 1.44, ry, -2.18);
      bustleRackGroup.add(sideBar);
    }
    for (const sz of [-1.25, -2.05, -2.88, -3.28]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(railR, railR, 0.62, 10),
        armorAccentMat
      );
      post.position.set(side * 1.44, 0.65, sz);
      bustleRackGroup.add(post);
    }
    // Triangular mounting gussets anchoring rack to bustle wall
    for (const gz of [-1.45, -2.65]) {
      const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), gunmetalMat);
      gusset.position.set(side * 1.36, 0.36, gz);
      bustleRackGroup.add(gusset);
    }
  }

  for (const ry of [0.36, 0.94]) {
    const rearBar = new THREE.Mesh(
      new THREE.CylinderGeometry(railR, railR, 2.88, 10),
      armorAccentMat
    );
    rearBar.rotation.z = Math.PI * 0.5;
    rearBar.position.set(0, ry, -3.28);
    bustleRackGroup.add(rearBar);

    const breBar = new THREE.Mesh(
      new THREE.CylinderGeometry(railR * 0.9, railR * 0.9, 2.38, 10),
      armorAccentMat
    );
    breBar.rotation.z = Math.PI * 0.5;
    breBar.position.set(0, ry + (ry < 0.5 ? 0.04 : 0), -3.58);
    bustleRackGroup.add(breBar);
  }
  for (const sx of [-1.18, -0.45, 0.45, 1.18]) {
    const brePost = new THREE.Mesh(
      new THREE.CylinderGeometry(railR * 0.9, railR * 0.9, 0.56, 10),
      armorAccentMat
    );
    brePost.position.set(sx, 0.67, -3.58);
    bustleRackGroup.add(brePost);
  }
  const rackFloor = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.022, 0.62), darkIronMat);
  rackFloor.position.set(0, 0.36, -3.26);
  bustleRackGroup.add(rackFloor);

  // Left & Right + Rear Louvered Combat Identification Panels (CIPs)
  for (const side of [1, -1]) {
    const cipFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.88), armorAccentMat);
    cipFrame.position.set(side * 1.47, 0.65, -2.05);
    cipFrame.rotation.z = side * 0.14;
    const cipLouvers = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.38, 0.82), cipPanelMat);
    cipLouvers.position.set(side * 1.485, 0.65, -2.05);
    cipLouvers.rotation.z = side * 0.14;
    root.add(cipFrame, cipLouvers);
  }
  const rearCipFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.036), armorAccentMat);
  rearCipFrame.position.set(0, 0.66, -3.59);
  const rearCipLouvers = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.32, 0.022), cipPanelMat);
  rearCipLouvers.position.set(0, 0.66, -3.605);
  bustleRackGroup.add(rearCipFrame, rearCipLouvers);

  // 8. Toggleable Bustle Stowage (Dished Spare Wheel, Ribbed Jerrycans, Cases, VS-17 Panel)
  const stowageGroup = new THREE.Group();
  stowageGroup.name = 'BustleStowage';
  root.add(stowageGroup);

  // Dished spare roadwheel with central hub & 10 lug bolts strapped to port (+X) rail
  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.15, 22), armorMat);
  spareRim.rotation.z = Math.PI * 0.5;
  spareRim.position.set(1.53, 0.68, -1.25);
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.13, 24), rubberMat);
  spareTire.rotation.z = Math.PI * 0.5;
  spareTire.position.set(1.53, 0.68, -1.25);
  const spareCenter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.17, 14),
    darkIronMat
  );
  spareCenter.rotation.z = Math.PI * 0.5;
  spareCenter.position.set(1.53, 0.68, -1.25);
  stowageGroup.add(spareRim, spareTire, spareCenter);

  // Ribbed Scepter 5-gal jerrycans with triple handles
  for (const cx of [-1.05, -0.78, 0.82, 1.08]) {
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.32), stowageCaseMat);
    can.position.set(cx, 0.60, -3.12);
    const canHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.20), darkIronMat);
    canHandle.position.set(cx, 0.82, -3.12);
    const canSpout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.028, 0.04, 10),
      darkIronMat
    );
    canSpout.position.set(cx, 0.83, -3.00);
    stowageGroup.add(can, canHandle, canSpout);
  }
  const caseMain = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 0.44), stowageCaseMat);
  caseMain.position.set(0, 0.54, -3.18);

  const bedroll1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.72, 14),
    stowageFabricMat
  );
  bedroll1.rotation.z = Math.PI * 0.5;
  bedroll1.position.set(-0.35, 0.66, -3.44);
  const bedroll2 = bedroll1.clone();
  bedroll2.position.set(0.45, 0.66, -3.44);

  // Folded high-visibility orange-red VS-17 air-recognition panel strapped onto bustle stowage
  const vs17 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.032, 0.34), vs17PanelMat);
  vs17.position.set(0.02, 0.72, -3.18);
  vs17.rotation.y = 0.08;
  stowageGroup.add(caseMain, bedroll1, bedroll2, vs17);

  // 9. Roof JBC-P / Blue Force Tracker Dome + Crosswind Mast + 2 Dynamic Whip Antennas
  const jbcpDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    armorAccentMat
  );
  jbcpDome.position.set(0.0, 1.09, -0.58);
  const jbcpBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.125, 0.04, 16),
    gunmetalMat
  );
  jbcpBase.position.set(0.0, 1.09, -0.58);
  root.add(jbcpDome, jbcpBase);

  const windMast = new THREE.Group();
  windMast.position.set(0.92, 1.08, -2.62);
  const mastPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, 0.46, 12),
    armorAccentMat
  );
  mastPole.position.y = 0.23;
  const mastHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.11, 14),
    gunmetalMat
  );
  mastHead.position.y = 0.48;
  // 3 ultrasonic anemometer sensor prongs
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), darkIronMat);
    prong.position.set(Math.cos(a) * 0.032, 0.56, Math.sin(a) * 0.032);
    windMast.add(prong);
  }
  windMast.add(mastPole, mastHead);
  root.add(windMast);

  const antennaPivots = [];
  for (const side of [1, -1]) {
    const antBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.062, 0.12, 14),
      darkIronMat
    );
    antBase.position.set(side * 1.14, 1.12, -2.56);
    root.add(antBase);

    const antPivot = new THREE.Group();
    antPivot.position.set(side * 1.14, 1.18, -2.56);
    const springCoil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, 0.14, 12),
      gunmetalMat
    );
    springCoil.position.y = 0.07;
    const whip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.012, 1.78, 8),
      darkIronMat
    );
    whip.position.y = 1.02;
    antPivot.add(springCoil, whip);
    root.add(antPivot);
    antennaPivots.push(antPivot);
  }

  enableShadows(root, true, true);

  return {
    root,
    citvPivot,
    crowsAzimuthGroup,
    crowsElevationGroup,
    stowageGroup,
    bustleRackGroup,
    antennaPivots,
    cmdrHatchPivot,
    loaderHatchPivot,
    gpsDoorLeftPivot,
    gpsDoorRightPivot,
  };
}
