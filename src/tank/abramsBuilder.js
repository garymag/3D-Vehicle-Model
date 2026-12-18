import * as THREE from 'three';
import { createTankMaterialLibrary } from '../materials/tankMaterials.js';
import { createHullAssembly } from './hull.js';
import { createSuspensionAssembly } from './suspension.js';
import { createTracksAssembly } from './tracks.js';
import { createTurretAssembly } from './turret.js';
import { createTurretSystemsAssembly } from './turretSystems.js';
import { createTrophyApsAssembly } from './trophyAps.js';

/**
 * Assembles the complete articulated M1A2 Abrams SEPv3 tank rig.
 */
export function buildAbramsSEPv3() {
  const materials = createTankMaterialLibrary();
  const root = new THREE.Group();
  root.name = 'M1A2_Abrams_SEPv3';

  // Chassis group (moves in world space when driving)
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'ChassisGroup';
  root.add(chassisGroup);

  // Suspension + Tracks stay grounded at y = 0; sprung hull + turret pitch/heave slightly
  const suspension = createSuspensionAssembly(materials);
  const tracks = createTracksAssembly(materials);
  chassisGroup.add(suspension.root, tracks.root);

  const sprungBody = new THREE.Group();
  sprungBody.name = 'SprungHullAndTurret';
  chassisGroup.add(sprungBody);

  const hull = createHullAssembly(materials);
  sprungBody.add(hull.root);

  const turret = createTurretAssembly(materials);
  const turretSystems = createTurretSystemsAssembly(materials);
  const trophyAps = createTrophyApsAssembly(materials);

  turret.turretPivot.add(turretSystems.root);
  turret.turretPivot.add(trophyAps.root);
  sprungBody.add(turret.turretPivot);

  // Articulation & simulation state
  const sim = {
    azimuthDeg: 0,
    elevationDeg: 2,
    speed: 0,           // m/s forward/reverse
    heading: 0,         // rad
    recoilOffset: 0,    // m
    recoilVelocity: 0,
    hullPitch: 0,
    hullPitchVel: 0,
    hullHeave: 0,
    scanTime: 0,
    scanEnabled: true,
    explodedFactor: 0,
    hatchesOpen: false,
    hatchProgress: 0,
    antPitch: 0,
    antPitchVel: 0,
    antRoll: 0,
    antRollVel: 0,
  };

  function applyTurretAndGun() {
    turret.turretPivot.rotation.y = THREE.MathUtils.degToRad(sim.azimuthDeg);
    // Negative X rotation raises +Z gun barrel upward in Three.js right-handed space
    turret.gunElevationGroup.rotation.x = -THREE.MathUtils.degToRad(sim.elevationDeg);
    turret.gunRecoilGroup.position.z = -sim.recoilOffset;
  }

  function setTurretAzimuth(deg) {
    // Normalize to [-180, 180]
    let d = ((deg + 180) % 360 + 360) % 360 - 180;
    sim.azimuthDeg = d;
    applyTurretAndGun();
  }

  function setGunElevation(deg) {
    sim.elevationDeg = THREE.MathUtils.clamp(deg, -10, 20);
    applyTurretAndGun();
  }

  function setExplodedFactor(t) {
    const f = THREE.MathUtils.clamp(t, 0, 1);
    sim.explodedFactor = f;

    turret.turretPivot.position.y = 1.36 + f * 1.45;
    turret.gunElevationGroup.position.z = 1.60 + f * 1.35;
    trophyAps.root.position.y = f * 0.65;
    turretSystems.stowageGroup.position.z = -f * 1.15;
    turretSystems.bustleRackGroup.position.z = -f * 0.65;
    hull.leftSkirtsGroup.position.x = f * 0.95;
    hull.rightSkirtsGroup.position.x = -f * 0.95;
    hull.aratGroup.position.y = f * 0.45;
    hull.driverHatchGroup.position.y = 0.03 + f * 0.45 + Math.min(1, sim.hatchProgress * 2.5) * 0.048;
    tracks.root.position.y = -f * 0.25;
  }

  function setHatchesOpen(open) {
    sim.hatchesOpen = Boolean(open);
  }

  function triggerFire() {
    sim.recoilOffset = 0.32;
    sim.recoilVelocity = 0;
    // Pitch nose upward slightly (-X rotation raises +Z nose)
    sim.hullPitchVel -= 0.19;
    // Kick antennas backward
    sim.antPitchVel -= 1.8;

    root.updateMatrixWorld(true);
    const muzzleWorldPos = new THREE.Vector3();
    const muzzleQuat = new THREE.Quaternion();
    turret.muzzleAnchor.getWorldPosition(muzzleWorldPos);
    turret.muzzleAnchor.getWorldQuaternion(muzzleQuat);
    const muzzleDir = new THREE.Vector3(0, 0, 1).applyQuaternion(muzzleQuat).normalize();
    return { muzzleWorldPos, muzzleDir };
  }

  function update(dt, input = {}) {
    const clampedDt = Math.min(dt, 0.05);

    // 1. Drive & Differential Steer
    const throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    const maxSpeed = 14.0; // ~50 km/h cross-country
    const targetSpeed = throttle * maxSpeed;
    const accel = throttle !== 0 ? 12.0 : 18.0;
    const prevSpeed = sim.speed;
    sim.speed = THREE.MathUtils.lerp(sim.speed, targetSpeed, 1 - Math.exp(-accel * clampedDt));
    if (Math.abs(sim.speed) < 0.01 && throttle === 0) sim.speed = 0;

    const linearAccel = (sim.speed - prevSpeed) / Math.max(clampedDt, 1e-4);
    const turnRate = steer * 0.85; // rad/s
    sim.heading += turnRate * clampedDt;

    chassisGroup.rotation.y = sim.heading;
    const fwdX = Math.sin(sim.heading);
    const fwdZ = Math.cos(sim.heading);
    chassisGroup.position.x += fwdX * sim.speed * clampedDt;
    chassisGroup.position.z += fwdZ * sim.speed * clampedDt;

    // Differential track velocities (left is +X, right is -X)
    const halfTrack = 1.49;
    const leftVel = sim.speed - turnRate * halfTrack;
    const rightVel = sim.speed + turnRate * halfTrack;

    if (Math.abs(leftVel) > 1e-4) {
      const dL = leftVel * clampedDt;
      tracks.updateTrackMotion('left', dL);
      suspension.updateWheelSpin('left', dL);
    }
    if (Math.abs(rightVel) > 1e-4) {
      const dR = rightVel * clampedDt;
      tracks.updateTrackMotion('right', dR);
      suspension.updateWheelSpin('right', dR);
    }

    // 2. Keyboard Turret Traverse & Gun Elevation
    if (input.turretLeft) setTurretAzimuth(sim.azimuthDeg + 42 * clampedDt);
    if (input.turretRight) setTurretAzimuth(sim.azimuthDeg - 42 * clampedDt);
    if (input.gunUp) setGunElevation(sim.elevationDeg + 18 * clampedDt);
    if (input.gunDown) setGunElevation(sim.elevationDeg - 18 * clampedDt);

    // 3. Hydraulic Recoil Recovery
    if (sim.recoilOffset > 0.0005) {
      sim.recoilOffset = THREE.MathUtils.lerp(sim.recoilOffset, 0, 1 - Math.exp(-7.5 * clampedDt));
      if (sim.recoilOffset < 0.0005) sim.recoilOffset = 0;
    }

    // 4. Sprung Hull Pitch & Suspension Heave
    const targetPitch = -THREE.MathUtils.clamp(linearAccel * 0.0022, -0.025, 0.025);
    const springForce = (targetPitch - sim.hullPitch) * 28.0 - sim.hullPitchVel * 7.5;
    sim.hullPitchVel += springForce * clampedDt;
    sim.hullPitch += sim.hullPitchVel * clampedDt;

    if (Math.abs(sim.speed) > 0.2) {
      sim.hullHeave = Math.sin(performance.now() * 0.012) * 0.006 * Math.min(1, Math.abs(sim.speed) / 6);
    } else {
      sim.hullHeave = THREE.MathUtils.lerp(sim.hullHeave, 0, 1 - Math.exp(-8 * clampedDt));
    }
    sprungBody.rotation.x = sim.hullPitch;
    sprungBody.position.y = sim.hullHeave;

    // 5. CITV & CROWS-LP Autonomous Scan
    if (sim.scanEnabled) {
      sim.scanTime += clampedDt;
      turretSystems.citvPivot.rotation.y = Math.sin(sim.scanTime * 0.65) * 0.85;
      turretSystems.crowsAzimuthGroup.rotation.y = Math.sin(sim.scanTime * 0.42 + 1.1) * 0.55;
      turretSystems.crowsElevationGroup.rotation.x = -0.05 + Math.sin(sim.scanTime * 0.9) * 0.06;
    }

    // 6. Antenna Spring Physics (reacts to speed & recoil)
    const antTargetPitch = -THREE.MathUtils.clamp(sim.speed * 0.022, -0.28, 0.28);
    const antForceP = (antTargetPitch - sim.antPitch) * 42.0 - sim.antPitchVel * 5.2;
    sim.antPitchVel += antForceP * clampedDt;
    sim.antPitch += sim.antPitchVel * clampedDt;

    const antTargetRoll = THREE.MathUtils.clamp(turnRate * 0.14, -0.22, 0.22);
    const antForceR = (antTargetRoll - sim.antRoll) * 40.0 - sim.antRollVel * 5.2;
    sim.antRollVel += antForceR * clampedDt;
    sim.antRoll += sim.antRollVel * clampedDt;

    turretSystems.antennaPivots.forEach((p, idx) => {
      p.rotation.x = sim.antPitch + Math.sin(sim.scanTime * 3.1 + idx) * 0.015;
      p.rotation.z = sim.antRoll;
    });

    // 7. Animated Crew Hatches (Commander, Loader, Rotary-Lift Driver Hatch & GPS Doors)
    const targetHatch = sim.hatchesOpen ? 1 : 0;
    sim.hatchProgress = THREE.MathUtils.lerp(
      sim.hatchProgress,
      targetHatch,
      1 - Math.exp(-8.0 * clampedDt)
    );
    const hp = sim.hatchProgress;
    turretSystems.cmdrHatchPivot.rotation.x = -hp * THREE.MathUtils.degToRad(78);
    turretSystems.loaderHatchPivot.rotation.x = -hp * THREE.MathUtils.degToRad(82);
    hull.driverHatchGroup.position.y =
      0.03 + sim.explodedFactor * 0.45 + Math.min(1, hp * 2.5) * 0.048;
    hull.driverHatchGroup.rotation.y =
      (Math.max(0, hp - 0.15) / 0.85) * THREE.MathUtils.degToRad(-108);
    turretSystems.gpsDoorLeftPivot.rotation.y = 1.92 + hp * 0.25;
    turretSystems.gpsDoorRightPivot.rotation.y = -(1.92 + hp * 0.25);

    applyTurretAndGun();
  }

  function getGeometryStats() {
    let meshCount = 0;
    let instanceCount = 0;
    let triangleCount = 0;

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      meshCount++;
      const geo = obj.geometry;
      let triPerGeo = 0;
      if (geo.index) {
        triPerGeo = geo.index.count / 3;
      } else if (geo.attributes?.position) {
        triPerGeo = geo.attributes.position.count / 3;
      }
      if (obj.isInstancedMesh) {
        instanceCount += obj.count;
        triangleCount += triPerGeo * obj.count;
      } else {
        instanceCount += 1;
        triangleCount += triPerGeo;
      }
    });

    return {
      meshCount,
      instanceCount,
      triangleCount: Math.round(triangleCount),
    };
  }

  applyTurretAndGun();

  return {
    root,
    chassisGroup,
    turret,
    turretSystems,
    trophyAps,
    hull,
    suspension,
    tracks,
    materials,
    sim,
    update,
    triggerFire,
    setTurretAzimuth,
    setGunElevation,
    setExplodedFactor,
    setHatchesOpen,
    setCamoScheme: (s) => materials.setCamoScheme(s),
    setWireframe: (b) => materials.setWireframe(b),
    setHeadlights: (b) => materials.setHeadlights(b),
    setTrophyEnabled: (b) => { trophyAps.root.visible = b; },
    setAratEnabled: (b) => { hull.aratGroup.visible = b; },
    setSkirtsEnabled: (b) => {
      hull.leftSkirtsGroup.visible = b;
      hull.rightSkirtsGroup.visible = b;
    },
    setStowageEnabled: (b) => { turretSystems.stowageGroup.visible = b; },
    setScanEnabled: (b) => { sim.scanEnabled = b; },
    getGeometryStats,
  };
}
