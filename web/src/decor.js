import * as THREE from 'three';
import { B, RB, cyl, sphere, lathe, grp, P } from './geo.js';

// Decoración: cuadros (arte generado), cortinas, plantas, lámparas, cerámicas, libros, hamaca.
// Coordenadas de plano (x este, y norte, z altura). "facing" = hacia dónde mira el objeto: 'N','S','E','W'.
const ROT = { S: 0, N: 180, E: 90, W: -90 };

function rng(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/* ---------------- Arte generado en canvas ---------------- */
const PALETTES = [
  ['#efe6d6', '#c8734b', '#7f845a', '#2f2a25', '#d9b48a'],
  ['#ece3d3', '#a5573a', '#d6a26a', '#4b5a46', '#1f1d1b'],
  ['#f3ede3', '#8a9aa6', '#c49a6c', '#3c4a52', '#e0c9a6'],
];
function artTexture(style, seed) {
  const W = 512, Hh = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const g = c.getContext('2d');
  const r = rng(seed);
  const pal = PALETTES[seed % PALETTES.length];
  g.fillStyle = pal[0];
  g.fillRect(0, 0, W, Hh);
  if (style === 'andes') {
    // Cordillera por capas, sol, neblina: paisaje de La Peña
    g.fillStyle = pal[4];
    g.beginPath(); g.arc(W * (0.25 + r() * 0.5), Hh * 0.3, 60, 0, Math.PI * 2); g.fill();
    const layers = [pal[4], pal[1], pal[2], pal[3]];
    layers.forEach((col, i) => {
      g.fillStyle = col;
      g.globalAlpha = 0.55 + i * 0.15;
      g.beginPath();
      const base = Hh * (0.45 + i * 0.13);
      g.moveTo(0, Hh);
      for (let x = 0; x <= W; x += 16) g.lineTo(x, base - Math.sin(x * 0.012 + i * 2 + seed) * 40 - Math.sin(x * 0.031 + i) * 18 - r() * 6);
      g.lineTo(W, Hh); g.closePath(); g.fill();
    });
    g.globalAlpha = 1;
  } else if (style === 'arcos') {
    // Arcos de medio punto superpuestos, estilo mid-century
    for (let i = 0; i < 4; i++) {
      g.fillStyle = pal[1 + (i % 4)];
      const w = 110 + r() * 60, x = 40 + i * 110 + r() * 20, h = 220 + r() * 140;
      g.beginPath();
      g.moveTo(x, Hh - 40); g.lineTo(x, Hh - 40 - h + w / 2);
      g.arc(x + w / 2, Hh - 40 - h + w / 2, w / 2, Math.PI, 0);
      g.lineTo(x + w, Hh - 40); g.closePath(); g.fill();
    }
  } else if (style === 'botanico') {
    // Hojas en trazo fino sobre papel
    g.strokeStyle = pal[3]; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const x0 = W / 2 + (r() - 0.5) * 60, y0 = Hh - 40, ang = -Math.PI / 2 + (r() - 0.5) * 1.6, len = 200 + r() * 160;
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 30, (y0 + y1) / 2, x1, y1); g.stroke();
      for (let k = 1; k < 9; k++) {
        const t = k / 9, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, s = 40 * (1 - t * 0.6);
        g.fillStyle = k % 2 ? pal[2] : pal[3];
        g.globalAlpha = 0.85;
        g.beginPath(); g.ellipse(px + s * 0.6, py, s, s * 0.32, ang + 0.9, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(px - s * 0.6, py, s, s * 0.32, ang - 0.9 + Math.PI, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    }
  } else {
    // Abstracto orgánico: manchas y trazos
    for (let i = 0; i < 6; i++) {
      g.fillStyle = pal[1 + (i % 4)];
      g.globalAlpha = 0.85;
      g.beginPath();
      const cx = r() * W, cy = r() * Hh, rad = 60 + r() * 140;
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.3) {
        const rr = rad * (0.75 + 0.35 * Math.sin(a * 3 + i));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = pal[3]; g.lineWidth = 5;
    g.beginPath(); g.moveTo(40, Hh * 0.7); g.bezierCurveTo(W * 0.3, Hh * 0.2, W * 0.6, Hh * 0.9, W - 40, Hh * 0.35); g.stroke();
  }
  // grano de papel / lienzo
  const img = g.getImageData(0, 0, W, Hh);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (r() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Cuadro: (x, y) = punto en la cara del muro, z = altura del centro.
export function painting(parent, name, x, y, z, w, h, facing, style, seed, M, frame = 'walnut', lamps = null) {
  const g = grp(parent, name, x, y, z, ROT[facing]);
  const fm = frame === 'brass' ? M.brass : frame === 'black' ? M.black : M.walnut;
  const ft = 0.035;
  B(g, 'Marco_Sup', -w / 2, -0.045, h / 2 - ft, w, 0.045, ft, fm);
  B(g, 'Marco_Inf', -w / 2, -0.045, -h / 2, w, 0.045, ft, fm);
  B(g, 'Marco_Izq', -w / 2, -0.045, -h / 2 + ft, ft, 0.045, h - 2 * ft, fm);
  B(g, 'Marco_Der', w / 2 - ft, -0.045, -h / 2 + ft, ft, 0.045, h - 2 * ft, fm);
  B(g, 'Paspartu', -w / 2 + ft, -0.02, -h / 2 + ft, w - 2 * ft, 0.02, h - 2 * ft, M.linenWhite);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * ft - 0.08, h - 2 * ft - 0.08),
    new THREE.MeshStandardMaterial({ map: artTexture(style, seed), roughness: 0.9 }));
  art.position.copy(P(0, -0.0215, 0));
  art.receiveShadow = true;
  g.add(art);
  if (lamps) {
    // luz de cuadro en latón
    B(g, 'Luz_Cuadro_Brazo', -0.015, -0.16, h / 2 + 0.06, 0.03, 0.16, 0.02, M.brass);
    cyl(g, 'Luz_Cuadro', 0, -0.17, h / 2 + 0.02, 0.025, w * 0.5, M.brass, 16).rotation.z = Math.PI / 2;
    lamps.push({ obj: g, local: P(0, -0.25, h / 2), intensity: 2.5, distance: 2.2 });
  }
  return g;
}

/* ---------------- Cortinas de lino ---------------- */
export function curtains(parent, name, x0, y0, axis, width, facing, M, panelW = 0.55, z0 = 0.3, h = 2.62) {
  // Dos paños recogidos a los lados de una ventana. axis = dirección del muro.
  const g = grp(parent, name);
  const pleats = Math.round(panelW * 16);
  [[-panelW - 0.03, 0], [width + 0.03, 1]].forEach(([off, i]) => {
    const geo = new THREE.PlaneGeometry(panelW, h, 40, 1);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const u = pos.getX(k) / panelW + 0.5;
      pos.setZ(k, Math.sin(u * Math.PI * 2 * pleats) * 0.035);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.sheer);
    m.castShadow = true;
    const along = off + panelW / 2;
    const d = facing === 'N' || facing === 'E' ? 0.09 : -0.09;
    if (axis === 'x') { m.position.copy(P(x0 + along, y0 + d, z0 + h / 2)); m.rotation.y = 0; }
    else { m.position.copy(P(x0 + d, y0 + along, z0 + h / 2)); m.rotation.y = Math.PI / 2; }
    g.add(m);
  });
  // barra de latón
  if (axis === 'x') B(g, 'Barra', x0 - panelW - 0.05, y0 + (facing === 'N' ? 0.08 : -0.1), z0 + h - 0.02, width + 2 * panelW + 0.1, 0.02, 0.02, M.brass);
  else B(g, 'Barra', x0 + (facing === 'E' ? 0.08 : -0.1), y0 - panelW - 0.05, z0 + h - 0.02, 0.02, width + 2 * panelW + 0.1, 0.02, M.brass);
  return g;
}

/* ---------------- Plantas ---------------- */
function leafShape(len, wid, split = false) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(wid, len * 0.25, wid * 0.9, len * 0.75, 0, len);
  s.bezierCurveTo(-wid * 0.9, len * 0.75, -wid, len * 0.25, 0, 0);
  if (split) {
    for (let k = 1; k < 4; k++) {
      const hole = new THREE.Path();
      const yy = len * (0.25 + k * 0.17);
      hole.moveTo(wid * 0.25, yy); hole.lineTo(wid * 0.85, yy + len * 0.05); hole.lineTo(wid * 0.3, yy + len * 0.035);
      s.holes.push(hole);
    }
  }
  return new THREE.ShapeGeometry(s, 8);
}
const GEO = {
  ficus: leafShape(0.32, 0.13),
  monstera: leafShape(0.5, 0.26, true),
  olive: leafShape(0.07, 0.012),
  snake: (() => { const g = new THREE.PlaneGeometry(0.07, 0.9, 1, 6); g.translate(0, 0.45, 0); const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * (1 - p.getY(k) / 0.95)); return g; })(),
  frond: leafShape(0.9, 0.12),
};

