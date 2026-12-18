import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { buildAbramsSEPv3 } from './tank/abramsBuilder.js';
import { createEnvironmentManager } from './scene/environment.js';
import { createEffectsManager } from './scene/effects.js';

const viewport = document.getElementById('viewport');

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(7.4, 3.6, 7.6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI * 0.492;
controls.minDistance = 2.8;
controls.maxDistance = 34;
controls.target.set(0, 1.35, 0.45);
controls.update();

// Post-processing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.35,
  1.05
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Build Environment, Tank, and VFX
const envManager = createEnvironmentManager(scene, renderer);
const tank = buildAbramsSEPv3();
scene.add(tank.root);
const effects = createEffectsManager(scene);

// Populate triangle telemetry
const stats = tank.getGeometryStats();
document.getElementById('telem-tris').textContent = stats.triangleCount.toLocaleString();

// Camera Presets (local to tank chassis)
const CAMERA_PRESETS = {
  hero: { pos: new THREE.Vector3(7.4, 3.5, 7.5), target: new THREE.Vector3(0, 1.35, 0.45) },
  glacis: { pos: new THREE.Vector3(-2.4, 2.2, 6.8), target: new THREE.Vector3(0, 1.20, 2.55) },
  mantlet: { pos: new THREE.Vector3(-2.6, 2.2, 5.2), target: new THREE.Vector3(0, 1.88, 2.45) },
  crows: { pos: new THREE.Vector3(-3.0, 3.6, 2.8), target: new THREE.Vector3(-0.35, 2.55, 0.35) },
  trophy: { pos: new THREE.Vector3(4.8, 2.9, -4.4), target: new THREE.Vector3(0.2, 1.95, -1.2) },
  engine: { pos: new THREE.Vector3(2.8, 2.8, -6.5), target: new THREE.Vector3(0, 1.25, -3.2) },
  tracks: { pos: new THREE.Vector3(4.2, 0.95, -2.4), target: new THREE.Vector3(1.48, 0.65, -2.2) },
  sight: null, // Handled dynamically along turret GPS/gun axis
};

let activePreset = 'hero';
let camTween = null;
const sightReticle = document.getElementById('sight-reticle');

function applyCameraPreset(presetName) {
  activePreset = presetName;
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === presetName);
  });

  if (presetName === 'sight') {
    sightReticle.classList.remove('hidden');
    controls.enabled = false;
    camTween = null;
    return;
  }

  sightReticle.classList.add('hidden');
  controls.enabled = true;

  const p = CAMERA_PRESETS[presetName];
  if (!p) return;

  tank.chassisGroup.updateMatrixWorld(true);
  const worldPos = p.pos.clone().applyMatrix4(tank.chassisGroup.matrixWorld);
  const worldTarget = p.target.clone().applyMatrix4(tank.chassisGroup.matrixWorld);

  camTween = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: worldPos,
    endTarget: worldTarget,
    t: 0,
  };
}

// UI Bindings
const sliderAz = document.getElementById('slider-az');
const sliderEl = document.getElementById('slider-el');
const sliderExplode = document.getElementById('slider-explode');
const valAz = document.getElementById('val-az');
const valEl = document.getElementById('val-el');
const valExplode = document.getElementById('val-explode');
const telemAz = document.getElementById('telem-az');
const telemEl = document.getElementById('telem-el');
const telemSpeed = document.getElementById('telem-speed');

sliderAz.addEventListener('input', () => {
  tank.setTurretAzimuth(Number(sliderAz.value));
});
sliderEl.addEventListener('input', () => {
  tank.setGunElevation(Number(sliderEl.value));
});
sliderExplode.addEventListener('input', () => {
  const pct = Number(sliderExplode.value);
  valExplode.textContent = `${pct}%`;
  tank.setExplodedFactor(pct / 100);
});

function handleFire() {
  const { muzzleWorldPos, muzzleDir } = tank.triggerFire();
  effects.triggerMainGunFire(muzzleWorldPos, muzzleDir);
}
document.getElementById('btn-fire').addEventListener('click', handleFire);

document.querySelectorAll('.cam-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyCameraPreset(btn.dataset.cam));
});

document.querySelectorAll('#camo-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#camo-group .seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    tank.setCamoScheme(btn.dataset.camo);
  });
});

document.querySelectorAll('#env-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#env-group .seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    envManager.setMode(btn.dataset.env);
  });
});

