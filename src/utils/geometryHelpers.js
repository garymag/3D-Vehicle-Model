import * as THREE from 'three';

function signedArea2D(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  return area * 0.5;
}

/**
 * Ensures every triangle in a faceted solid has outward-facing winding
 * relative to `interiorPoint`, producing crisp non-indexed armor facets.
 * @param {Array<[number,number,number]|THREE.Vector3>} vertices
 * @param {Array<number[]>} faces - Triangles [a,b,c] or quads [a,b,c,d]
 * @param {[number,number,number]|THREE.Vector3} [interiorPoint]
 * @returns {THREE.BufferGeometry}
 */
export function createFacetedSolid(vertices, faces, interiorPoint = null) {
  const verts = vertices.map((v) =>
    v instanceof THREE.Vector3 ? v.clone() : new THREE.Vector3(v[0], v[1], v[2])
  );

  let center;
  if (interiorPoint) {
    center =
      interiorPoint instanceof THREE.Vector3
        ? interiorPoint.clone()
        : new THREE.Vector3(interiorPoint[0], interiorPoint[1], interiorPoint[2]);
  } else {
    center = new THREE.Vector3();
    for (const v of verts) center.add(v);
    if (verts.length > 0) center.divideScalar(verts.length);
  }

  const tris = [];
  for (const f of faces) {
    if (f.length === 3) {
      tris.push([f[0], f[1], f[2]]);
    } else if (f.length === 4) {
      tris.push([f[0], f[1], f[2]]);
      tris.push([f[0], f[2], f[3]]);
    } else if (f.length > 4) {
      for (let i = 1; i < f.length - 1; i++) {
        tris.push([f[0], f[i], f[i + 1]]);
      }
    }
  }

  const positions = [];
  const uvs = [];
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();
  const triCenter = new THREE.Vector3();
  const toTri = new THREE.Vector3();

  for (const tri of tris) {
    let [ia, ib, ic] = tri;
    const va = verts[ia];
    const vb = verts[ib];
    const vc = verts[ic];

    e1.subVectors(vb, va);
    e2.subVectors(vc, va);
    n.crossVectors(e1, e2);
    if (n.lengthSq() < 1e-12) continue;

    triCenter.copy(va).add(vb).add(vc).divideScalar(3);
    toTri.subVectors(triCenter, center);

    if (n.dot(toTri) < 0) {
      const tmp = ib;
      ib = ic;
      ic = tmp;
      n.negate();
    }

    const p0 = verts[ia];
    const p1 = verts[ib];
    const p2 = verts[ic];
    positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);

    // Triplanar box UV projection so procedural camo/roughness/bump maps seamlessly
    n.normalize();
    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    for (const p of [p0, p1, p2]) {
      if (ay >= ax && ay >= az) {
        uvs.push(p.x * 0.25 + 0.5, p.z * 0.25 + 0.5);
      } else if (ax >= az) {
        uvs.push(p.z * 0.25 + 0.5, p.y * 0.25 + 0.5);
      } else {
        uvs.push(p.x * 0.25 + 0.5, p.y * 0.25 + 0.5);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Lofts a closed polygonal loop from yBottom to yTop, with outward normals verified.
 * Supports non-convex footprints via THREE.ShapeUtils.triangulateShape.
 * @param {Array<[number, number]>} bottomLoopXZ
 * @param {Array<[number, number]>} topLoopXZ
 * @param {number} yBottom
 * @param {number} yTop
 * @returns {THREE.BufferGeometry}
 */
export function createLoftedPrism(bottomLoopXZ, topLoopXZ, yBottom, yTop) {
  const n = bottomLoopXZ.length;
  if (n !== topLoopXZ.length || n < 3) {
    throw new Error('createLoftedPrism requires equal-length loops with >= 3 points');
  }

  const vertices = [];
  for (let i = 0; i < n; i++) {
    vertices.push([bottomLoopXZ[i][0], yBottom, bottomLoopXZ[i][1]]);
  }
  for (let i = 0; i < n; i++) {
    vertices.push([topLoopXZ[i][0], yTop, topLoopXZ[i][1]]);
  }

  const faces = [];
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    faces.push([i, next, n + next, n + i]);
  }

  const bottomPts = bottomLoopXZ.map(([x, z]) => new THREE.Vector2(x, z));
  const bottomTris = THREE.ShapeUtils.triangulateShape(bottomPts, []);
  for (const [a, b, c] of bottomTris) {
    faces.push([a, b, c]);
  }

  const topPts = topLoopXZ.map(([x, z]) => new THREE.Vector2(x, z));
  const topTris = THREE.ShapeUtils.triangulateShape(topPts, []);
  for (const [a, b, c] of topTris) {
    faces.push([n + a, n + b, n + c]);
  }

  let cx = 0;
  let cz = 0;
  for (let i = 0; i < n; i++) {
    cx += bottomLoopXZ[i][0] + topLoopXZ[i][0];
    cz += bottomLoopXZ[i][1] + topLoopXZ[i][1];
  }
  cx /= 2 * n;
  cz /= 2 * n;
  const interior = new THREE.Vector3(cx, (yBottom + yTop) * 0.5, cz);

  return createFacetedSolid(vertices, faces, interior);
}

/**
 * Creates a beveled hard-surface armor plate from 2D [x, y] contour points.
 * Centered along the extrusion axis (Z).
 */
export function createBeveledPlate(shapePoints2D, depth, bevelSize = 0.01, bevelThickness = 0.01) {
  const pts = signedArea2D(shapePoints2D) >= 0 ? shapePoints2D : [...shapePoints2D].reverse();
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a perforated hard-surface plate (outer contour + array of interior hole loops)
 * centered along the extrusion axis (Z). Automatically enforces CCW outer / CW hole winding.
 */
export function createPerforatedPlate(
  outerPts2D,
  holesPts2DArray = [],
  depth,
  bevelSize = 0.004,
  bevelThickness = bevelSize
) {
  const outer = signedArea2D(outerPts2D) >= 0 ? outerPts2D : [...outerPts2D].reverse();
  const shape = new THREE.Shape();
  shape.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i < outer.length; i++) {
    shape.lineTo(outer[i][0], outer[i][1]);
  }
  shape.closePath();

  for (const holePts of holesPts2DArray) {
    if (holePts.length < 3) continue;
    const cwHole = signedArea2D(holePts) <= 0 ? holePts : [...holePts].reverse();
    const path = new THREE.Path();
    path.moveTo(cwHole[0][0], cwHole[0][1]);
    for (let i = 1; i < cwHole.length; i++) {
      path.lineTo(cwHole[i][0], cwHole[i][1]);
    }
    path.closePath();
    shape.holes.push(path);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0 && bevelThickness > 0,
    bevelSegments: 2,
    steps: 1,
    bevelSize,
    bevelThickness,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a raised 3D TIG weld bead along exact 3D armor edge vertices,
 * with subtle radial ripple along the seam.
 */
export function createWeldBead(points3D, radius = 0.0085, material, tubularSegments = 20) {
  const pts = points3D.map((p) =>
    p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2])
  );
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15);
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, 6, false);

  // Subtle TIG weld bead modulation along tube length
  const pos = geo.attributes.position;
  const ringVerts = 7; // radialSegments + 1
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const ripple = 0.88 + 0.22 * Math.sin(i * 2.1);
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      if (idx >= pos.count) break;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * ripple, center.y + vy * ripple, center.z + vz * ripple);
    }
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a ribbed/segmented flexible armored conduit or ammunition feed chute.
 */
