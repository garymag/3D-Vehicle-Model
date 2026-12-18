import * as THREE from 'three';

/**
 * Manages 120mm M256 muzzle blast VFX, ground shockwave ring, lingering smoke puffs,
 * rear AGT1500 turbine exhaust shimmer, and track dust particles.
 */
export function createEffectsManager(scene) {
  const fxGroup = new THREE.Group();
  fxGroup.name = 'TankEffects';
  scene.add(fxGroup);

  // Muzzle Flash Rig (reused across shots)
  const flashGroup = new THREE.Group();
  flashGroup.visible = false;
  fxGroup.add(flashGroup);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xff7b1c,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const mainCone = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 16, 1, true), outerMat);
  mainCone.rotation.x = -Math.PI * 0.5;
  mainCone.position.z = 1.3;

  const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5, 14, 1, true), coreMat);
  innerCone.rotation.x = -Math.PI * 0.5;
  innerCone.position.z = 0.75;

  // Side blast brake flare discs
  const sideFlare = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), outerMat);
  sideFlare.scale.set(1.6, 1.1, 0.5);

  const flashLight = new THREE.PointLight(0xff9b3d, 0, 26, 1.6);
  flashGroup.add(mainCone, innerCone, sideFlare, flashLight);

  // Ground Shockwave Dust Ring under muzzle
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xd9c3a3,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.4, 32), shockMat);
  shockRing.rotation.x = -Math.PI * 0.5;
  shockRing.visible = false;
  fxGroup.add(shockRing);

  // Pooled Smoke & Dust Puffs
  const particles = [];
  const puffGeo = new THREE.SphereGeometry(0.32, 10, 8);

  function spawnPuff(pos, vel, colorHex, startScale, growRate, life, maxOpacity = 0.48) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 1.0,
      metalness: 0.0,
      transparent: true,
      opacity: maxOpacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(puffGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(startScale);
    fxGroup.add(mesh);
    particles.push({
      mesh,
      mat,
      vel: vel.clone(),
      age: 0,
      life,
      growRate,
      maxOpacity,
    });
  }

  let flashTimer = 0;
  let shockTimer = 0;
  let dustAccum = 0;
  let exhaustAccum = 0;

  function triggerMainGunFire(muzzlePos, muzzleDir) {
    flashGroup.position.copy(muzzlePos);
    const target = muzzlePos.clone().add(muzzleDir);
    flashGroup.lookAt(target);
    flashGroup.visible = true;
    flashTimer = 0.14;
    flashLight.intensity = 42;

    shockRing.position.set(muzzlePos.x, 0.04, muzzlePos.z);
    shockRing.scale.setScalar(1.0);
    shockRing.visible = true;
    shockTimer = 0.55;

    // 14 Expanding smoke puffs along barrel blast vector
    for (let i = 0; i < 14; i++) {
      const spread = new THREE.Vector3(
        (Math.random() - 0.5) * 2.2,
        0.4 + Math.random() * 1.4,
        (Math.random() - 0.5) * 2.2
      );
      const vel = muzzleDir.clone().multiplyScalar(6 + Math.random() * 7).add(spread);
      const pPos = muzzlePos.clone().addScaledVector(muzzleDir, 0.25 + Math.random() * 0.6);
      spawnPuff(
        pPos,
        vel,
        i < 5 ? 0x6b6760 : 0xa89f91,
        0.55 + Math.random() * 0.5,
        2.4,
        1.4 + Math.random() * 0.8,
        0.52
      );
    }
  }

  const rearLocal = new THREE.Vector3(0, 1.05, -4.05);
  const trackRearL = new THREE.Vector3(1.49, 0.14, -3.35);
  const trackRearR = new THREE.Vector3(-1.49, 0.14, -3.35);
  const tmpPos = new THREE.Vector3();

  function update(dt, tank) {
    // 1. Muzzle flash decay
    if (flashTimer > 0) {
      flashTimer -= dt;
      const t = Math.max(0, flashTimer / 0.14);
      coreMat.opacity = t * 0.95;
      outerMat.opacity = t * 0.75;
      flashLight.intensity = 42 * t * t;
      flashGroup.scale.setScalar(0.85 + (1 - t) * 0.65);
      if (flashTimer <= 0) flashGroup.visible = false;
    }

    // 2. Ground shockwave ring expansion
    if (shockTimer > 0) {
      shockTimer -= dt;
      const p = 1 - Math.max(0, shockTimer / 0.55);
      shockRing.scale.setScalar(1 + p * 4.5);
      shockMat.opacity = (1 - p) * 0.42;
      if (shockTimer <= 0) shockRing.visible = false;
    }

    // 3. Rear AGT1500 turbine exhaust wisps & driving track dust
    if (tank) {
      exhaustAccum += dt;
      if (exhaustAccum > 0.14) {
        exhaustAccum = 0;
        tmpPos.copy(rearLocal).applyMatrix4(tank.chassisGroup.matrixWorld);
        const backDir = new THREE.Vector3(
          -Math.sin(tank.sim.heading),
          0.25,
          -Math.cos(tank.sim.heading)
        ).multiplyScalar(1.8 + Math.abs(tank.sim.speed) * 0.25);
        spawnPuff(tmpPos, backDir, 0x8a857e, 0.42, 0.95, 0.75, 0.13);
      }

      const absSpeed = Math.abs(tank.sim.speed);
      if (absSpeed > 1.2) {
        dustAccum += dt * Math.min(absSpeed, 10);
        if (dustAccum > 0.35) {
          dustAccum = 0;
          for (const localPt of [trackRearL, trackRearR]) {
            tmpPos.copy(localPt).applyMatrix4(tank.chassisGroup.matrixWorld);
            const dustVel = new THREE.Vector3(
              (Math.random() - 0.5) * 0.8,
              0.7 + Math.random() * 0.6,
              (Math.random() - 0.5) * 0.8
            );
            spawnPuff(tmpPos, dustVel, 0xc7b190, 0.55, 1.45, 1.1, 0.28);
          }
        }
      }
    }

    // 4. Update active smoke & dust particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        fxGroup.remove(pt.mesh);
        pt.mat.dispose();
        particles.splice(i, 1);
        continue;
      }
      const prog = pt.age / pt.life;
      pt.vel.multiplyScalar(Math.exp(-1.9 * dt));
      pt.vel.y += 0.35 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.addScalar(pt.growRate * dt);
      pt.mat.opacity = pt.maxOpacity * (1 - prog) * (1 - prog);
    }
  }

  return {
    triggerMainGunFire,
    update,
  };
}
