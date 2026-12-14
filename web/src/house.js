import * as THREE from 'three';
import { B, RB, sphere, grp, bush, P } from './geo.js';
import { interiors } from './interiors.js';

// Casa La Peña: planta 15 x 15 m, retícula de columnas a 3.75 m.
// Medidas tomadas del plano (plano_planta_general.jpg). Coordenadas de plano en metros:
// origen en C13 (esquina frente-izquierda), x hacia la derecha (este), y hacia el fondo (norte).
export const FZ = 0.3; // nivel de piso terminado
export const H = 2.7;  // altura libre
// Todas las puertas y pasos (para verificar que ningún mueble las bloquee)
export const DOORS = [];

export function buildHouse(scene, M) {
  const root = grp(scene, 'Casa_La_Pena');
  const L = {
    structure: grp(root, 'Estructura'),
    roof: grp(root, 'Cubierta'),
    ceiling: grp(root, 'Cielo_Raso'),
    furniture: grp(root, 'Mobiliario'),
  };
  const lamps = [];
  lamps.lateLights = []; // luces de modelos 3D que cargan después
  site(L.structure, M);
  walls(L.structure, M);
  porch(L.structure, M);
  roof(L.roof, L.ceiling, M);
  interiors(L.furniture, M, lamps);
  return { root, layers: L, lamps };
}

/* ---------------- Terreno y losa ---------------- */
function site(E, M) {
  // El suelo lo pone el cielo HDRI proyectado (GroundedSkybox, en main.js);
  // este plano invisible solo recibe la sombra de la casa.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ opacity: 0.38 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(7.5, 0.005, -7.5);
  ground.receiveShadow = true;
  E.add(ground);
  B(E, 'Camino_Acceso', 4.9, -16, 0, 1.5, 15.0, 0.02, M.path);
  B(E, 'Zocalo_Piedra', 0, 0, 0, 15, 15, FZ - 0.02, M.stone);
  B(E, 'Piso_Barro', 0, 0, FZ - 0.02, 15, 15, 0.02, M.floor);
  [0, 0.1, 0.2].forEach((dz, i) => B(E, `Escalon_${i + 1}`, 4.9, -1.0 + 0.33 * i, dz, 1.5, 1.0 - 0.33 * i, 0.1, M.stone));
  // Arbustos de hojas junto al corredor
  const bushes = [[-1.3, 1.5], [-1.3, 4.2], [-1.4, 6.6], [-1.3, 9.3], [1.6, -1.4], [3.6, -1.5], [8.2, -1.5], [10.0, -1.4]];
  bushes.forEach(([x, y], i) => bush(E, `Arbusto_${i}`, x, y, M, 0.75 + (i % 3) * 0.15, i + 1));
}

/* ---------------- Muros con vanos ---------------- */
function windowFrame(E, axis, x0, y0, t, s, w, sill, head, M) {
  const fr = 0.06, dep = Math.min(t, 0.1), off = (t - dep) / 2, h = head - sill;
  const n = Math.max(1, Math.round(w / 1.2));
  const b = (nm, a, z, len, hh, dd = dep, o = off, m = M.frame, cast = true) =>
    axis === 'x' ? B(E, nm, x0 + a, y0 + o, FZ + z, len, dd, hh, m, cast)
                 : B(E, nm, x0 + o, y0 + a, FZ + z, dd, len, hh, m, cast);
  b('Marco_Inf', s, sill, w, fr);
  b('Marco_Sup', s, head - fr, w, fr);
  b('Marco_Izq', s, sill + fr, fr, h - 2 * fr);
  b('Marco_Der', s + w - fr, sill + fr, fr, h - 2 * fr);
  const pw = (w - 2 * fr - (n - 1) * fr) / n;
  for (let k = 1; k < n; k++) b(`Parteluz_${k}`, s + fr + k * pw + (k - 1) * fr, sill + fr, fr, h - 2 * fr);
  b('Vidrio', s + fr, sill + fr, w - 2 * fr, h - 2 * fr, 0.012, t / 2 - 0.006, M.glass, false);
  if (sill > 0.3) b('Alfeizar', s - 0.04, sill - 0.03, w + 0.08, 0.03, t + 0.06, -0.03, M.marble);
}

function doorFrame(E, axis, x0, y0, t, s, w, head, M) {
  const fr = 0.05;
  const b = (nm, a, z, len, hh) =>
    axis === 'x' ? B(E, nm, x0 + a, y0 - 0.01, FZ + z, len, t + 0.02, hh, M.frame)
                 : B(E, nm, x0 - 0.01, y0 + a, FZ + z, t + 0.02, len, hh, M.frame);
  b('Jamba_Izq', s, 0, fr, head);
  b('Jamba_Der', s + w - fr, 0, fr, head);
  b('Cabezal', s, head - fr, w, fr);
}