export function createSegmentedConduit(points3D, radius, material, ribCount = 18) {
  const group = new THREE.Group();
  const pts = points3D.map((p) =>
    p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2])
  );
  const curve = new THREE.CatmullRomCurve3(pts);
  const coreGeo = new THREE.TubeGeometry(curve, ribCount * 2, radius * 0.78, 8, false);
  const coreMesh = new THREE.Mesh(coreGeo, material);
  group.add(coreMesh);

  const ribGeo = new THREE.TorusGeometry(radius * 0.85, radius * 0.28, 6, 12);
  const ribs = new THREE.InstancedMesh(ribGeo, material, ribCount);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < ribCount; i++) {
    const u = (i + 0.5) / ribCount;
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u).normalize();
    dummy.position.copy(p);
    dummy.quaternion.setFromUnitVectors(up, t);
    dummy.updateMatrix();
    ribs.setMatrixAt(i, dummy.matrix);
  }
  ribs.instanceMatrix.needsUpdate = true;
  group.add(ribs);
  enableShadows(group, true, true);
  return group;
}

/**
 * Builds an authentic U-bow recovery D-shackle with flared pin ears & hex clevis pin.
 */
export function createDShackle(radius = 0.058, barRadius = 0.018, pinMaterial, bowMaterial = pinMaterial) {
  const group = new THREE.Group();

  // U-bow arc (200 degrees) + parallel legs
  const bow = new THREE.Mesh(
    new THREE.TorusGeometry(radius, barRadius, 8, 16, Math.PI * 1.15),
    bowMaterial
  );
  bow.rotation.z = -Math.PI * 0.075;
  group.add(bow);

  const earGeo = new THREE.CylinderGeometry(barRadius * 1.55, barRadius * 1.55, barRadius * 2.2, 10);
  earGeo.rotateX(Math.PI * 0.5);
  for (const sy of [-radius, radius]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(barRadius, barRadius, radius * 0.85, 8),
      bowMaterial
    );
    leg.rotation.z = Math.PI * 0.5;
    leg.position.set(-radius * 0.42, sy, 0);
    const ear = new THREE.Mesh(earGeo, bowMaterial);
    ear.position.set(-radius * 0.82, sy, 0);
    group.add(leg, ear);
  }

  // Hex-head clevis pin spanning the two ears
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(barRadius * 0.9, barRadius * 0.9, radius * 2.55, 10),
    pinMaterial
  );
  pin.position.set(-radius * 0.82, 0, 0);
  const pinHead = new THREE.Mesh(
    new THREE.CylinderGeometry(barRadius * 1.45, barRadius * 1.45, barRadius * 1.3, 6),
    pinMaterial
  );
  pinHead.position.set(-radius * 0.82, radius * 1.32, 0);
  group.add(pin, pinHead);

  enableShadows(group, true, true);
  return group;
}