function pot(g, style, s, M) {
  if (style === 'basket') lathe(g, 'Canasto', [[0, 0.17 * s], [0.38 * s, 0.22 * s], [0.4 * s, 0.215 * s]], 0, 0, 0, M.rattan);
  else if (style === 'terracotta') lathe(g, 'Matera', [[0, 0.14 * s], [0.3 * s, 0.2 * s], [0.32 * s, 0.23 * s], [0.38 * s, 0.23 * s]], 0, 0, 0, M.pot);
  else if (style === 'black') lathe(g, 'Matera', [[0, 0.12 * s], [0.05 * s, 0.2 * s], [0.45 * s, 0.2 * s]], 0, 0, 0, M.ceramicBlack);
  else lathe(g, 'Matera', [[0, 0.15 * s], [0.08 * s, 0.19 * s], [0.42 * s, 0.22 * s], [0.44 * s, 0.2 * s]], 0, 0, 0, M.ceramicCream);
}

// type: 'ficus' (árbol de hojas grandes), 'olivo', 'monstera', 'sansevieria', 'palma'
export function plantX(parent, name, x, y, z, type, M, s = 1, seed = 1, potStyle = 'cream') {
  const g = new THREE.Group();
  g.name = name;
  g.position.copy(P(x, y, z));
  parent.add(g);
  const r = rng(seed);
  pot(g, potStyle, s, M);
  const leaves = [];
  const add = (geo, mat, px, py, pz, ry, rx, sc) => leaves.push({ geo, mat, px, py, pz, ry, rx, sc });
  if (type === 'ficus' || type === 'olivo') {
    const tall = type === 'ficus' ? 1.7 * s : 1.5 * s;
    const trunk = cyl(g, 'Tronco', 0, 0, 0.35 * s, 0.025 * s, tall - 0.3 * s, M.bark, 8, 0.015 * s);
    trunk.rotation.z = 0.04;
    const n = type === 'ficus' ? 55 : 420;
    for (let i = 0; i < n; i++) {
      const u = r() * Math.PI * 2, h = tall * (0.45 + r() * 0.55), rad = (type === 'ficus' ? 0.35 : 0.38) * s * Math.sin(((h / tall) - 0.4) * Math.PI / 0.6 * 0.9 + 0.2);
      add(type === 'ficus' ? GEO.ficus : GEO.olive, type === 'ficus' ? (i % 3 ? M.leaf : M.leafDark) : M.oliveLeaf,
        Math.cos(u) * rad * r(), h, Math.sin(u) * rad * r(), r() * 6.28, -0.4 - r() * 1.2, (0.8 + r() * 0.5) * s);
    }
  } else if (type === 'monstera') {
    for (let i = 0; i < 14; i++) {
      const u = r() * Math.PI * 2;
      add(GEO.monstera, i % 2 ? M.leaf : M.leafDark, Math.cos(u) * 0.06, 0.4 * s + r() * 0.35 * s, Math.sin(u) * 0.06, -u + Math.PI / 2, -0.5 - r() * 0.7, (0.8 + r() * 0.5) * s);
    }
  } else if (type === 'sansevieria') {
    for (let i = 0; i < 18; i++) {
      const u = r() * Math.PI * 2;
      add(GEO.snake, i % 2 ? M.snakeLeaf : M.leafDark, Math.cos(u) * 0.08 * s, 0.38 * s, Math.sin(u) * 0.08 * s, r() * 6.28, (r() - 0.5) * 0.3, (0.6 + r() * 0.5) * s);
    }
  } else { // palma (areca)
    for (let i = 0; i < 16; i++) {
      const u = (i / 16) * Math.PI * 2 + r() * 0.3;
      add(GEO.frond, M.leaf, Math.cos(u) * 0.04, 0.4 * s + r() * 0.3 * s, Math.sin(u) * 0.04, -u + Math.PI / 2, -0.35 - r() * 0.6, (1 + r() * 0.5) * s);
    }
  }
  // agrupar hojas por material en InstancedMesh
  const byKey = new Map();
  leaves.forEach((l) => { const k = l.geo.uuid + l.mat.uuid; if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(l); });
  const o = new THREE.Object3D();
  byKey.forEach((arr) => {
    const im = new THREE.InstancedMesh(arr[0].geo, arr[0].mat, arr.length);
    arr.forEach((l, i) => {
      o.position.set(l.px, l.py, l.pz); o.rotation.set(0, l.ry, 0); o.rotateX(l.rx); o.scale.setScalar(l.sc); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.castShadow = true;
    g.add(im);
  });
  return g;
}

/* ---------------- Objetos decorativos ---------------- */
export function vase(parent, name, x, y, z, style, M, s = 1) {
  const g = grp(parent, name);
  const prof = {
    botella: [[0, 0.05], [0.04, 0.08], [0.18, 0.08], [0.26, 0.03], [0.34, 0.025], [0.36, 0.035]],
    globo: [[0, 0.05], [0.05, 0.11], [0.14, 0.12], [0.22, 0.06], [0.25, 0.05]],
    alto: [[0, 0.06], [0.4, 0.075], [0.45, 0.05], [0.5, 0.06]],
    cuenco: [[0, 0.06], [0.06, 0.15], [0.09, 0.17]],
  }[style].map(([a, b]) => [a * s, b * s]);
  const mats = { botella: M.ceramicTerra, globo: M.ceramicSage, alto: M.ceramicBlack, cuenco: M.ceramicCream };
  lathe(g, 'Jarron', prof, x, y, z, mats[style]);
  if (style === 'botella' || style === 'alto') {
    // ramas secas / pampas
    const top = prof[prof.length - 1][0];
    for (let k = 0; k < 7; k++) {
      const st = cyl(g, `Rama_${k}`, x, y, z + top, 0.003, 0.45 * s + k * 0.03, M.bark, 4, 0.002);
      st.rotation.set((k - 3) * 0.12, 0, (k % 3 - 1) * 0.15);
      const pl = sphere(g, `Pampa_${k}`, x, y, z + top + 0.35 * s + k * 0.03, 0.035, M.pampas);
      pl.scale.set(0.6, 2.2, 0.6);
      pl.position.x += (k % 3 - 1) * 0.06; pl.position.z += (k - 3) * 0.04;
    }
  }
  return g;
}

export function books(parent, name, x, y, z, M, n = 4, rotDeg = 0) {
  const g = grp(parent, name, x, y, z, rotDeg);
  const cols = [M.bookA, M.bookB, M.bookC, M.linenSand];
  let zz = 0;
  for (let i = 0; i < n; i++) {
    const t = 0.025 + (i % 3) * 0.008;
    B(g, `Libro_${i}`, -0.12 + (i % 2) * 0.015, -0.16 + (i % 3) * 0.01, zz, 0.24 - (i % 2) * 0.03, 0.32 - (i % 3) * 0.02, t, cols[i % cols.length]);
    zz += t;
  }
  return g;
}

export function candles(parent, name, x, y, z, M, lamps = null) {
  const g = grp(parent, name);
  [[0, 0, 0.14], [0.08, 0.05, 0.1], [-0.07, 0.06, 0.07]].forEach(([dx, dy, h], i) => {
    cyl(g, `Vela_${i}`, x + dx, y + dy, z, 0.035, h, M.wax, 20);
    const f = sphere(g, `Llama_${i}`, x + dx, y + dy, z + h + 0.005, 0.008, M.flame, false);
    f.scale.set(1, 2.2, 1);
  });
  if (lamps) lamps.push({ obj: g, local: P(x, y, z + 0.2), intensity: 1.2, distance: 2, flicker: true });
  return g;
}

export function tray(parent, name, x, y, z, M) {
  const g = grp(parent, name);
  cyl(g, 'Bandeja', x, y, z, 0.2, 0.015, M.brass, 40);
  cyl(g, 'Borde', x, y, z + 0.015, 0.2, 0.02, M.brass, 40, 0.2);
  return g;
}

export function roundMirror(parent, name, x, y, z, r, facing, M) {
  const g = grp(parent, name, x, y, z, ROT[facing]);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 12, 64), M.brass);
  ring.position.copy(P(0, -0.03, 0)); ring.castShadow = true;
  g.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(r, 64), M.mirror);
  glass.position.copy(P(0, -0.025, 0));
  g.add(glass);
  return g;
}