function wall(parent, name, x0, y0, L, axis, t, ops, M) {
  const E = grp(parent, name);
  const seg = (nm, a, len, z, h) =>
    axis === 'x' ? B(E, nm, x0 + a, y0, FZ + z, len, t, h, M.wall)
                 : B(E, nm, x0, y0 + a, FZ + z, t, len, h, M.wall);
  let pos = 0;
  [...ops].sort((a, b) => a[0] - b[0]).forEach(([s, w, sill, head, kind], i) => {
    seg(`Tramo_${i}`, pos, s - pos, 0, H);
    if (sill > 0) seg(`Antepecho_${i}`, s, w, 0, sill);
    if (head < H) seg(`Dintel_${i}`, s, w, head, H - head);
    if (kind === 'win') windowFrame(E, axis, x0, y0, t, s, w, sill, head, M);
    else if (kind === 'door' || kind === 'main') {
      doorFrame(E, axis, x0, y0, t, s, w, head, M);
      DOORS.push(axis === 'x' ? { name, x0: x0 + s, x1: x0 + s + w, y0, y1: y0 + t } : { name, x0, x1: x0 + t, y0: y0 + s, y1: y0 + s + w });
    }
    pos = s + w;
  });
  seg('Tramo_fin', pos, L - pos, 0, H);
}

function walls(parent, M) {
  const E = grp(parent, 'Muros');
  const T = 0.2, t = 0.12;
  // [nombre, x0, y0, largo, eje, espesor, vanos[(inicio, ancho, antepecho, dintel, tipo)]]
  const list = [
    // Estar auxiliar: media pared (0.90 m) y vidrio hasta el techo, norte y oeste
    ['Muro_N_Estar', 0, 14.8, 7.5, 'x', T, [[0.2, 7.1, 0.9, 2.7, 'win']]],
    ['Muro_O_Estar', 0, 11.31, 3.49, 'y', T, [[0.1, 3.29, 0.9, 2.7, 'win']]],
    ['Muro_N_Jacuzzi_Suite', 7.5, 14.8, 7.5, 'x', T, [[0.9, 1.8, 1.0, 2.3, 'win'], [4.7, 2.0, 0.9, 2.3, 'win']]],
    ['Muro_E', 14.8, 0, 14.8, 'y', T, [[1.2, 1.6, 1.0, 2.3, 'win'], [5.2, 1.6, 1.0, 2.3, 'win'], [9.0, 0.8, 1.6, 2.2, 'win']]], // la suite apoya la cama en este muro
    ['Muro_S_Hab1', 11.45, 0, 3.35, 'x', T, [[0.8, 1.6, 1.0, 2.3, 'win']]],
    ['Muro_O_Casa', 1.8, 2.43, 8.76, 'y', T, [[0.77, 1.4, 1.1, 2.3, 'win'], [3.67, 1.8, 0.9, 2.3, 'win'], [6.67, 1.4, 1.0, 2.3, 'win']]],
    ['Muro_S_Casa', 2.0, 2.43, 9.25, 'x', T, [[0.6, 1.4, 1.1, 2.3, 'win'], [3.03, 1.2, 0, 2.4, 'main'], [5.0, 1.8, 0.6, 2.4, 'win'], [7.2, 1.6, 0.6, 2.4, 'win']]],
    ['Muro_Hab_Oeste', 11.25, 0, 8.0, 'y', T, [[0.8, 1.2, 1.0, 2.3, 'win'], [3.05, 0.9, 0, 2.2, 'door'], [7.0, 0.9, 0, 2.2, 'door']]],
    ['Div_Hab1_Hab2', 11.45, 3.94, 3.35, 'x', t, []],
    ['Div_Hab2_Norte', 11.45, 7.94, 3.35, 'x', t, []],
    ['Muro_Vestier_Oeste', 11.25, 8.0, 3.0, 'y', T, [[2.1, 0.85, 0, 2.2, 'door']]], // entrada al vestier desde el hall
    ['Div_Suite_Sur', 11.45, 10.94, 3.35, 'x', t, [[0.72, 0.8, 0, 2.2, 'door']]], // paso vestier -> suite
    ['Div_Vestier_Bano', 12.94, 8.06, 2.88, 'y', t, [[1.5, 0.75, 0, 2.2, 'door']]],
    ['Div_Jacuzzi_Suite', 11.25, 11.0, 3.8, 'y', T, [[3.0, 0.75, 0, 2.2, 'door']]], // suite <-> jacuzzi
    ['Muro_S_Jacuzzi', 7.56, 11.19, 3.69, 'x', t, [[0.7, 0.9, 0, 2.2, 'door']]], // jacuzzi cerrado, con su puerta al hall
    ['Div_Estar_Jacuzzi', 7.44, 11.31, 3.49, 'y', t, []],
    ['Muro_S_Estar', 0, 11.19, 7.5, 'x', t, [[0.4, 1.0, 0, 2.2, 'door'], [6.05, 0.9, 0, 2.2, 'door']]],
    ['Div_Hab3_Sur', 2.0, 8.19, 3.89, 'x', t, []],
    ['Div_Hab3_Este', 5.89, 8.31, 2.88, 'y', t, [[0.1, 0.85, 0, 2.2, 'door']]],
    ['Div_Banos_Sur', 7.0, 7.94, 3.31, 'x', t, []],
    ['Div_Bano_Oeste', 6.94, 8.06, 2.08, 'y', t, []],
    ['Div_Bano_Ropas', 8.64, 8.06, 2.08, 'y', t, []],
    ['Div_Ropas_Este', 10.19, 8.06, 2.08, 'y', t, []],
    ['Div_Banos_Norte', 6.94, 10.14, 3.37, 'x', t, [[0.45, 0.75, 0, 2.2, 'door'], [2.0, 0.8, 0, 2.2, 'door']]],
  ];
  list.forEach(([n, x0, y0, len, ax, th, ops]) => wall(E, n, x0, y0, len, ax, th, ops, M));

  // Puerta principal doble en nogal con tiradores de latón
  const D = grp(parent, 'Puerta_Principal');
  B(D, 'Hoja_Izq', 5.08, 2.50, FZ, 0.55, 0.05, 2.35, M.walnutDark);
  B(D, 'Hoja_Der', 5.63, 2.50, FZ, 0.55, 0.05, 2.35, M.walnutDark);
  for (let k = 0; k < 5; k++) {
    B(D, `Ranura_I_${k}`, 5.12 + k * 0.1, 2.493, FZ + 0.15, 0.02, 0.008, 2.05, M.black);
    B(D, `Ranura_D_${k}`, 5.69 + k * 0.1, 2.493, FZ + 0.15, 0.02, 0.008, 2.05, M.black);
  }
  B(D, 'Tirador_I', 5.56, 2.43, FZ + 0.6, 0.03, 0.05, 1.1, M.brass);
  B(D, 'Tirador_D', 5.71, 2.43, FZ + 0.6, 0.03, 0.05, 1.1, M.brass);
}