document.getElementById('chk-trophy').addEventListener('change', (e) => {
  tank.setTrophyEnabled(e.target.checked);
});
document.getElementById('chk-arat').addEventListener('change', (e) => {
  tank.setAratEnabled(e.target.checked);
});
document.getElementById('chk-skirts').addEventListener('change', (e) => {
  tank.setSkirtsEnabled(e.target.checked);
});
document.getElementById('chk-stowage').addEventListener('change', (e) => {
  tank.setStowageEnabled(e.target.checked);
});
document.getElementById('chk-scan').addEventListener('change', (e) => {
  tank.setScanEnabled(e.target.checked);
});
document.getElementById('chk-hatches').addEventListener('change', (e) => {
  tank.setHatchesOpen(e.target.checked);
});
document.getElementById('chk-wireframe').addEventListener('change', (e) => {
  tank.setWireframe(e.target.checked);
});

const panelBody = document.getElementById('panel-body');
const togglePanelBtn = document.getElementById('btn-toggle-panel');
togglePanelBtn.addEventListener('click', () => {
  const collapsed = panelBody.classList.toggle('collapsed');
  togglePanelBtn.textContent = collapsed ? '+' : '_';
});

// Keyboard State
const keys = new Set();
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) handleFire();
    return;
  }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Animation Loop
const clock = new THREE.Clock();
const prevChassisPos = new THREE.Vector3();
const chassisDelta = new THREE.Vector3();
const sightPos = new THREE.Vector3();
const sightDir = new THREE.Vector3();
const sightLook = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  prevChassisPos.copy(tank.chassisGroup.position);

  const inputState = {
    forward: keys.has('KeyW'),
    backward: keys.has('KeyS'),
    left: keys.has('KeyA'),
    right: keys.has('KeyD'),
    turretLeft: keys.has('ArrowLeft'),
    turretRight: keys.has('ArrowRight'),
    gunUp: keys.has('ArrowUp'),
    gunDown: keys.has('ArrowDown'),
  };

  tank.update(dt, inputState);
  tank.root.updateMatrixWorld(true);
  effects.update(dt, tank);
  envManager.updateFollowTarget(tank.chassisGroup.position, tank.sim.heading);

  // Follow tank movement cleanly when driving
  chassisDelta.subVectors(tank.chassisGroup.position, prevChassisPos);
  if (chassisDelta.lengthSq() > 1e-8 && activePreset !== 'sight') {
    camera.position.add(chassisDelta);
    controls.target.add(chassisDelta);
    if (camTween) {
      camTween.startPos.add(chassisDelta);
      camTween.endPos.add(chassisDelta);
      camTween.startTarget.add(chassisDelta);
      camTween.endTarget.add(chassisDelta);
    }
  }

  if (activePreset === 'sight') {
    // Position camera right in front of the GPS sight looking along the 120mm gun axis
    sightPos.set(-0.68, 1.32, 1.35).applyMatrix4(tank.turret.turretPivot.matrixWorld);
    tank.turret.muzzleAnchor.getWorldPosition(sightLook);
    sightDir.subVectors(sightLook, sightPos).normalize();
    // Keep parallel to gun bore direction
    const gunQuat = new THREE.Quaternion();
    tank.turret.gunElevationGroup.getWorldQuaternion(gunQuat);
    const boreDir = new THREE.Vector3(0, 0, 1).applyQuaternion(gunQuat).normalize();
    camera.position.copy(sightPos);
    camera.lookAt(sightPos.clone().addScaledVector(boreDir, 60));
  } else {
    if (camTween) {
      camTween.t = Math.min(1, camTween.t + dt * 2.8);
      const ease = 1 - Math.pow(1 - camTween.t, 3);
      camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
      controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
      if (camTween.t >= 1) camTween = null;
    }
    controls.update();
  }

  // Update HUD Telemetry & Sliders
  const azStr = `${tank.sim.azimuthDeg.toFixed(1)}°`;
  const elSign = tank.sim.elevationDeg >= 0 ? '+' : '';
  const elStr = `${elSign}${tank.sim.elevationDeg.toFixed(1)}°`;
  const kmh = Math.abs(tank.sim.speed * 3.6).toFixed(1);

  telemAz.textContent = azStr;
  telemEl.textContent = elStr;
  telemSpeed.textContent = `${kmh} km/h`;

  valAz.textContent = `${Math.round(tank.sim.azimuthDeg)}°`;
  valEl.textContent = `${elSign}${tank.sim.elevationDeg.toFixed(1)}°`;
  if (document.activeElement !== sliderAz) sliderAz.value = tank.sim.azimuthDeg;
  if (document.activeElement !== sliderEl) sliderEl.value = tank.sim.elevationDeg;

  composer.render();
}

animate();