export function throwBlanket(parent, name, x, y, z, w, d, mat) {
  // Manta doblada sobre un brazo o los pies de la cama
  const g = grp(parent, name);
  RB(g, 'Manta', x, y, z, w, d, 0.025, mat, 0.01);
  RB(g, 'Manta_Caida', x, y - 0.012, z - 0.28, w, 0.025, 0.3, mat, 0.01);
  return g;
}

/* ---------------- Lámparas (todas distintas) ---------------- */
// Lámpara de mesa. style: 'ceramica' | 'plisada' | 'hongo' | 'latón'
export function tableLamp(parent, name, x, y, z, style, M, lamps, power = 4) {
  const g = grp(parent, name);
  if (style === 'ceramica') {
    lathe(g, 'Base_Ceramica', [[0, 0.06], [0.05, 0.11], [0.16, 0.13], [0.27, 0.07], [0.32, 0.03]], x, y, z, M.ceramicTerra);
    lathe(g, 'Pantalla_Lino', [[0, 0.19], [0.22, 0.16]], x, y, z + 0.32, M.opal, 40, false);
  } else if (style === 'plisada') {
    cyl(g, 'Pie', x, y, z, 0.07, 0.02, M.brass, 32);
    cyl(g, 'Vastago', x, y, z + 0.02, 0.01, 0.36, M.brass, 10);
    const geo = new THREE.CylinderGeometry(0.11, 0.17, 0.2, 96, 1, true);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + 0.06 * Math.sign(Math.cos(a * 24));
      p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M.opalPleat);
    m.position.copy(P(x, y, z + 0.42));
    g.add(m);
  } else if (style === 'hongo') {
    lathe(g, 'Hongo', [[0, 0.085], [0.015, 0.085], [0.025, 0.03], [0.24, 0.022], [0.25, 0.15], [0.3, 0.135], [0.34, 0.07], [0.355, 0.0]], x, y, z, M.brass, 48);
  } else {
    lathe(g, 'Base_Laton', [[0, 0.08], [0.3, 0.05], [0.32, 0.17], [0.55, 0.12]], x, y, z, M.brass);
  }
  const top = { ceramica: 0.42, plisada: 0.42, hongo: 0.2, laton: 0.4 }[style] ?? 0.4;
  lamps.push({ obj: g, local: P(x, y, z + top), intensity: power, distance: 3.5 });
  return g;
}