/**
 * Instanced hexagonal bolts/fasteners for armor panels and hatches.
 * @param {Array<THREE.Matrix4|{pos:[number,number,number], rot?:[number,number,number], scale?:number}>} transforms
 */
export function createBoltInstancedMesh(transforms, material, radius = 0.013, height = 0.011) {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 6);
  const mesh = new THREE.InstancedMesh(geo, material, transforms.length);
  const dummy = new THREE.Object3D();

  transforms.forEach((t, idx) => {
    if (t instanceof THREE.Matrix4) {
      mesh.setMatrixAt(idx, t);
    } else {
      dummy.position.set(t.pos[0], t.pos[1], t.pos[2]);
      if (t.rot) dummy.rotation.set(t.rot[0], t.rot[1], t.rot[2]);
      else dummy.rotation.set(0, 0, 0);
      const s = t.scale ?? 1;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx, dummy.matrix);
    }
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds an armored intake/exhaust louver block with perimeter frame and angled slats.
 */
export function createLouverBlock(
  width,
  length,
  count,
  slatThickness,
  tiltAngle,
  slatMaterial,
  frameMaterial = slatMaterial,
  frameDepth = 0.036
) {
  const group = new THREE.Group();
  const railW = 0.024;

  const sideGeo = new THREE.BoxGeometry(railW, frameDepth, length);
  const leftRail = new THREE.Mesh(sideGeo, frameMaterial);
  leftRail.position.set(width * 0.5 - railW * 0.5, 0, 0);
  const rightRail = new THREE.Mesh(sideGeo, frameMaterial);
  rightRail.position.set(-width * 0.5 + railW * 0.5, 0, 0);

  const endGeo = new THREE.BoxGeometry(width, frameDepth, railW);
  const frontRail = new THREE.Mesh(endGeo, frameMaterial);
  frontRail.position.set(0, 0, length * 0.5 - railW * 0.5);
  const backRail = new THREE.Mesh(endGeo, frameMaterial);
  backRail.position.set(0, 0, -length * 0.5 + railW * 0.5);

  group.add(leftRail, rightRail, frontRail, backRail);

  const innerW = Math.max(0.05, width - railW * 2);
  const innerL = Math.max(0.05, length - railW * 2);
  const slatChord = (innerL / count) * 1.15;
  const slatGeo = new THREE.BoxGeometry(innerW, slatThickness, slatChord);
  const slats = new THREE.InstancedMesh(slatGeo, slatMaterial, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const z = -innerL * 0.5 + ((i + 0.5) / count) * innerL;
    dummy.position.set(0, 0, z);
    dummy.rotation.set(tiltAngle, 0, 0);
    dummy.updateMatrix();
    slats.setMatrixAt(i, dummy.matrix);
  }
  slats.instanceMatrix.needsUpdate = true;
  slats.castShadow = true;
  slats.receiveShadow = true;
  group.add(slats);

  return group;
}

/**
 * Builds a braided steel tow cable along 3D control points with forged end eyes.
 */
export function createCableMesh(points3D, radius, cableMaterial, eyeMaterial = cableMaterial, segments = 32) {
  const group = new THREE.Group();
  const pts = points3D.map((p) =>
    p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2])
  );
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, segments, radius, 8, false);
  const tube = new THREE.Mesh(tubeGeo, cableMaterial);
  tube.castShadow = true;
  tube.receiveShadow = true;
  group.add(tube);

  const endPairs = [
    { pt: pts[0], dir: curve.getTangent(0) },
    { pt: pts[pts.length - 1], dir: curve.getTangent(1).negate() },
  ];

  const sleeveGeo = new THREE.CylinderGeometry(radius * 1.48, radius * 1.48, radius * 4.2, 10);
  const eyeGeo = new THREE.TorusGeometry(radius * 2.35, radius * 0.85, 8, 16);

  for (const ep of endPairs) {
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      ep.dir.clone().normalize()
    );
    const sleeve = new THREE.Mesh(sleeveGeo, eyeMaterial);
    sleeve.position.copy(ep.pt);
    sleeve.quaternion.copy(quat);
    sleeve.castShadow = true;

    const eye = new THREE.Mesh(eyeGeo, eyeMaterial);
    eye.position.copy(ep.pt).addScaledVector(ep.dir, -radius * 3.3);
    eye.quaternion.copy(quat);
    eye.rotateX(Math.PI * 0.5);
    eye.castShadow = true;

    group.add(sleeve, eye);
  }

  return group;
}

/**
 * Enables shadow casting/receiving recursively on a group or mesh.
 */
export function enableShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}