/* ---------------- Corredor con arcos ---------------- */
function archMesh(E, name, L, M) {
  const rise = 0.5, top = 0.7, n = 24;
  const s = new THREE.Shape();
  s.moveTo(0, top);
  s.lineTo(0, 0);
  for (let k = 1; k < n; k++) {
    const th = Math.PI - (Math.PI * k) / n;
    s.lineTo(L / 2 + (L / 2) * Math.cos(th), rise * Math.sin(th));
  }
  s.lineTo(L, 0);
  s.lineTo(L, top);
  s.closePath();
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 24 }), M.wall);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  E.add(m);
  return m;
}

function porch(parent, M) {
  const E = grp(parent, 'Corredor_Arcos');
  const cs = 0.35;
  const cols = [[0, 0], [3.575, 0], [7.325, 0], [10.9, 0], [0, 3.575], [0, 7.325], [0, 10.84]];
  cols.forEach(([x, y], i) => {
    B(E, `Columna_${i + 1}_Base`, x - 0.03, y - 0.03, FZ, cs + 0.06, cs + 0.06, 0.35, M.stone);
    B(E, `Columna_${i + 1}`, x, y, FZ + 0.35, cs, cs, H - 0.35, M.wall);
    B(E, `Columna_${i + 1}_Capitel`, x - 0.02, y - 0.02, FZ + H - 0.12, cs + 0.04, cs + 0.04, 0.06, M.wall);
  });
  const front = [[0.35, 3.575], [3.925, 7.325], [7.675, 10.9]];
  front.forEach(([a, b], i) => {
    const m = archMesh(E, `Arco_Frente_${i + 1}`, b - a, M);
    m.position.set(a, FZ + 2.0, -0.325);
  });
  const side = [[0.35, 3.575], [3.925, 7.325], [7.675, 10.84]];
  side.forEach(([a, b], i) => {
    const m = archMesh(E, `Arco_Lateral_${i + 1}`, b - a, M);
    m.rotation.y = Math.PI / 2;
    m.position.set(0.025, FZ + 2.0, -a);
  });
  // Barandas de madera
  const rails = [['x', 0.35, 3.575], ['x', 3.925, 4.9], ['x', 6.4, 7.325], ['x', 7.675, 10.9],
                 ['y', 0.35, 3.575], ['y', 3.925, 7.325], ['y', 7.675, 10.84]];
  const balGeo = new THREE.BoxGeometry(0.045, 0.72, 0.045);
  rails.forEach(([ax, a, b], i) => {
    const R = grp(E, `Baranda_${i + 1}`);
    const L = b - a;
    const cnt = Math.floor(L / 0.14);
    const sp = L / cnt;
    if (ax === 'x') {
      RB(R, 'Pasamanos', a, 0.1, FZ + 0.82, L, 0.15, 0.06, M.walnut, 0.015);
      B(R, 'Riel_Inf', a, 0.14, FZ + 0.06, L, 0.08, 0.04, M.walnut);
    } else {
      RB(R, 'Pasamanos', 0.1, a, FZ + 0.82, 0.15, L, 0.06, M.walnut, 0.015);
      B(R, 'Riel_Inf', 0.14, a, FZ + 0.06, 0.08, L, 0.04, M.walnut);
    }
    const inst = new THREE.InstancedMesh(balGeo, M.walnut, cnt - 1);
    const mtx = new THREE.Matrix4();
    for (let k = 1; k < cnt; k++) {
      const p = ax === 'x' ? P(a + k * sp, 0.1775, FZ + 0.1 + 0.36) : P(0.1775, a + k * sp, FZ + 0.1 + 0.36);
      mtx.makeTranslation(p.x, p.y, p.z);
      inst.setMatrixAt(k - 1, mtx);
    }
    inst.castShadow = inst.receiveShadow = true;
    R.add(inst);
  });
}