// Lámpara de pie trípode de madera con pantalla tambor
export function tripodLamp(parent, name, x, y, M, lamps, z0 = 0.3) {
  const g = grp(parent, name, x, y, z0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = cyl(g, `Pata_${i}`, 0, 0, 0, 0.014, 1.45, M.walnut, 10);
    leg.position.set(Math.cos(a) * 0.16, 0.72, Math.sin(a) * 0.16);
    leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22);
  }
  lathe(g, 'Pantalla_Tambor', [[0, 0.24], [0.32, 0.24]], 0, 0, 1.35, M.opal, 48, false);
  lamps.push({ obj: g, local: P(0, 0, 1.45), intensity: 6, distance: 5 });
  return g;
}

// Colgantes
export function pendant(parent, name, x, y, style, M, lamps, ceilingZ, drop = 0.75) {
  const g = grp(parent, name);
  const z = ceilingZ - drop;
  cyl(g, 'Cable', x, y, z, 0.004, drop, M.black, 6, 0.004, false);
  cyl(g, 'Roseton', x, y, ceilingZ - 0.02, 0.06, 0.02, M.brass, 24);
  let power = 6, lz = z - 0.12;
  if (style === 'cupula') {       // campana de vidrio ahumado con remate de latón (isla)
    lathe(g, 'Remate', [[0, 0.05], [0.06, 0.035]], x, y, z - 0.06, M.brass);
    lathe(g, 'Cupula_Vidrio', [[0, 0.2], [0.08, 0.19], [0.18, 0.13], [0.25, 0.04]], x, y, z - 0.31, M.smokedGlass, 48, false);
    sphere(g, 'Bombillo', x, y, z - 0.2, 0.04, M.bulb, false);
    power = 7; lz = z - 0.2;
  } else if (style === 'tambor') { // tambor grande de rattan (estar)
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.42, 64, 1, true), M.cane);
    drum.position.copy(P(x, y, z - 0.21));
    g.add(drum);
    cyl(g, 'Difusor', x, y, z - 0.4, 0.36, 0.01, M.opal, 48, 0.36, false);
    power = 9; lz = z - 0.35;
  } else if (style === 'canasto') { // canasto tejido (jacuzzi)
    lathe(g, 'Canasto', [[0, 0.03], [0.05, 0.18], [0.2, 0.26], [0.32, 0.22]], x, y, z - 0.32, M.cane, 48, false);
    power = 5; lz = z - 0.25;
  } else {                         // globo opalino
    sphere(g, 'Globo', x, y, z - 0.24, 0.12, M.opal, false);
    lz = z - 0.12;
  }
  lamps.push({ obj: g, local: P(x, y, lz), intensity: power, distance: 5 });
  return g;
}

