import * as THREE from 'three';
import { B, RB, cyl, sphere, lathe, grp, plant, bush, P } from './geo.js';

// Casa La Peña: planta 15 x 15 m, retícula de columnas a 3.75 m.
// Medidas tomadas del plano (plano_planta_general.jpg). Coordenadas de plano en metros:
// origen en C13 (esquina frente-izquierda), x hacia la derecha (este), y hacia el fondo (norte).
export const FZ = 0.3; // nivel de piso terminado
export const H = 2.7;  // altura libre

export function buildHouse(scene, M) {
  const root = grp(scene, 'Casa_La_Pena');
  const L = {
    structure: grp(root, 'Estructura'),
    roof: grp(root, 'Cubierta'),
    ceiling: grp(root, 'Cielo_Raso'),
    furniture: grp(root, 'Mobiliario'),
  };
  const lamps = [];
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
    else if (kind === 'door' || kind === 'main') doorFrame(E, axis, x0, y0, t, s, w, head, M);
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

/* ---------------- Mobiliario e interiorismo ---------------- */
function bed(parent, name, x, y, rot, w, L, M, throwMat, headH = 1.2) {
  const g = grp(parent, name, x, y, FZ, rot);
  // Local: ancho en x (0..w), largo en y (0..L), cabecero en y = L
  B(g, 'Base', 0, 0, 0.1, w, L - 0.06, 0.24, M.walnut);
  B(g, 'Zocalo', 0.05, 0.05, 0, w - 0.1, L - 0.16, 0.1, M.black);
  RB(g, 'Colchon', 0.02, 0.02, 0.34, w - 0.04, L - 0.1, 0.24, M.linenWhite, 0.06);
  RB(g, 'Edredon', -0.03, -0.03, 0.52, w + 0.06, L * 0.72, 0.09, M.linenSand, 0.04);
  RB(g, 'Pie_Cama', -0.05, 0.22, 0.55, w + 0.1, 0.45, 0.07, throwMat, 0.03);
  const n = w > 1.2 ? 2 : 1;
  const pw = (w - 0.12) / n;
  for (let k = 0; k < n; k++) RB(g, `Almohada_${k}`, 0.06 + k * pw, L - 0.58, 0.56, pw - 0.04, 0.42, 0.17, M.linenWhite, 0.07);
  RB(g, 'Cojin_Deco', w / 2 - 0.25, L - 0.72, 0.6, 0.5, 0.14, 0.32, M.jacquardCream, 0.05);
  RB(g, 'Cabecero', -0.15, L - 0.07, 0, w + 0.3, 0.09, headH, M.linenCream, 0.04);
  return g;
}

function nightstand(parent, name, x, y, rot, M, lamps, lamp = true, nw = 0.48) {
  const g = grp(parent, name, x, y, FZ, rot);
  RB(g, 'Cuerpo', 0, 0, 0.14, nw, 0.4, 0.42, M.walnut, 0.01);
  [[0.03, 0.03], [nw - 0.06, 0.03], [0.03, 0.34], [nw - 0.06, 0.34]].forEach(([a, b], i) => B(g, `Pata_${i}`, a, b, 0, 0.03, 0.03, 0.14, M.brass));
  B(g, 'Tirador', nw / 2 - 0.1, -0.01, 0.4, 0.2, 0.012, 0.012, M.brass);
  if (lamp) {
    lathe(g, 'Lampara_Base', [[0, 0.07], [0.04, 0.08], [0.18, 0.04], [0.26, 0.025]], nw / 2, 0.2, 0.56, M.brass);
    lathe(g, 'Lampara_Pantalla', [[0, 0.16], [0.22, 0.12]], nw / 2, 0.2, 0.8, M.opal, 40, false);
    lamps.push({ obj: g, local: P(nw / 2, 0.2, 0.9), intensity: 4, distance: 3.5 });
  }
  return g;
}

function pendantGlobe(E, name, x, y, zBottom, r, mat, M, lamps, power = 10) {
  cyl(E, `${name}_Cable`, x, y, zBottom + 2 * r, 0.004, FZ + H - (zBottom + 2 * r), M.black, 6, 0.004, false);
  cyl(E, `${name}_Roseton`, x, y, FZ + H - 0.02, 0.06, 0.02, M.brass, 24);
  sphere(E, name, x, y, zBottom, r, mat, false);
  lamps.push({ obj: E, local: P(x, y, zBottom + r), intensity: power, distance: 6 });
}

function interiors(F, M, lamps) {
  /* ---- SALA (concepto abierto con el comedor) ---- */
  const S = grp(F, 'Sala');
  // Pared de TV en listones de nogal, sobre el muro de las habitaciones (x = 11.25)
  B(S, 'Fondo_Listones', 11.2, 4.1, FZ, 0.05, 2.75, H, M.walnutDark);
  for (let k = 0; k < 34; k++) B(S, `Liston_${k}`, 11.165, 4.12 + k * 0.08, FZ, 0.035, 0.04, H, M.walnut);
  B(S, 'Pantalla_TV', 11.13, 4.8, FZ + 1.05, 0.035, 1.45, 0.82, M.screen);
  RB(S, 'Consola_Flotante', 10.72, 4.45, FZ + 0.3, 0.42, 2.1, 0.32, M.walnutDark, 0.01);
  B(S, 'Tira_LED', 10.72, 4.45, FZ + 0.29, 0.42, 2.1, 0.008, M.led, false);
  B(S, 'Alfombra', 7.15, 3.35, FZ, 3.4, 3.7, 0.012, M.rugSand);
  // Sofá en L de lino crema, de espaldas al comedor, mirando a la TV
  const so = grp(S, 'Sofa_L');
  RB(so, 'Base', 7.35, 3.7, FZ + 0.08, 0.95, 3.0, 0.3, M.linenCream, 0.04);
  RB(so, 'Respaldo', 7.35, 3.7, FZ + 0.38, 0.24, 3.0, 0.46, M.linenCream, 0.06);
  RB(so, 'Brazo_N', 7.35, 6.7, FZ + 0.08, 0.95, 0.2, 0.56, M.linenCream, 0.05);
  RB(so, 'Chaise', 7.35, 2.8, FZ + 0.08, 1.7, 0.9, 0.3, M.linenCream, 0.04);
  RB(so, 'Cojin_Chaise', 7.6, 2.83, FZ + 0.38, 1.42, 0.84, 0.14, M.linenCream, 0.06);
  RB(so, 'Respaldo_Chaise', 7.35, 2.8, FZ + 0.38, 0.24, 0.9, 0.46, M.linenCream, 0.06);
  for (let i = 0; i < 3; i++) {
    RB(so, `Cojin_Asiento_${i}`, 7.6, 3.72 + i * 0.99, FZ + 0.38, 0.68, 0.96, 0.15, M.linenCream, 0.06);
    RB(so, `Cojin_Respaldo_${i}`, 7.59, 3.78 + i * 0.99, FZ + 0.52, 0.2, 0.88, 0.42, M.linenSand, 0.08);
  }
  [[7.75, 3.9, M.jacquardTerra], [7.75, 5.15, M.jacquardOlive], [7.75, 6.25, M.jacquardTerra]].forEach(([x, y, m], i) =>
    RB(so, `Cojin_Deco_${i}`, x, y, FZ + 0.58, 0.14, 0.42, 0.4, m, 0.06));
  // Consola detrás del sofá con lámparas
  RB(S, 'Consola_Respaldo', 6.95, 3.9, FZ, 0.36, 2.4, 0.75, M.walnut, 0.01);
  lathe(S, 'Lampara_Consola_1', [[0, 0.08], [0.3, 0.05], [0.32, 0.17], [0.55, 0.12]], 7.13, 4.3, FZ + 0.75, M.brass);
  lathe(S, 'Lampara_Consola_2', [[0, 0.08], [0.3, 0.05], [0.32, 0.17], [0.55, 0.12]], 7.13, 5.9, FZ + 0.75, M.brass);
  lamps.push({ obj: S, local: P(7.13, 4.3, FZ + 1.2), intensity: 5, distance: 4 });
  // Mesa de centro en mármol
  cyl(S, 'Mesa_Centro_Pedestal', 9.35, 5.2, FZ, 0.3, 0.34, M.walnutDark, 48, 0.22);
  cyl(S, 'Mesa_Centro_Marmol', 9.35, 5.2, FZ + 0.34, 0.6, 0.05, M.marble, 64);
  lathe(S, 'Florero', [[0, 0.06], [0.1, 0.1], [0.22, 0.06], [0.3, 0.04]], 9.15, 5.05, FZ + 0.39, M.brass);
  B(S, 'Libros', 9.45, 5.25, FZ + 0.39, 0.3, 0.22, 0.06, M.linenSand);
  // Butacas de terciopelo
  [[9.6, 3.05, 187], [10.55, 3.45, 214]].forEach(([x, y, r], i) => armchair(S, `Butaca_${i + 1}`, x, y, r, M.velvetTerra, M));
  // Lámpara de arco
  cyl(S, 'Lampara_Arco_Base', 7.0, 7.3, FZ, 0.17, 0.05, M.marble, 40);
  cyl(S, 'Lampara_Arco_Poste', 7.0, 7.3, FZ + 0.05, 0.014, 1.95, M.brass, 12);
  B(S, 'Lampara_Arco_Brazo', 7.0, 7.285, FZ + 1.97, 1.4, 0.03, 0.03, M.brass);
  lathe(S, 'Lampara_Arco_Pantalla', [[0, 0.24], [0.2, 0.07]], 8.4, 7.3, FZ + 1.72, M.brass);
  lamps.push({ obj: S, local: P(8.4, 7.3, FZ + 1.7), intensity: 6, distance: 5 });
  plant(S, 'Planta_Sala_1', 10.75, 3.0, FZ, M, 1.25, 3);
  plant(S, 'Planta_Sala_2', 10.85, 7.45, FZ, M, 1.0, 7);
  [[8.0, 4.0], [9.6, 4.0], [8.0, 6.4], [9.6, 6.4], [10.6, 5.2]].forEach(([x, y], i) =>
    cyl(S, `Spot_${i}`, x, y, FZ + H - 0.012, 0.045, 0.012, M.bulb, 16, 0.045, false));

  /* ---- COMEDOR ---- */
  const D = grp(F, 'Comedor');
  B(D, 'Alfombra', 2.75, 5.65, FZ, 2.4, 2.35, 0.012, M.rugWoven);
  RB(D, 'Mesa_Tablero', 2.85, 6.35, FZ + 0.71, 2.2, 1.0, 0.05, M.oak, 0.012);
  B(D, 'Mesa_Pata_O', 3.1, 6.5, FZ, 0.08, 0.7, 0.71, M.walnutDark);
  B(D, 'Mesa_Pata_E', 4.72, 6.5, FZ, 0.08, 0.7, 0.71, M.walnutDark);
  B(D, 'Camino_Mesa', 3.4, 6.72, FZ + 0.76, 1.1, 0.28, 0.004, M.linenSand);
  lathe(D, 'Centro_Mesa', [[0, 0.12], [0.05, 0.2], [0.08, 0.22]], 3.95, 6.86, FZ + 0.764, M.marble);
  [3.25, 3.95, 4.65].forEach((x, i) => {
    diningChair(D, `Silla_S_${i + 1}`, x, 6.05, 180, M);
    diningChair(D, `Silla_N_${i + 1}`, x, 7.65, 0, M);
  });
  [3.35, 3.95, 4.55].forEach((x, i) => pendantGlobe(D, `Globo_${i}`, x, 6.86, FZ + 1.5, 0.14, M.opal, M, lamps, 8));
  const A = grp(D, 'Aparador');
  RB(A, 'Cuerpo', 2.0, 5.75, FZ + 0.12, 0.45, 1.6, 0.68, M.walnut, 0.01);
  for (let k = 0; k < 4; k++) B(A, `Puerta_${k}`, 2.45, 5.77 + k * 0.4, FZ + 0.15, 0.008, 0.38, 0.62, M.walnutDark);
  B(A, 'Zocalo', 2.05, 5.8, FZ, 0.35, 1.5, 0.12, M.black);
  lathe(A, 'Lampara_Aparador', [[0, 0.07], [0.35, 0.04], [0.36, 0.16], [0.6, 0.11]], 2.22, 6.2, FZ + 0.8, M.brass);
  B(A, 'Cuadro', 2.0, 6.0, FZ + 1.3, 0.03, 1.1, 0.75, M.walnutDark);
  B(A, 'Cuadro_Lienzo', 2.03, 6.04, FZ + 1.34, 0.005, 1.02, 0.67, M.linenSage);
  plant(D, 'Planta_Comedor', 5.55, 7.8, FZ, M, 0.9, 11);

  /* ---- COCINA ---- */
  const K = grp(F, 'Cocina');
  B(K, 'Base_Sur', 2.0, 2.63, FZ + 0.1, 2.4, 0.6, 0.76, M.walnut);
  B(K, 'Zocalo_Sur', 2.0, 2.63, FZ, 2.4, 0.55, 0.1, M.black);
  B(K, 'Meson_Sur', 2.0, 2.63, FZ + 0.86, 2.4, 0.62, 0.04, M.marble);
  B(K, 'Base_Oeste', 2.0, 3.23, FZ + 0.1, 0.6, 1.72, 0.76, M.walnut);
  B(K, 'Zocalo_Oeste', 2.0, 3.23, FZ, 0.55, 1.72, 0.1, M.black);
  B(K, 'Meson_Oeste', 2.0, 3.25, FZ + 0.86, 0.62, 1.7, 0.04, M.marble);
  B(K, 'Salpicadero_Marmol', 2.0, 2.63, FZ + 0.9, 2.4, 0.02, 0.55, M.marble);
  B(K, 'Lavaplatos', 2.95, 2.75, FZ + 0.898, 0.7, 0.4, 0.006, M.black);
  cyl(K, 'Grifo', 3.3, 2.72, FZ + 0.9, 0.014, 0.35, M.brass, 12);
  B(K, 'Grifo_Cano', 3.286, 2.72, FZ + 1.22, 0.028, 0.2, 0.028, M.brass);
  B(K, 'Estufa', 2.08, 3.95, FZ + 0.898, 0.48, 0.62, 0.006, M.black);
  for (let k = 0; k < 5; k++) B(K, `Tirador_${k}`, 2.15 + k * 0.48, 3.231, FZ + 0.8, 0.3, 0.014, 0.014, M.brass);
  B(K, 'Columna_Nevera', 4.4, 2.63, FZ, 0.62, 0.68, 2.25, M.walnutDark);
  B(K, 'Nevera_Puerta', 4.42, 3.31, FZ + 0.05, 0.58, 0.01, 2.15, M.steel);
  B(K, 'Alacena', 3.6, 2.63, FZ + 1.55, 0.8, 0.36, 0.8, M.walnut);
  const I = grp(K, 'Isla_Marmol');
  B(I, 'Cuerpo', 3.15, 4.25, FZ, 1.5, 0.62, 0.86, M.walnutDark);
  B(I, 'Tapa', 3.05, 4.2, FZ + 0.86, 1.7, 0.85, 0.05, M.marble);
  B(I, 'Cascada_O', 3.05, 4.2, FZ, 0.05, 0.85, 0.86, M.marble);
  B(I, 'Cascada_E', 4.7, 4.2, FZ, 0.05, 0.85, 0.86, M.marble);
  cyl(I, 'Frutero', 3.5, 4.55, FZ + 0.91, 0.17, 0.05, M.teak, 40, 0.2);
  [[3.45, 4.5, 0.05], [3.55, 4.6, 0.045], [3.42, 4.62, 0.045]].forEach(([x, y, r], i) => sphere(I, `Fruta_${i}`, x, y, FZ + 0.95, r, i ? M.velvetOlive : M.velvetTerra));
  [3.45, 3.9, 4.35].forEach((x, i) => {
    const st = grp(K, `Butaco_${i + 1}`, x, 5.3, FZ);
    cyl(st, 'Base', 0, 0, 0, 0.2, 0.02, M.brass, 32);
    cyl(st, 'Poste', 0, 0, 0.02, 0.022, 0.58, M.brass, 12);
    cyl(st, 'Aro', 0, 0, 0.25, 0.16, 0.015, M.brass, 32);
    RB(st, 'Asiento', -0.19, -0.19, 0.6, 0.38, 0.38, 0.09, M.leather, 0.04);
  });
  [3.6, 4.2].forEach((x, i) => {
    cyl(K, `Cable_Isla_${i}`, x, 4.62, FZ + 1.77, 0.004, H - 1.77, M.black, 6, 0.004, false);
    lathe(K, `Campana_${i}`, [[0, 0.15], [0.06, 0.145], [0.2, 0.04], [0.22, 0.02]], x, 4.62, FZ + 1.55, M.brass);
    lamps.push({ obj: K, local: P(x, 4.62, FZ + 1.5), intensity: 7, distance: 4 });
  });

  /* ---- HABITACIÓN 1 (cama queen) ---- */
  const h1 = grp(F, 'Hab1');
  B(h1, 'Alfombra', 12.0, 1.4, FZ, 2.5, 2.2, 0.012, M.rugSand);
  B(h1, 'Panel_Listones', 11.6, 3.88, FZ + 1.25, 3.1, 0.05, 1.45, M.walnut);
  bed(h1, 'Cama_Queen', 12.3, 3.94 - 2.05, 0, 1.6, 2.05, M, M.velvetTerra);
  nightstand(h1, 'Mesa_Noche_1', 11.75, 3.94 - 0.42, 0, M, lamps);
  nightstand(h1, 'Mesa_Noche_2', 13.98, 3.94 - 0.42, 0, M, lamps);
  RB(h1, 'Escritorio', 14.3, 1.2, FZ + 0.72, 0.5, 1.4, 0.04, M.walnut, 0.008);
  B(h1, 'Escritorio_Pata_1', 14.32, 1.25, FZ, 0.46, 0.04, 0.72, M.brass);
  B(h1, 'Escritorio_Pata_2', 14.32, 2.51, FZ, 0.46, 0.04, 0.72, M.brass);
  armchair(h1, 'Silla_Escritorio', 14.0, 1.9, 90, M.leather, M, 0.75);
  plant(h1, 'Planta_Hab1', 11.75, 0.55, FZ, M, 0.9, 13);

  /* ---- HABITACIÓN 2 (dos sencillas) ---- */
  const h2 = grp(F, 'Hab2');
  B(h2, 'Alfombra', 11.9, 5.5, FZ, 2.7, 1.6, 0.012, M.rugWoven);
  bed(h2, 'Cama_1', 12.95, 6.01, 180, 1.0, 1.95, M, M.linenOlive);
  bed(h2, 'Cama_2', 14.55, 6.01, 180, 1.0, 1.95, M, M.linenOlive);
  nightstand(h2, 'Mesa_Noche', 13.68, 4.46, 180, M, lamps);
  const cl = grp(h2, 'Closet');
  B(cl, 'Cuerpo', 12.4, 7.34, FZ, 2.4, 0.6, 2.4, M.walnut);
  for (let k = 0; k < 4; k++) B(cl, `Tirador_${k}`, 12.68 + k * 0.6, 7.33, FZ + 0.9, 0.015, 0.012, 0.6, M.brass);
  RB(h2, 'Banca_Ventana', 14.3, 5.2, FZ, 0.5, 1.6, 0.45, M.leather, 0.04);

  /* ---- HABITACIÓN 3 (dos sencillas) ---- */
  const h3 = grp(F, 'Hab3');
  B(h3, 'Alfombra', 2.4, 8.6, FZ, 3.2, 1.6, 0.012, M.rugSand);
  bed(h3, 'Cama_1', 2.45, 11.19 - 1.95, 0, 1.0, 1.95, M, M.linenBlue);
  bed(h3, 'Cama_2', 4.25, 11.19 - 1.95, 0, 1.0, 1.95, M, M.linenBlue);
  nightstand(h3, 'Mesa_Noche', 3.51, 11.19 - 0.42, 0, M, lamps);
  B(h3, 'Repisa_Listones', 2.2, 11.14, FZ + 1.3, 3.4, 0.05, 1.2, M.walnut);
  RB(h3, 'Escritorio', 2.1, 8.31, FZ + 0.72, 1.3, 0.55, 0.04, M.walnut, 0.008);
  B(h3, 'Cajonera', 2.1, 8.31, FZ, 0.45, 0.55, 0.72, M.walnutDark);

  /* ---- SUITE (cama king, cabecero contra el muro este, como en el plano) ---- */
  const su = grp(F, 'Suite');
  B(su, 'Alfombra', 12.2, 11.75, FZ, 2.45, 2.5, 0.012, M.rugSand);
  B(su, 'Fondo_Cabecero', 14.77, 11.4, FZ, 0.03, 3.2, H, M.walnutDark);
  for (let k = 0; k < 40; k++) B(su, `Liston_${k}`, 14.735, 11.42 + k * 0.08, FZ, 0.035, 0.04, H, M.walnut);
  bed(su, 'Cama_King', 12.63, 13.95, -90, 1.9, 2.1, M, M.velvetTerra, 1.35);
  nightstand(su, 'Mesa_Noche_1', 14.33, 12.0, -90, M, lamps, true, 0.45);
  nightstand(su, 'Mesa_Noche_2', 14.33, 14.45, -90, M, lamps, true, 0.45);
  pendantGlobe(su, 'Colgante_1', 14.5, 11.78, FZ + 1.1, 0.11, M.opal, M, lamps, 5);
  pendantGlobe(su, 'Colgante_2', 14.5, 14.22, FZ + 1.1, 0.11, M.opal, M, lamps, 5);
  RB(su, 'Banca_Pie_Cama', 12.1, 12.25, FZ + 0.06, 0.45, 1.5, 0.4, M.leather, 0.05);
  B(su, 'Banca_Patas', 12.15, 12.3, FZ, 0.35, 1.4, 0.06, M.brass);
  // Escritorio y cómoda sobre el muro oeste
  RB(su, 'Escritorio', 11.45, 11.6, FZ + 0.74, 0.55, 1.2, 0.04, M.walnut, 0.008);
  B(su, 'Escritorio_Pata_1', 11.47, 11.62, FZ, 0.5, 0.04, 0.74, M.brass);
  B(su, 'Escritorio_Pata_2', 11.47, 12.74, FZ, 0.5, 0.04, 0.74, M.brass);
  lathe(su, 'Lampara_Escritorio', [[0, 0.07], [0.3, 0.03], [0.31, 0.13], [0.5, 0.09]], 11.7, 11.8, FZ + 0.78, M.brass);
  armchair(su, 'Silla_Escritorio', 12.25, 12.2, -90, M.leather, M, 0.75);
  RB(su, 'Comoda', 11.45, 13.0, FZ, 0.5, 0.85, 0.85, M.walnut, 0.01);
  B(su, 'Espejo_Comoda', 11.46, 13.05, FZ + 1.05, 0.01, 0.75, 1.0, M.mirror);
  armchair(su, 'Butaca_Lectura', 13.2, 14.35, 0, M.velvetOlive, M);
  cyl(su, 'Mesa_Auxiliar', 13.9, 14.45, FZ, 0.2, 0.5, M.marble, 40);
  plant(su, 'Planta_Suite', 11.8, 11.4, FZ, M, 1.0, 17);

  /* ---- VESTIER (entrada desde el hall, paso a la suite) ---- */
  const ve = grp(F, 'Vestier');
  B(ve, 'Closet_Oeste', 11.45, 8.1, FZ, 0.6, 1.85, 2.4, M.walnut);
  for (let k = 0; k < 3; k++) B(ve, `Repisa_LED_${k}`, 12.05, 8.2 + k * 0.6, FZ + 1.6, 0.006, 0.5, 0.02, M.led, false);
  B(ve, 'Closet_Sur', 12.05, 8.06, FZ, 0.89, 0.55, 2.4, M.walnutDark);
  RB(ve, 'Puff', 12.3, 9.3, FZ, 0.45, 0.45, 0.42, M.leather, 0.05);
  B(ve, 'Espejo', 12.88, 10.35, FZ + 0.2, 0.01, 0.5, 1.9, M.mirror);

  /* ---- BAÑO SUITE ---- */
  const bs = grp(F, 'Bano_Suite');
  B(bs, 'Piso_Marmol', 13.06, 8.06, FZ, 1.74, 2.88, 0.008, M.marble);
  B(bs, 'Muro_Ducha_Marmol', 13.06, 8.06, FZ, 1.74, 0.02, H, M.marble);
  B(bs, 'Mueble_Lavamanos', 13.2, 10.4, FZ + 0.3, 1.5, 0.54, 0.5, M.walnut);
  B(bs, 'Meson_Lavamanos', 13.2, 10.4, FZ + 0.8, 1.5, 0.54, 0.04, M.marble);
  [13.55, 14.35].forEach((x, i) => {
    lathe(bs, `Lavamanos_${i}`, [[0, 0.11], [0.04, 0.17], [0.12, 0.2]], x, 10.65, FZ + 0.84, M.porcelain);
    cyl(bs, `Grifo_${i}`, x, 10.88, FZ + 0.84, 0.012, 0.3, M.brass, 12);
  });
  B(bs, 'Espejo', 13.25, 10.92, FZ + 1.1, 1.4, 0.01, 0.9, M.mirror);
  B(bs, 'Marco_Espejo', 13.22, 10.93, FZ + 1.07, 1.46, 0.006, 0.96, M.brass);
  B(bs, 'Vidrio_Ducha', 13.06, 9.3, FZ, 1.1, 0.01, 2.0, M.showerGlass, false);
  B(bs, 'Perfil_Ducha', 13.06, 9.29, FZ + 2.0, 1.1, 0.03, 0.02, M.brass);
  cyl(bs, 'Regadera', 13.9, 8.4, FZ + 2.1, 0.15, 0.02, M.brass, 40);
  B(bs, 'Brazo_Regadera', 13.89, 8.08, FZ + 2.12, 0.02, 0.32, 0.02, M.brass);
  toilet(bs, 14.15, 9.5, M);

  /* ---- BAÑO SOCIAL ---- */
  const bo = grp(F, 'Bano_Social');
  B(bo, 'Piso_Marmol', 7.06, 8.06, FZ, 1.58, 2.08, 0.008, M.marble);
  B(bo, 'Vidrio_Ducha', 7.06, 9.0, FZ, 0.9, 0.01, 2.0, M.showerGlass, false);
  cyl(bo, 'Regadera', 7.6, 8.35, FZ + 2.1, 0.12, 0.02, M.brass, 32);
  B(bo, 'Mueble_Lavamanos', 7.06, 9.15, FZ + 0.35, 0.5, 0.8, 0.45, M.walnut);
  B(bo, 'Meson', 7.06, 9.15, FZ + 0.8, 0.52, 0.8, 0.04, M.marble);
  lathe(bo, 'Lavamanos', [[0, 0.09], [0.04, 0.14], [0.12, 0.17]], 7.3, 9.55, FZ + 0.84, M.porcelain);
  B(bo, 'Espejo', 7.065, 9.2, FZ + 1.1, 0.01, 0.7, 0.9, M.mirror);
  toilet(bo, 8.0, 9.3, M);

  /* ---- ROPAS ---- */
  const rp = grp(F, 'Ropas');
  RB(rp, 'Lavadora', 8.85, 8.1, FZ, 0.62, 0.62, 0.85, M.porcelain, 0.03);
  RB(rp, 'Secadora', 9.5, 8.1, FZ, 0.62, 0.62, 0.85, M.porcelain, 0.03);
  B(rp, 'Repisa', 8.8, 8.06, FZ + 1.3, 1.35, 0.35, 0.03, M.walnut);
  B(rp, 'Alacena', 8.8, 8.06, FZ + 1.7, 1.35, 0.35, 0.7, M.walnut);

  /* ---- JACUZZI ---- */
  const jz = grp(F, 'Jacuzzi');
  B(jz, 'Deck_Teca', 7.56, 12.4, FZ, 2.6, 2.4, 0.3, M.teak);
  // Tina hueca: fondo + 4 bordes, con el agua por debajo del borde
  B(jz, 'Jacuzzi_Fondo', 7.8, 12.75, FZ + 0.3, 1.9, 1.9, 0.06, M.porcelain);
  RB(jz, 'Borde_S', 7.8, 12.75, FZ + 0.3, 1.9, 0.14, 0.45, M.porcelain, 0.04);
  RB(jz, 'Borde_N', 7.8, 14.51, FZ + 0.3, 1.9, 0.14, 0.45, M.porcelain, 0.04);
  RB(jz, 'Borde_O', 7.8, 12.89, FZ + 0.3, 0.14, 1.62, 0.45, M.porcelain, 0.04);
  RB(jz, 'Borde_E', 9.56, 12.89, FZ + 0.3, 0.14, 1.62, 0.45, M.porcelain, 0.04);
  B(jz, 'Agua', 7.94, 12.89, FZ + 0.36, 1.62, 1.62, 0.3, M.water, false);
  B(jz, 'Escalon_Teca', 8.2, 12.1, FZ, 1.1, 0.3, 0.15, M.teak);
  // Puerta del jacuzzi (abierta hacia adentro)
  B(jz, 'Puerta_Jacuzzi', 9.11, 11.31, FZ, 0.04, 0.86, 2.15, M.walnutDark);
  cyl(jz, 'Pomo_Jacuzzi', 9.09, 12.05, FZ + 1.0, 0.02, 0.12, M.brass, 12);
  [0, 1, 2].forEach((k) => cyl(jz, `Vela_${k}`, 9.85, 13.0 + k * 0.25, FZ + 0.3, 0.04, 0.08 + 0.04 * k, M.porcelain, 20));
  B(jz, 'Tumbona_Patas', 10.3, 12.2, FZ, 0.55, 1.6, 0.15, M.walnutDark);
  B(jz, 'Tumbona_Base', 10.25, 12.1, FZ + 0.15, 0.65, 1.8, 0.12, M.teak);
  RB(jz, 'Tumbona_Colchon', 10.27, 12.12, FZ + 0.27, 0.61, 1.76, 0.08, M.linenWhite, 0.035);
  B(jz, 'Toallero', 11.05, 12.0, FZ + 0.2, 0.12, 0.6, 1.2, M.teak);
  RB(jz, 'Toallas', 10.98, 12.1, FZ + 0.9, 0.08, 0.4, 0.3, M.linenWhite, 0.02);
  plant(jz, 'Planta_Jacuzzi_1', 10.5, 14.4, FZ, M, 1.2, 19);
  plant(jz, 'Planta_Jacuzzi_2', 7.75, 12.15, FZ, M, 0.8, 23);
  pendantGlobe(jz, 'Lampara_Rattan', 8.75, 13.7, FZ + 1.45, 0.2, M.rattan, M, lamps, 6);

  /* ---- ESTAR AUXILIAR (mirador acristalado) ---- */
  const ea = grp(F, 'Estar_Aux');
  B(ea, 'Alfombra', 1.0, 12.0, FZ, 4.0, 2.4, 0.012, M.rugJute);
  const sm = grp(ea, 'Sofa_Mirador');
  RB(sm, 'Base', 1.2, 11.6, FZ + 0.08, 3.0, 0.95, 0.3, M.velvetOlive, 0.04);
  RB(sm, 'Respaldo', 1.2, 11.4, FZ + 0.08, 3.0, 0.25, 0.8, M.velvetOlive, 0.06);
  RB(sm, 'Brazo_O', 1.0, 11.4, FZ + 0.08, 0.2, 1.15, 0.6, M.velvetOlive, 0.06);
  RB(sm, 'Brazo_E', 4.2, 11.4, FZ + 0.08, 0.2, 1.15, 0.6, M.velvetOlive, 0.06);
  for (let i = 0; i < 3; i++) RB(sm, `Cojin_${i}`, 1.22 + i * 0.99, 11.63, FZ + 0.38, 0.96, 0.9, 0.14, M.linenSage, 0.06);
  [[1.4, M.jacquardTerra], [2.5, M.jacquardCream], [3.7, M.jacquardTerra]].forEach(([x, m], i) =>
    RB(sm, `Cojin_Deco_${i}`, x, 11.68, FZ + 0.56, 0.42, 0.14, 0.4, m, 0.06));
  cyl(ea, 'Mesa_Centro_Teca', 2.7, 13.2, FZ, 0.5, 0.36, M.teak, 64);
  lathe(ea, 'Bandeja', [[0, 0.18], [0.03, 0.2]], 2.6, 13.1, FZ + 0.36, M.brass);
  [[0.9, 14.0, 60], [4.5, 14.1, -60]].forEach(([x, y, r], i) => armchair(ea, `Butaca_Mirador_${i + 1}`, x, y, r, M.velvetTerra, M));
  const bar = grp(ea, 'Bar');
  RB(bar, 'Mueble', 6.8, 11.8, FZ, 0.62, 2.4, 0.95, M.walnutDark, 0.01);
  B(bar, 'Tapa', 6.78, 11.78, FZ + 0.95, 0.66, 2.44, 0.04, M.marble);
  B(bar, 'Repisa_1', 7.1, 11.9, FZ + 1.45, 0.32, 2.2, 0.03, M.walnut);
  B(bar, 'Repisa_2', 7.1, 11.9, FZ + 1.85, 0.32, 2.2, 0.03, M.walnut);
  for (let k = 0; k < 6; k++) cyl(bar, `Botella_${k}`, 7.25, 12.1 + k * 0.32, FZ + 1.48, 0.04, 0.3, M.amber, 16, 0.025);
  pendantGlobe(ea, 'Lampara_Rattan_1', 2.0, 13.2, FZ + 1.4, 0.22, M.rattan, M, lamps, 6);
  pendantGlobe(ea, 'Lampara_Rattan_2', 3.4, 13.2, FZ + 1.4, 0.22, M.rattan, M, lamps, 6);
  plant(ea, 'Planta_Estar_1', 0.55, 14.4, FZ, M, 1.35, 29);
  plant(ea, 'Planta_Estar_2', 5.8, 14.4, FZ, M, 1.1, 31);
  RB(ea, 'Mesa_Juegos', 5.0, 12.2, FZ + 0.74, 1.1, 1.1, 0.04, M.walnut, 0.01);
  cyl(ea, 'Mesa_Juegos_Pata', 5.55, 12.75, FZ, 0.06, 0.74, M.walnutDark, 24);
}

function armchair(parent, name, x, y, rot, mat, M, s = 1) {
  // Local: frente hacia -y, respaldo en +y
  const g = grp(parent, name, x, y, FZ, rot);
  g.scale.setScalar(s);
  RB(g, 'Asiento', -0.37, -0.36, 0.15, 0.74, 0.72, 0.28, mat, 0.06);
  RB(g, 'Respaldo', -0.37, 0.22, 0.4, 0.74, 0.16, 0.45, mat, 0.07);
  RB(g, 'Brazo_I', -0.37, -0.34, 0.4, 0.11, 0.62, 0.22, mat, 0.05);
  RB(g, 'Brazo_D', 0.26, -0.34, 0.4, 0.11, 0.62, 0.22, mat, 0.05);
  [[-0.33, -0.32], [0.29, -0.32], [-0.33, 0.3], [0.29, 0.3]].forEach(([a, b], i) => B(g, `Pata_${i}`, a, b, 0, 0.035, 0.035, 0.15, M.brass));
  return g;
}

function diningChair(parent, name, x, y, rot, M) {
  const g = grp(parent, name, x, y, FZ, rot);
  [[-0.21, -0.21], [0.17, -0.21], [-0.21, 0.17], [0.17, 0.17]].forEach(([a, b], i) => B(g, `Pata_${i}`, a, b, 0, 0.04, 0.04, 0.44, M.walnut));
  RB(g, 'Asiento', -0.23, -0.23, 0.44, 0.46, 0.46, 0.08, M.linenCream, 0.03);
  RB(g, 'Respaldo', -0.22, 0.16, 0.5, 0.44, 0.07, 0.42, M.linenCream, 0.03);
  return g;
}

function toilet(parent, x, y, M) {
  const g = grp(parent, 'Sanitario');
  RB(g, 'Tanque', x + 0.45, y - 0.05, FZ + 0.4, 0.18, 0.4, 0.4, M.porcelain, 0.03);
  RB(g, 'Taza', x, y, FZ, 0.46, 0.3, 0.42, M.porcelain, 0.08);
}
