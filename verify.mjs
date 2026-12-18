import * as THREE from 'three';
import assert from 'node:assert/strict';
import { buildAbramsSEPv3 } from './src/tank/abramsBuilder.js';

function verifyTank() {
  const t0 = performance.now();
  const tank = buildAbramsSEPv3();
  const buildMs = performance.now() - t0;
  assert.ok(tank && tank.root, 'buildAbramsSEPv3() must return { root, ... }');

  tank.root.updateMatrixWorld(true);

  // 1. Validate zero NaN/Infinity positions, normals & UVs across every BufferGeometry
  let checkedGeos = 0;
  tank.root.traverse((obj) => {
    if (!obj.isMesh) return;
    const geo = obj.geometry;
    checkedGeos++;
    const pos = geo.attributes.position;
    assert.ok(pos && pos.count > 0, `Mesh "${obj.name}" must have non-empty position attribute`);
    for (let i = 0; i < pos.array.length; i++) {
      assert.ok(Number.isFinite(pos.array[i]), `Non-finite vertex coordinate in "${obj.name}"`);
    }
    const norm = geo.attributes.normal;
    if (norm) {
      for (let i = 0; i < norm.array.length; i++) {
        assert.ok(Number.isFinite(norm.array[i]), `Non-finite normal in "${obj.name}"`);
      }
    }
    const uv = geo.attributes.uv;
    if (uv) {
      for (let i = 0; i < uv.array.length; i++) {
        assert.ok(Number.isFinite(uv.array[i]), `Non-finite UV in "${obj.name}"`);
      }
    }
  });

  // 2. Museum-grade triangle count assertion (> 200,000 rendered triangles)
  const stats = tank.getGeometryStats();
  assert.ok(
    stats.triangleCount > 200000,
    `Expected > 200,000 rendered triangles, got ${stats.triangleCount}`
  );

  // 3. Bounding box in default pose (at 0° elevation)
  tank.setTurretAzimuth(0);
  tank.setGunElevation(0);
  tank.root.updateMatrixWorld(true);

  const fullBox = new THREE.Box3().setFromObject(tank.root);
  const lengthZ = fullBox.max.z - fullBox.min.z;
  const widthX = fullBox.max.x - fullBox.min.x;

  assert.ok(
    fullBox.min.y >= -0.02 && fullBox.min.y <= 0.02,
    `Lowest track point min.y=${fullBox.min.y.toFixed(4)} outside [-0.02, 0.02]`
  );
  assert.ok(
    lengthZ >= 9.6 && lengthZ <= 10.1,
    `Gun-forward length=${lengthZ.toFixed(3)}m outside [9.6, 10.1]m`
  );
  assert.ok(
    widthX >= 3.65 && widthX <= 4.25,
    `Width=${widthX.toFixed(3)}m outside [3.65, 4.25]m`
  );

  // 4. 8-angle (0°..315°) turret traverse clearance over hull & rear engine deck (y=1.42)
  for (let deg = 0; deg < 360; deg += 45) {
    tank.setTurretAzimuth(deg);
    tank.root.updateMatrixWorld(true);
    const turretShellBox = new THREE.Box3().setFromObject(tank.turret.turretShellGroup);
    assert.ok(
      turretShellBox.min.y >= 1.38,
      `Turret shell min.y=${turretShellBox.min.y.toFixed(3)} at ${deg}° dips too low`
    );
  }

  tank.setTurretAzimuth(0);
  tank.root.updateMatrixWorld(true);
  const bustleMesh = tank.turret.turretShellGroup.getObjectByName('TurretBustle');
  assert.ok(bustleMesh, 'TurretBustle mesh must exist');
  const bustleWorldBox = new THREE.Box3().setFromObject(bustleMesh);
  assert.ok(
    bustleWorldBox.min.y > 1.44,
    `Turret bustle min.y=${bustleWorldBox.min.y.toFixed(3)} must stay > 1.44m above engine deck`
  );

  // 5. Gun elevation clamping [-10°, +20°]
  tank.setGunElevation(-25);
  assert.equal(tank.sim.elevationDeg, -10, 'Gun elevation must clamp at -10°');
  tank.setGunElevation(35);
  assert.equal(tank.sim.elevationDeg, 20, 'Gun elevation must clamp at +20°');
  tank.setGunElevation(2);

  // 6. Openable Crew Hatches animation check
  tank.setHatchesOpen(true);
  for (let i = 0; i < 20; i++) tank.update(0.05, {});
  assert.ok(tank.sim.hatchProgress > 0.85, `Expected hatchProgress > 0.85, got ${tank.sim.hatchProgress}`);
  assert.ok(tank.turretSystems.cmdrHatchPivot.rotation.x < -0.9, 'Commander hatch must open');
  assert.ok(tank.turretSystems.loaderHatchPivot.rotation.x < -0.9, 'Loader hatch must open');
  assert.ok(tank.hull.driverHatchGroup.rotation.y < -1.0, 'Driver hatch must swing open');

  tank.setHatchesOpen(false);
  for (let i = 0; i < 25; i++) tank.update(0.05, {});
  assert.ok(tank.sim.hatchProgress < 0.05, `Expected hatchProgress < 0.05, got ${tank.sim.hatchProgress}`);

  // 7. Driving, firing recoil, camo switching, kit toggles, and exploded CAD view
  tank.update(0.05, { forward: true, left: true });
  const fireInfo = tank.triggerFire();
  assert.ok(fireInfo.muzzleWorldPos instanceof THREE.Vector3);
  assert.ok(tank.sim.recoilOffset > 0.3);
  tank.update(0.05, {});

  for (const scheme of ['desert', 'nato', 'euro']) {
    tank.setCamoScheme(scheme);
  }
  tank.setTrophyEnabled(false);
  tank.setTrophyEnabled(true);
  tank.setAratEnabled(false);
  tank.setAratEnabled(true);
  tank.setSkirtsEnabled(false);
  tank.setSkirtsEnabled(true);
  tank.setStowageEnabled(false);
  tank.setStowageEnabled(true);

  tank.setExplodedFactor(1);
  assert.equal(tank.sim.explodedFactor, 1);
  tank.setExplodedFactor(0);
  assert.equal(tank.sim.explodedFactor, 0);

  console.log('ALL VERIFICATION CHECKS PASSED');
  console.log(`Build time: ${buildMs.toFixed(1)} ms`);
  console.log(`Checked geometries: ${checkedGeos}`);
  console.log(`Mesh nodes: ${stats.meshCount}, Rendered instances: ${stats.instanceCount}, Triangles: ${stats.triangleCount}`);
  console.log(`Dimensions (m): length=${lengthZ.toFixed(3)}, width=${widthX.toFixed(3)}, minY=${fullBox.min.y.toFixed(4)}, maxY=${fullBox.max.y.toFixed(3)}`);
}

verifyTank();