// Araña lineal de latón con globos (comedor)
export function linearChandelier(parent, name, x, y, len, M, lamps, ceilingZ) {
  const g = grp(parent, name);
  const z = ceilingZ - 0.85;
  [-len / 2 + 0.1, len / 2 - 0.1].forEach((dx, i) => cyl(g, `Cable_${i}`, x + dx, y, z, 0.004, 0.85, M.black, 6, 0.004, false));
  B(g, 'Barra', x - len / 2, y - 0.015, z - 0.015, len, 0.03, 0.03, M.brass);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const px = x - len / 2 + 0.15 + (i * (len - 0.3)) / (n - 1);
    const up = i % 2 ? 0.0 : -0.12;
    cyl(g, `Brazo_${i}`, px, y, z + up - 0.02, 0.008, Math.abs(up) + 0.02, M.brass, 8);
    sphere(g, `Globo_${i}`, px, y, z + up - 0.2, 0.09, M.opal, false);
  }
  lamps.push({ obj: g, local: P(x, y, z - 0.2), intensity: 12, distance: 6 });
  return g;
}

// Aplique de pared (suite): brazo de latón + pantalla cónica
export function sconce(parent, name, x, y, z, facing, M, lamps) {
  const g = grp(parent, name, x, y, z, ROT[facing]);
  cyl(g, 'Placa', 0, 0, -0.06, 0.05, 0.12, M.brass, 24).rotation.x = Math.PI / 2;
  B(g, 'Brazo', -0.01, -0.28, 0, 0.02, 0.28, 0.02, M.brass);
  lathe(g, 'Pantalla', [[0, 0.11], [0.16, 0.06]], 0, -0.3, -0.1, M.opal, 40, false);
  lamps.push({ obj: g, local: P(0, -0.3, -0.05), intensity: 4, distance: 3 });
  return g;
}