/* ---------------- Cubierta y cielo raso ---------------- */
function roof(R, Cl, M) {
  const o = 0.7, z0 = FZ + H + 0.04, apex = z0 + (7.5 + o) * 0.42;
  const c = [[-o, -o], [15 + o, -o], [15 + o, 15 + o], [-o, 15 + o]];
  const Ld = 15 + 2 * o;
  const slant = Math.hypot(7.5 + o, apex - z0);
  const pos = [], uv = [];
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4];
    [P(a[0], a[1], z0), P(b[0], b[1], z0), P(7.5, 7.5, apex)].forEach((v) => pos.push(v.x, v.y, v.z));
    uv.push(0, 0, Ld, 0, Ld / 2, slant);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const tiles = new THREE.Mesh(g, M.roof);
  tiles.name = 'Tejado';
  tiles.castShadow = tiles.receiveShadow = true;
  R.add(tiles);
  // Aleros: fascia y plafón de madera
  B(R, 'Fascia_S', -o, -o, z0 - 0.2, Ld, 0.05, 0.22, M.walnutDark);
  B(R, 'Fascia_N', -o, 15 + o - 0.05, z0 - 0.2, Ld, 0.05, 0.22, M.walnutDark);
  B(R, 'Fascia_O', -o, -o + 0.05, z0 - 0.2, 0.05, Ld - 0.1, 0.22, M.walnutDark);
  B(R, 'Fascia_E', 15 + o - 0.05, -o + 0.05, z0 - 0.2, 0.05, Ld - 0.1, 0.22, M.walnutDark);
  B(R, 'Plafon_S', -o, -o, z0 - 0.02, Ld, o, 0.02, M.ceiling);
  B(R, 'Plafon_N', -o, 15, z0 - 0.02, Ld, o, 0.02, M.ceiling);
  B(R, 'Plafon_O', -o, 0, z0 - 0.02, o, 15, 0.02, M.ceiling);
  B(R, 'Plafon_E', 15, 0, z0 - 0.02, o, 15, 0.02, M.ceiling);
  // Cielo raso en madera (interior y corredores)
  B(Cl, 'Cielo_Madera', 0, 0, FZ + H, 15, 15, 0.04, M.ceiling);
  // Vigas de madera a la vista en el corredor
  for (let k = 0; k < 7; k++) B(Cl, `Viga_Corredor_${k}`, 1.8 + k * 1.6, 0.35, FZ + H - 0.12, 0.1, 2.05, 0.12, M.walnutDark);
}
