import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Coordenadas de PLANO: x = este, y = norte, z = altura (metros).
// Three.js usa Y arriba, así que plano (x, y, z) -> three (x, z, -y).
export const P = (x, y, z = 0) => new THREE.Vector3(x, z, -y);

function shadow(m, cast = true) {
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function grp(parent, name, x = 0, y = 0, z = 0, rotDeg = 0) {
  const g = new THREE.Group();
  g.name = name;
  g.position.copy(P(x, y, z));
  g.rotation.y = THREE.MathUtils.degToRad(rotDeg);
  parent.add(g);
  return g;
}

// UV en metros para que las texturas mantengan su tamaño real.
function boxGeo(w, d, h) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * sizes[f][0], uv.getY(k) * sizes[f][1]);
    }
  }
  return g;
}

// Caja con esquina mínima en (x, y, z) de plano; w = ancho (x), d = fondo (y), h = alto (z).
export function B(parent, name, x, y, z, w, d, h, mat, cast = true) {
  if (w <= 1e-3 || d <= 1e-3 || h <= 1e-3) return null;
  const m = new THREE.Mesh(boxGeo(w, d, h), mat);
  m.name = name;
  m.position.set(x + w / 2, z + h / 2, -(y + d / 2));
  parent.add(shadow(m, cast));
  return m;
}

// Caja con bordes redondeados (cojines, colchones, tapizados).
export function RB(parent, name, x, y, z, w, d, h, mat, r = 0.04) {
  const rr = Math.min(r, w / 2 - 1e-3, d / 2 - 1e-3, h / 2 - 1e-3);
  const g = new RoundedBoxGeometry(w, h, d, 3, rr);
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w, uv.getY(k) * h);
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.position.set(x + w / 2, z + h / 2, -(y + d / 2));
  parent.add(shadow(m));
  return m;
}

// Cilindro con base en z; centro (cx, cy) en plano.
export function cyl(parent, name, cx, cy, z, r, h, mat, seg = 32, rTop = r, cast = true) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, r, h, seg), mat);
  m.name = name;
  m.position.set(cx, z + h / 2, -cy);
  parent.add(shadow(m, cast));
  return m;
}

// Esfera apoyada en z (su punto más bajo).
export function sphere(parent, name, cx, cy, z, r, mat, cast = true) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 18), mat);
  m.name = name;
  m.position.set(cx, z + r, -cy);
  parent.add(shadow(m, cast));
  return m;
}

// Sólido de revolución a partir de un perfil [(altura, radio), ...].
export function lathe(parent, name, profile, cx, cy, z, mat, seg = 40, cast = true) {
  const pts = profile.map(([hz, r]) => new THREE.Vector2(Math.max(r, 0.0005), hz));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);
  m.name = name;
  m.position.set(cx, z, -cy);
  parent.add(shadow(m, cast));
  return m;
}

// Planta decorativa: maceta + follaje con hojas (no esferas lisas).
const leafGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.09, 0.12, 0, 0.32);
  s.quadraticCurveTo(-0.09, 0.12, 0, 0);
  const g = new THREE.ShapeGeometry(s, 6);
  g.translate(0, 0, 0);
  return g;
})();

export function plant(parent, name, cx, cy, z, M, s = 1, seed = 1) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(cx, z, -cy);
  parent.add(g);
  lathe(g, 'Maceta', [[0, 0.15 * s], [0.08 * s, 0.19 * s], [0.42 * s, 0.22 * s], [0.44 * s, 0.2 * s]], 0, 0, 0, M.potLight);
  let rnd = seed * 9301 + 49297;
  const rand = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  const n = Math.round(46 * s);
  for (let i = 0; i < n; i++) {
    const leaf = new THREE.Mesh(leafGeo, i % 3 ? M.leaf : M.leafDark);
    const ang = rand() * Math.PI * 2;
    const tilt = 0.35 + rand() * 0.9;
    const h = 0.42 * s + rand() * 0.75 * s;
    const sc = (0.8 + rand() * 0.9) * s;
    leaf.scale.set(sc, sc, sc);
    leaf.position.set(Math.cos(ang) * 0.05, h, Math.sin(ang) * 0.05);
    leaf.rotation.set(0, -ang + Math.PI / 2, 0);
    leaf.rotateX(-tilt);
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

// Arbusto de hojas (InstancedMesh): cientos de hojas en un elipsoide, nada de "bolas".
export function bush(parent, name, cx, cy, M, s = 1, seed = 1) {
  let rnd = seed * 7919 + 104729;
  const rand = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  const n = Math.round(420 * s);
  const groups = [new THREE.InstancedMesh(leafGeo, M.leaf, n), new THREE.InstancedMesh(leafGeo, M.leafDark, n)];
  const counts = [0, 0];
  const o = new THREE.Object3D();
  for (let i = 0; i < n * 2; i++) {
    const u = rand() * Math.PI * 2, v = Math.acos(2 * rand() - 1), r = 0.55 + 0.45 * Math.sqrt(rand());
    const x = Math.sin(v) * Math.cos(u) * r * 0.9 * s, y = Math.abs(Math.cos(v)) * r * 0.75 * s, z = Math.sin(v) * Math.sin(u) * r * 0.8 * s;
    o.position.set(cx + x, y, -cy + z);
    o.rotation.set(rand() * Math.PI, rand() * Math.PI * 2, rand() * Math.PI);
    o.scale.setScalar(0.55 + rand() * 0.5);
    o.updateMatrix();
    const g = rand() < 0.6 ? 0 : 1;
    if (counts[g] < n) groups[g].setMatrixAt(counts[g]++, o.matrix);
  }
  groups.forEach((g, i) => { g.count = counts[i]; g.name = `${name}_${i}`; g.castShadow = g.receiveShadow = true; parent.add(g); });
}