// Farol de pared exterior (corredor)
export function lantern(parent, name, x, y, z, facing, M, lamps) {
  const g = grp(parent, name, x, y, z, ROT[facing]);
  B(g, 'Soporte', -0.02, -0.15, 0.1, 0.04, 0.15, 0.03, M.black);
  B(g, 'Techo', -0.1, -0.3, 0.12, 0.2, 0.2, 0.03, M.black);
  B(g, 'Vidrio', -0.08, -0.28, -0.14, 0.16, 0.16, 0.26, M.lanternGlass, false);
  B(g, 'Base', -0.09, -0.29, -0.17, 0.18, 0.18, 0.03, M.black);
  lamps.push({ obj: g, local: P(0, -0.2, -0.02), intensity: 5, distance: 6, outdoor: true });
  return g;
}

/* ---------------- Hamaca colombiana ---------------- */
let hammockTex = null;
export function hammock(parent, name, ax, ay, bx, by, z, M) {
  if (!hammockTex) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g2 = c.getContext('2d');
    const cols = ['#b5483a', '#e0a33b', '#2f6f73', '#e9dcc4', '#6b3f6e', '#e0a33b', '#b5483a'];
    for (let i = 0; i < 32; i++) { g2.fillStyle = cols[i % cols.length]; g2.fillRect(0, i * 8, 64, 8); }
    hammockTex = new THREE.CanvasTexture(c);
    hammockTex.colorSpace = THREE.SRGBColorSpace;
  }
  const L = Math.hypot(bx - ax, by - ay), W = 1.3;
  const geo = new THREE.PlaneGeometry(L * 0.72, W, 30, 10);
  const p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const u = p.getX(k) / (L * 0.72) * 2, v = p.getY(k) / W * 2;
    const sag = -0.55 * (1 - u * u);
    const curl = 0.28 * v * v * (1 - u * u);
    p.setZ(k, sag + curl);
    p.setY(k, p.getY(k) * (0.35 + 0.65 * (1 - u * u)));
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: hammockTex, roughness: 0.95, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group();
  g.name = name;
  g.position.copy(P((ax + bx) / 2, (ay + by) / 2, z));
  g.rotation.y = Math.atan2(by - ay, bx - ax);
  m.rotation.x = -Math.PI / 2;
  g.add(m);
  // cuerdas a los ganchos
  [-1, 1].forEach((sgn) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L * 0.16, 4), M.rope);
    rope.rotation.z = Math.PI / 2;
    rope.position.set(sgn * L * 0.43, 0, 0);
    g.add(rope);
  });
  parent.add(g);
  return g;
}
