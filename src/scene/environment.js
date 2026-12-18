import * as THREE from 'three';

/**
 * Generates a procedural PMREM environment texture (warm desert sky + ground bounce)
 * so PBR metals, optics, and CARC paint reflect realistically without external HDRs.
 */
function buildProceduralEnvMap(renderer, mode) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const skyGeo = new THREE.SphereGeometry(50, 32, 16);
  const isHangar = mode === 'hangar';

  const skyMat = new THREE.MeshBasicMaterial({
    color: isHangar ? 0x1e2530 : 0x8db3d9,
    side: THREE.BackSide,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Ground bounce hemisphere
  const groundBounce = new THREE.Mesh(
    new THREE.CircleGeometry(48, 32),
    new THREE.MeshBasicMaterial({
      color: isHangar ? 0x161b22 : 0x9c8260,
      side: THREE.DoubleSide,
    })
  );
  groundBounce.rotation.x = -Math.PI * 0.5;
  groundBounce.position.y = -2;
  envScene.add(groundBounce);

  // Bright sun / studio light panels for crisp specular highlights on gun barrel & optics
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10),
    new THREE.MeshBasicMaterial({
      color: isHangar ? 0xe6f0ff : 0xfff5e0,
      side: THREE.DoubleSide,
    })
  );
  keyPanel.position.set(16, 22, 18);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);

  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 6),
    new THREE.MeshBasicMaterial({
      color: isHangar ? 0x6ea8fe : 0xd9ebff,
      side: THREE.DoubleSide,
    })
  );
  rimPanel.position.set(-20, 14, -16);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  skyGeo.dispose();
  skyMat.dispose();
  return rt.texture;
}

/**
 * Builds the procedural Desert Proving Ground & Tactical Hangar Showcase environments.
 */
