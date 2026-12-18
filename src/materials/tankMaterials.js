import * as THREE from 'three';

/**
 * Deterministic PRNG for procedural camouflage, roughness, and micro-grit textures.
 */
function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Creates a Three.js texture from a 2D canvas draw callback in the browser,
 * or falls back cleanly to a 1x1 DataTexture in headless Node.js.
 */
function makeCanvasTexture(width, height, drawFn, { srgb = false, repeat = [1, 1] } = {}) {
  if (typeof document === 'undefined') {
    const data = new Uint8Array([200, 180, 145, 255]);
    const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    tex.needsUpdate = true;
    return tex;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createCamoTextures(scheme) {
  const rng = createRng(scheme === 'nato' ? 4242 : scheme === 'euro' ? 8811 : 686);

  const albedoTex = makeCanvasTexture(
    1024,
    1024,
    (ctx, w, h) => {
      if (scheme === 'nato') {
        // Authentic CARC Green 383 base
        ctx.fillStyle = '#414c35';
        ctx.fillRect(0, 0, w, h);

        const drawPatch = (color, count, minR, maxR) => {
          ctx.fillStyle = color;
          for (let i = 0; i < count; i++) {
            const cx = rng() * w;
            const cy = rng() * h;
            const rx = minR + rng() * (maxR - minR);
            const ry = minR + rng() * (maxR - minR);
            const rot = rng() * Math.PI * 2;
            for (const ox of [-w, 0, w]) {
              for (const oy of [-h, 0, h]) {
                ctx.save();
                ctx.translate(cx + ox, cy + oy);
                ctx.rotate(rot);
                ctx.beginPath();
                for (let a = 0; a < 12; a++) {
                  const ang = (a / 12) * Math.PI * 2;
                  const rScale = 0.72 + rng() * 0.45;
                  const px = Math.cos(ang) * rx * rScale;
                  const py = Math.sin(ang) * ry * rScale;
                  if (a === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }
            }
          }
        };

        drawPatch('#5a4231', 18, 75, 195); // CARC Earth Brown
        drawPatch('#212325', 14, 55, 145); // CARC Aircraft Black
      } else if (scheme === 'euro') {
        // US Army Europe SEPv3 CARC Forest Olive
        ctx.fillStyle = '#474f3a';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 650; i++) {
          ctx.fillStyle = rng() > 0.5 ? 'rgba(56, 64, 45, 0.16)' : 'rgba(92, 98, 72, 0.12)';
          ctx.beginPath();
          ctx.arc(rng() * w, rng() * h, 10 + rng() * 38, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // CARC Desert Tan 686A with subtle panel bleaching and desert dust streaks
        ctx.fillStyle = '#c6b18b';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 720; i++) {
          ctx.fillStyle = rng() > 0.45 ? 'rgba(176, 152, 112, 0.14)' : 'rgba(214, 196, 160, 0.13)';
          ctx.beginPath();
          ctx.arc(rng() * w, rng() * h, 8 + rng() * 34, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Vertical dust/rain wash streaks
      for (let i = 0; i < 160; i++) {
        const sx = rng() * w;
        const sy = rng() * h;
        const len = 35 + rng() * 140;
        const grad = ctx.createLinearGradient(sx, sy, sx, sy + len);
        grad.addColorStop(0, 'rgba(70, 62, 48, 0.08)');
        grad.addColorStop(1, 'rgba(70, 62, 48, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(sx, sy, 2 + rng() * 4, len);
      }

      // Micro-chipping & matte CARC mineral speckles
      for (let i = 0; i < 5200; i++) {
        const lum = rng() > 0.52 ? 'rgba(255,250,235,0.04)' : 'rgba(28,24,18,0.05)';
        ctx.fillStyle = lum;
        ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2.4, 1 + rng() * 2.4);
      }

      // Subtle panel seam & fastener weathering lines
      ctx.strokeStyle = 'rgba(22, 18, 14, 0.09)';
      ctx.lineWidth = 2;
      for (let g = 256; g < w; g += 256) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(w, g);
        ctx.stroke();
      }
    },
    { srgb: true, repeat: [1.5, 1.5] }
  );

  return albedoTex;
}

/**
 * Creates the shared PBR material library for the M1A2 Abrams SEPv3.
 */
export function createTankMaterialLibrary() {
  const rng = createRng(909);

  // Coarse anti-slip silica grit bump texture
  const antiSlipBump = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#7f7f7f';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 18000; i++) {
        const v = Math.floor(52 + rng() * 203);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rng() * w, rng() * h, 2.0, 2.0);
      }
    },
    { srgb: false, repeat: [4, 4] }
  );

  // Fine CARC paint bump variation
  const armorBump = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = Math.floor(104 + rng() * 48);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rng() * w, rng() * h, 2.2, 2.2);
      }
    },
    { srgb: false, repeat: [3, 3] }
  );

  // Sand-cast steel bump for rotor mantlet, tow clevises, final drives
  const castBump = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#7e7e7e';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8500; i++) {
        const v = Math.floor(75 + rng() * 115);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 0.8 + rng() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { srgb: false, repeat: [4, 4] }
  );

  // Procedural roughness map (matte chalky dust ~0.85, worn metal corners ~0.58)
  const armorRoughness = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#d2d2d2'; // ~0.82
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 400; i++) {
        const v = Math.floor(175 + rng() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v},0.28)`;
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 6 + rng() * 24, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { srgb: false, repeat: [2, 2] }
  );

  // CIP vertical louver thermal bump map
  const cipBump = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, w, h);
      const slats = 28;
      const step = w / slats;
      for (let i = 0; i < slats; i++) {
        const grad = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
        grad.addColorStop(0, '#1e1e1e');
        grad.addColorStop(0.28, '#e4e4e4');
        grad.addColorStop(0.84, '#949494');
        grad.addColorStop(1, '#1e1e1e');
        ctx.fillStyle = grad;
        ctx.fillRect(i * step, 0, step, h);
      }
    },
    { srgb: false, repeat: [1, 1] }
  );

  const schemes = {
    desert: {
      tex: createCamoTextures('desert'),
      armorColor: 0xffffff,
      antiSlipColor: 0xb09b74,
      accentColor: 0xb7a078,
      castColor: 0xbfb092,
      cipColor: 0xc2ad87,
    },
    nato: {
      tex: createCamoTextures('nato'),
      armorColor: 0xffffff,
      antiSlipColor: 0x3b4430,
      accentColor: 0x454f38,
      castColor: 0x49523b,
      cipColor: 0x4b543d,
    },
    euro: {
      tex: createCamoTextures('euro'),
      armorColor: 0xffffff,
      antiSlipColor: 0x3e4532,
      accentColor: 0x4b533e,
      castColor: 0x4d553f,
      cipColor: 0x525b44,
    },
  };

  const armorMat = new THREE.MeshStandardMaterial({
    color: schemes.desert.armorColor,
    map: schemes.desert.tex,
    bumpMap: armorBump,
    bumpScale: 0.0045,
    roughnessMap: armorRoughness,
    roughness: 0.84,
    metalness: 0.08,
  });

  const armorAccentMat = new THREE.MeshStandardMaterial({
    color: schemes.desert.accentColor,
    map: schemes.desert.tex,
    bumpMap: armorBump,
    bumpScale: 0.0055,
    roughnessMap: armorRoughness,
    roughness: 0.78,
    metalness: 0.12,
  });

  const castArmorMat = new THREE.MeshStandardMaterial({
    color: schemes.desert.castColor,
    map: schemes.desert.tex,
    bumpMap: castBump,
    bumpScale: 0.014,
    roughness: 0.74,
    metalness: 0.16,
  });

  const antiSlipArmorMat = new THREE.MeshStandardMaterial({
    color: schemes.desert.antiSlipColor,
    bumpMap: antiSlipBump,
    bumpScale: 0.018,
    roughness: 0.93,
    metalness: 0.05,
  });

  const cipPanelMat = new THREE.MeshStandardMaterial({
    color: schemes.desert.cipColor,
    bumpMap: cipBump,
    bumpScale: 0.026,
    roughness: 0.72,
    metalness: 0.14,
  });

  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x2b2e31,
    roughness: 0.40,
    metalness: 0.80,
  });

  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d1f,
    roughness: 0.56,
    metalness: 0.68,
  });

  const cableSteelMat = new THREE.MeshStandardMaterial({
    color: 0x4d5054,
    bumpMap: antiSlipBump,
    bumpScale: 0.012,
    roughness: 0.46,
    metalness: 0.84,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1b1d,
    roughness: 0.89,
    metalness: 0.04,
  });

  const exhaustSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b322c,
    bumpMap: castBump,
    bumpScale: 0.006,
    roughness: 0.56,
    metalness: 0.66,
  });

  const brassAmmoMat = new THREE.MeshStandardMaterial({
    color: 0xb08f3d,
    roughness: 0.34,
    metalness: 0.78,
  });

  const opticGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x103c31,
    emissive: 0x09241c,
    emissiveIntensity: 0.58,
    metalness: 0.36,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    iridescence: 0.82,
    iridescenceIOR: 1.46,
  });

  const ballisticGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7fb5a6,
    roughness: 0.08,
    metalness: 0.04,
    transmission: 0.58,
    transparent: true,
    opacity: 0.64,
    clearcoat: 0.92,
  });

  const amberHubMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc7b16,
    emissive: 0x2a1402,
    roughness: 0.14,
    metalness: 0.10,
    clearcoat: 0.95,
    transparent: true,
    opacity: 0.88,
  });

  const radarRadomeMat = new THREE.MeshStandardMaterial({
    color: 0xb9a788,
    roughness: 0.36,
    metalness: 0.06,
  });

  const headlightLensMat = new THREE.MeshStandardMaterial({
    color: 0xeef5ff,
    emissive: 0xfff3d1,
    emissiveIntensity: 1.4,
    roughness: 0.14,
    metalness: 0.1,
  });

  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0x991111,
    emissive: 0xcc1a1a,
    emissiveIntensity: 0.8,
    roughness: 0.25,
    metalness: 0.1,
  });

  const stowageFabricMat = new THREE.MeshStandardMaterial({
    color: 0x6f684e,
    bumpMap: antiSlipBump,
    bumpScale: 0.006,
    roughness: 0.91,
    metalness: 0.02,
  });

  const stowageCaseMat = new THREE.MeshStandardMaterial({
    color: 0x3b4036,
    roughness: 0.72,
    metalness: 0.08,
  });

  const innerWellMat = new THREE.MeshStandardMaterial({
    color: 0x212620,
    roughness: 0.88,
    metalness: 0.08,
  });

  const crashPadMat = new THREE.MeshStandardMaterial({
    color: 0x2f342c,
    roughness: 0.82,
    metalness: 0.04,
  });

  const vs17PanelMat = new THREE.MeshStandardMaterial({
    color: 0xd95224,
    roughness: 0.88,
    metalness: 0.02,
  });

  const fireHandleMat = new THREE.MeshStandardMaterial({
    color: 0xc2271f,
    roughness: 0.45,
    metalness: 0.25,
  });

  // High-resolution Tactical Decals
  const chevronTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(22, 22, 20, 0.90)';
      ctx.lineWidth = 34;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(44, 184);
      ctx.lineTo(128, 60);
      ctx.lineTo(212, 184);
      ctx.stroke();
    },
    { srgb: true }
  );

  const stencilTex = makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(22, 22, 20, 0.86)';
      ctx.font = 'bold 64px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('A-12', w * 0.5, 102);
      ctx.font = 'bold 42px monospace';
      ctx.fillText('3ID  3-67 AR', w * 0.5, 178);
    },
    { srgb: true }
  );

  const barrelStencilTex = makeCanvasTexture(
    512,
    128,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(24, 22, 20, 0.84)';
      ctx.font = 'bold 54px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('IRON DUKE', w * 0.5, h * 0.5);
    },
    { srgb: true }
  );

  const rfWarningTex = makeCanvasTexture(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#c89b24';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1d1c18';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#181816';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAUTION', w * 0.5, 48);
      ctx.font = 'bold 22px monospace';
      ctx.fillText('RF HAZARD', w * 0.5, 92);
    },
    { srgb: true }
  );

  const bridgeClassTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#e5b92b';
      ctx.beginPath();
      ctx.arc(128, 128, 108, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1f1d18';
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.fillStyle = '#181816';
      ctx.font = 'bold 108px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('80', 128, 134);
    },
    { srgb: true }
  );

  const chevronDecalMat = new THREE.MeshStandardMaterial({
    map: chevronTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const stencilDecalMat = new THREE.MeshStandardMaterial({
    map: stencilTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const barrelStencilMat = new THREE.MeshStandardMaterial({
    map: barrelStencilTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const rfWarningMat = new THREE.MeshStandardMaterial({
    map: rfWarningTex,
    roughness: 0.65,
    metalness: 0.1,
  });

  const bridgeClassMat = new THREE.MeshStandardMaterial({
    map: bridgeClassTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const allStandardMaterials = [
    armorMat,
    armorAccentMat,
    castArmorMat,
    antiSlipArmorMat,
    cipPanelMat,
    gunmetalMat,
    darkIronMat,
    cableSteelMat,
    rubberMat,
    exhaustSteelMat,
    brassAmmoMat,
    opticGlassMat,
    ballisticGlassMat,
    amberHubMat,
    radarRadomeMat,
    headlightLensMat,
    tailLightMat,
    stowageFabricMat,
    stowageCaseMat,
    innerWellMat,
    crashPadMat,
    vs17PanelMat,
    fireHandleMat,
  ];

  function setCamoScheme(schemeName) {
    const s = schemes[schemeName] || schemes.desert;
    armorMat.map = s.tex;
    armorMat.color.setHex(s.armorColor);
    armorMat.needsUpdate = true;

    armorAccentMat.map = s.tex;
    armorAccentMat.color.setHex(s.accentColor);
    armorAccentMat.needsUpdate = true;

    castArmorMat.map = s.tex;
    castArmorMat.color.setHex(s.castColor);
    castArmorMat.needsUpdate = true;

    antiSlipArmorMat.color.setHex(s.antiSlipColor);
    antiSlipArmorMat.needsUpdate = true;

    cipPanelMat.color.setHex(s.cipColor);
    cipPanelMat.needsUpdate = true;
  }

  function setWireframe(enabled) {
    for (const m of allStandardMaterials) {
      m.wireframe = enabled;
    }
  }

  function setHeadlights(on) {
    headlightLensMat.emissiveIntensity = on ? 1.8 : 0.1;
  }

  return {
    armorMat,
    armorAccentMat,
    castArmorMat,
    antiSlipArmorMat,
    cipPanelMat,
    gunmetalMat,
    darkIronMat,
    cableSteelMat,
    rubberMat,
    exhaustSteelMat,
    brassAmmoMat,
    opticGlassMat,
    ballisticGlassMat,
    amberHubMat,
    radarRadomeMat,
    headlightLensMat,
    tailLightMat,
    stowageFabricMat,
    stowageCaseMat,
    innerWellMat,
    crashPadMat,
    vs17PanelMat,
    fireHandleMat,
    chevronDecalMat,
    stencilDecalMat,
    barrelStencilMat,
    rfWarningMat,
    bridgeClassMat,
    setCamoScheme,
    setWireframe,
    setHeadlights,
  };
}