export function createEnvironmentManager(scene, renderer) {
  const provingGroup = new THREE.Group();
  provingGroup.name = 'DesertProvingGround';
  const hangarGroup = new THREE.Group();
  hangarGroup.name = 'TacticalHangar';

  // 1. Desert Proving Ground Terrain (flat driving pad near center, sculpted dunes outward)
  const terrainGeo = new THREE.PlaneGeometry(360, 360, 128, 128);
  terrainGeo.rotateX(-Math.PI * 0.5);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    // Keep central 28m radius smooth & flat at y = 0 for tank driving & track contact
    const blend = THREE.MathUtils.smoothstep(dist, 24, 60);
    const ridge =
      Math.sin(x * 0.045) * Math.cos(z * 0.04) * 3.8 +
      Math.sin(x * 0.11 + z * 0.08) * 1.1 +
      Math.max(0, (dist - 75) * 0.08);
    posAttr.setY(i, blend * ridge - 0.002);
  }
  terrainGeo.computeVertexNormals();

  const desertMat = new THREE.MeshStandardMaterial({
    color: 0xc2a882,
    roughness: 0.95,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, desertMat);
  terrainMesh.receiveShadow = true;
  provingGroup.add(terrainMesh);

  // Subtle range markers on proving ground
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 6.95, 64),
    new THREE.MeshBasicMaterial({
      color: 0x9c825e,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  padRing.rotation.x = -Math.PI * 0.5;
  padRing.position.y = 0.006;
  provingGroup.add(padRing);

  // 2. Tactical Hangar Showcase Floor + CAD Range Rings
  const hangarFloor = new THREE.Mesh(
    new THREE.CircleGeometry(140, 64),
    new THREE.MeshStandardMaterial({
      color: 0x161a20,
      roughness: 0.52,
      metalness: 0.25,
    })
  );
  hangarFloor.rotation.x = -Math.PI * 0.5;
  hangarFloor.position.y = -0.002;
  hangarFloor.receiveShadow = true;
  hangarGroup.add(hangarFloor);

  const gridHelper = new THREE.GridHelper(60, 60, 0x3b4859, 0x222933);
  gridHelper.position.y = 0.002;
  hangarGroup.add(gridHelper);

  for (const r of [4.2, 6.2, 8.5, 12.0]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.03, r + 0.03, 72),
      new THREE.MeshBasicMaterial({
        color: r === 6.2 ? 0xd99b26 : 0x3d526b,
        transparent: true,
        opacity: r === 6.2 ? 0.55 : 0.4,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.004;
    hangarGroup.add(ring);
  }

  scene.add(provingGroup, hangarGroup);

  // Soft contact grounding AO disc beneath chassis (adds deep under-hull & suspension shadow)
  const aoCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let aoTex = null;
  if (aoCanvas) {
    aoCanvas.width = 256;
    aoCanvas.height = 256;
    const ctx = aoCanvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 124);
    grad.addColorStop(0, 'rgba(10, 8, 6, 0.72)');
    grad.addColorStop(0.62, 'rgba(10, 8, 6, 0.45)');
    grad.addColorStop(1, 'rgba(10, 8, 6, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    aoTex = new THREE.CanvasTexture(aoCanvas);
  }
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 9.2),
    new THREE.MeshBasicMaterial({
      map: aoTex,
      color: 0x0a0908,
      transparent: true,
      opacity: aoTex ? 0.85 : 0.0,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.004;
  scene.add(contactShadow);

  // 3. Lighting Rig (4096x4096 tight shadow frustum for bolts, welds & louvers)
  const sunLight = new THREE.DirectionalLight(0xfff1d6, 3.1);
  sunLight.position.set(16, 22, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 65;
  sunLight.shadow.camera.left = -7.5;
  sunLight.shadow.camera.right = 7.5;
  sunLight.shadow.camera.top = 7.5;
  sunLight.shadow.camera.bottom = -7.5;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.012;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xaad0f5, 0x8f7755, 0.9);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0x88b4e6, 0.85);
  rimLight.position.set(-14, 9, -15);
  scene.add(rimLight);

  const envTextures = {
    proving: buildProceduralEnvMap(renderer, 'proving'),
    hangar: buildProceduralEnvMap(renderer, 'hangar'),
  };

  let currentMode = 'proving';

  function setMode(mode) {
    currentMode = mode === 'hangar' ? 'hangar' : 'proving';
    const isHangar = currentMode === 'hangar';

    provingGroup.visible = !isHangar;
    hangarGroup.visible = isHangar;

    if (isHangar) {
      scene.background = new THREE.Color(0x0f1318);
      scene.fog = new THREE.FogExp2(0x0f1318, 0.012);
      sunLight.color.setHex(0xf2f6ff);
      sunLight.intensity = 2.6;
      hemiLight.color.setHex(0x8ca6c9);
      hemiLight.groundColor.setHex(0x252c36);
      hemiLight.intensity = 0.75;
      rimLight.intensity = 1.4;
    } else {
      scene.background = new THREE.Color(0xcfd9e3);
      scene.fog = new THREE.FogExp2(0xd6c9b4, 0.0048);
      sunLight.color.setHex(0xfff1d6);
      sunLight.intensity = 3.1;
      hemiLight.color.setHex(0xaad0f5);
      hemiLight.groundColor.setHex(0x8f7755);
      hemiLight.intensity = 0.9;
      rimLight.intensity = 0.75;
    }

    scene.environment = envTextures[currentMode];
  }

  function updateFollowTarget(chassisPos, heading = 0) {
    sunLight.target.position.copy(chassisPos);
    sunLight.position.set(chassisPos.x + 16, chassisPos.y + 22, chassisPos.z + 14);
    contactShadow.position.set(chassisPos.x, 0.004, chassisPos.z);
    contactShadow.rotation.z = heading;
  }

  setMode('proving');

  return {
    setMode,
    updateFollowTarget,
    getMode: () => currentMode,
  };
}
