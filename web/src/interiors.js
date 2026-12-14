import * as THREE from 'three';
import { B, RB, cyl, sphere, lathe, grp, P } from './geo.js';
import {
  painting, curtains, plantX, vase, books, candles, tray, roundMirror, throwBlanket,
  tableLamp, tripodLamp, pendant, linearChandelier, sconce, lantern, hammock,
} from './decor.js';

// Interiorismo de la Casa La Peña. Cada espacio tiene su propio mobiliario y sus lámparas.
const FZ = 0.3, H = 2.7, CEIL = FZ + H;

/* ================= Piezas de mobiliario ================= */

// Sector curvo extruido (sofá curvo, silla barril, respaldo de sillas)
function sector(parent, name, cx, cy, z, rIn, rOut, a0, a1, h, mat, bevel = 0.03) {
  const s = new THREE.Shape();
  const A0 = THREE.MathUtils.degToRad(a0), A1 = THREE.MathUtils.degToRad(a1);
  s.absarc(0, 0, rOut, A0, A1, false);
  s.lineTo(Math.cos(A1) * rIn, Math.sin(A1) * rIn);
  s.absarc(0, 0, rIn, A1, A0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, h - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 48 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  const m = new THREE.Mesh(g, mat);
  m.name = name;
  m.position.copy(P(cx, cy, z));
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Cama con cabecero según estilo: 'capitone' (canales), 'esterilla', 'listones', 'alas', 'panel'
function bed(parent, name, x, y, rot, w, L, M, o = {}) {
  const { throwMat = M.velvetTerra, head = 'panel', headMat = M.linenCream, headH = 1.2 } = o;
  const g = grp(parent, name, x, y, FZ, rot);
  B(g, 'Base', 0, 0, 0.1, w, L - 0.08, 0.24, M.walnut);
  B(g, 'Zocalo', 0.05, 0.05, 0, w - 0.1, L - 0.18, 0.1, M.black);
  RB(g, 'Colchon', 0.02, 0.02, 0.34, w - 0.04, L - 0.12, 0.24, M.linenWhite, 0.06);
  RB(g, 'Edredon', -0.03, -0.03, 0.52, w + 0.06, L * 0.7, 0.09, M.linenSand, 0.045);
  RB(g, 'Edredon_Vuelta', -0.02, L * 0.66, 0.6, w + 0.04, 0.22, 0.05, M.linenWhite, 0.02);
  RB(g, 'Pie_Cama', -0.06, 0.2, 0.56, w + 0.12, 0.5, 0.06, throwMat, 0.03);
  const n = w > 1.2 ? 2 : 1, pw = (w - 0.12) / n;
  for (let k = 0; k < n; k++) {
    RB(g, `Almohada_${k}`, 0.06 + k * pw, L - 0.6, 0.56, pw - 0.04, 0.42, 0.18, M.linenWhite, 0.08);
    RB(g, `Almohada_Frente_${k}`, 0.1 + k * pw, L - 0.72, 0.58, pw - 0.12, 0.16, 0.36, M.linenSand, 0.07);
  }
  RB(g, 'Cojin_Deco', w / 2 - 0.22, L - 0.85, 0.6, 0.44, 0.13, 0.3, M.jacquardCream, 0.05);
  const hw = w + 0.3, y0 = L - 0.09;
  if (head === 'capitone') {
    const c = Math.round(hw / 0.13);
    for (let i = 0; i < c; i++) cyl(g, `Canal_${i}`, -0.15 + (i + 0.5) * (hw / c), y0 + 0.045, 0, hw / c / 2, headH, headMat, 20);
  } else if (head === 'esterilla') {
    B(g, 'Marco_Sup', -0.15, y0, headH - 0.05, hw, 0.06, 0.05, M.oak);
    B(g, 'Marco_Izq', -0.15, y0, 0, 0.05, 0.06, headH, M.oak);
    B(g, 'Marco_Der', hw - 0.2, y0, 0, 0.05, 0.06, headH, M.oak);
    B(g, 'Esterilla', -0.1, y0 + 0.025, 0.55, hw - 0.1, 0.01, headH - 0.6, M.cane, false);
    B(g, 'Travesano', -0.15, y0, 0.5, hw, 0.06, 0.05, M.oak);
  } else if (head === 'listones') {
    const c = Math.round(hw / 0.09);
    for (let i = 0; i < c; i++) B(g, `Liston_${i}`, -0.15 + i * (hw / c), y0, 0, hw / c - 0.025, 0.05, headH, M.oak);
  } else if (head === 'alas') {
    RB(g, 'Cabecero', -0.1, y0, 0, hw - 0.1, 0.12, headH, headMat, 0.06);
    RB(g, 'Ala_Izq', -0.28, y0 - 0.22, 0, 0.14, 0.32, headH - 0.08, headMat, 0.06);
    RB(g, 'Ala_Der', hw - 0.32, y0 - 0.22, 0, 0.14, 0.32, headH - 0.08, headMat, 0.06);
    for (let i = 0; i < 5; i++) RB(g, `Capitone_${i}`, -0.05 + i * ((hw - 0.25) / 5), y0 - 0.03, headH * 0.35, (hw - 0.25) / 5 - 0.02, 0.04, headH * 0.6, headMat, 0.02);
  } else {
    RB(g, 'Cabecero', -0.15, y0, 0, hw, 0.09, headH, headMat, 0.04);
  }
  return g;
}

// Mesa de noche: 'nogal' (cajones) o 'tambor' (redonda de travertino)
function nightstand(parent, name, x, y, rot, M, lamps, lampStyle = 'ceramica', nw = 0.48, style = 'nogal') {
  const g = grp(parent, name, x, y, FZ, rot);
  if (style === 'tambor') {
    cyl(g, 'Tambor', nw / 2, 0.2, 0, 0.2, 0.55, M.travertine, 48);
  } else {
    RB(g, 'Cuerpo', 0, 0, 0.14, nw, 0.4, 0.42, M.walnut, 0.01);
    B(g, 'Cajon_Linea', 0.03, -0.003, 0.34, nw - 0.06, 0.005, 0.006, M.black);
    [[0.03, 0.03], [nw - 0.06, 0.03], [0.03, 0.34], [nw - 0.06, 0.34]].forEach(([a, b], i) => B(g, `Pata_${i}`, a, b, 0, 0.03, 0.03, 0.14, M.brass));
    B(g, 'Tirador', nw / 2 - 0.08, -0.012, 0.44, 0.16, 0.012, 0.012, M.brass);
  }
  const top = style === 'tambor' ? 0.55 : 0.56;
  if (lampStyle) tableLamp(g, 'Lampara', nw / 2 + 0.04, 0.22, top, lampStyle, M, lamps);
  books(g, 'Libros', nw / 2 - 0.12, 0.12, top, M, 2, 10);
  return g;
}

// Butaca lounge (sala): laterales de nogal, cojines de cuero, respaldo reclinado. Frente hacia -y local.
function loungeChair(parent, name, x, y, rot, M, cushion = M.leather, wood = M.walnut) {
  const g = grp(parent, name, x, y, FZ, rot);
  [-0.38, 0.32].forEach((sx, i) => {
    B(g, `Lateral_${i}`, sx, -0.38, 0.12, 0.06, 0.78, 0.06, wood);
    B(g, `Brazo_${i}`, sx, -0.36, 0.55, 0.06, 0.62, 0.04, wood);
    B(g, `Pata_D_${i}`, sx, -0.36, 0, 0.06, 0.06, 0.59, wood);
    B(g, `Pata_T_${i}`, sx, 0.32, 0, 0.06, 0.06, 0.72, wood);
  });
  RB(g, 'Asiento', -0.32, -0.36, 0.2, 0.64, 0.68, 0.16, cushion, 0.05);
  const back = RB(g, 'Respaldo', -0.32, 0.2, 0.3, 0.64, 0.14, 0.58, cushion, 0.05);
  back.rotation.x = -0.28;
  return g;
}

// Silla barril (estar): respaldo curvo envolvente y asiento redondo. Frente hacia -y local.
function barrelChair(parent, name, x, y, rot, M, mat = M.velvetTerra) {
  const g = grp(parent, name, x, y, FZ, rot);
  sector(g, 'Respaldo', 0, 0, 0.04, 0.32, 0.42, -30, 210, 0.72, mat, 0.035);
  cyl(g, 'Base', 0, 0, 0.04, 0.36, 0.34, mat, 48);
  cyl(g, 'Cojin', 0, 0, 0.38, 0.33, 0.1, mat, 48);
  cyl(g, 'Zocalo', 0, 0, 0, 0.3, 0.04, M.brass, 48);
  return g;
}

// Butaca orejera (suite)
function wingChair(parent, name, x, y, rot, M, mat = M.velvetOlive) {
  const g = grp(parent, name, x, y, FZ, rot);
  [[-0.35, -0.33], [0.3, -0.33], [-0.35, 0.28], [0.3, 0.28]].forEach(([a, b], i) => cyl(g, `Pata_${i}`, a + 0.025, b + 0.025, 0, 0.022, 0.18, M.walnut, 12, 0.016));
  RB(g, 'Asiento', -0.36, -0.36, 0.18, 0.72, 0.7, 0.26, mat, 0.05);
  RB(g, 'Cojin', -0.28, -0.36, 0.44, 0.56, 0.56, 0.1, mat, 0.05);
  RB(g, 'Respaldo', -0.36, 0.2, 0.44, 0.72, 0.16, 0.72, mat, 0.06);
  RB(g, 'Oreja_I', -0.38, -0.05, 0.44, 0.12, 0.38, 0.66, mat, 0.05);
  RB(g, 'Oreja_D', 0.26, -0.05, 0.44, 0.12, 0.38, 0.66, mat, 0.05);
  RB(g, 'Brazo_I', -0.38, -0.34, 0.44, 0.12, 0.42, 0.2, mat, 0.05);
  RB(g, 'Brazo_D', 0.26, -0.34, 0.44, 0.12, 0.42, 0.2, mat, 0.05);
  return g;
}

// Silla de comedor con respaldo curvo de nogal y asiento tapizado. Frente hacia -y local.
function curvedChair(parent, name, x, y, rot, M, seat = M.linenCream, backMat = M.walnut) {
  const g = grp(parent, name, x, y, FZ, rot);
  [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.17], [0.19, 0.17]].forEach(([a, b], i) => cyl(g, `Pata_${i}`, a, b, 0, 0.02, 0.45, M.walnut, 12, 0.016));
  RB(g, 'Asiento', -0.23, -0.23, 0.44, 0.46, 0.45, 0.07, seat, 0.03);
  cyl(g, 'Poste_I', -0.17, 0.2, 0.5, 0.015, 0.25, M.walnut, 8);
  cyl(g, 'Poste_D', 0.17, 0.2, 0.5, 0.015, 0.25, M.walnut, 8);
  sector(g, 'Respaldo_Curvo', 0, -0.2, FZ * 0 + 0.72, 0.38, 0.42, 58, 122, 0.12, backMat, 0.012);
  return g;
}

function sofaL(parent, M) {
  // Sofá en L de bouclé, de espaldas al comedor, con zócalo de nogal y cojines sueltos
  const so = grp(parent, 'Sofa_L_Boucle');
  B(so, 'Zocalo_1', 7.42, 3.75, FZ, 0.82, 2.9, 0.08, M.walnutDark);
  B(so, 'Zocalo_2', 7.42, 2.88, FZ, 1.55, 0.8, 0.08, M.walnutDark);
  RB(so, 'Base', 7.35, 3.7, FZ + 0.08, 0.95, 3.0, 0.28, M.linenCream, 0.05);
  RB(so, 'Respaldo', 7.35, 3.7, FZ + 0.36, 0.22, 3.0, 0.42, M.linenCream, 0.07);
  RB(so, 'Brazo', 7.35, 6.72, FZ + 0.08, 0.95, 0.2, 0.5, M.linenCream, 0.08);
  RB(so, 'Chaise', 7.35, 2.8, FZ + 0.08, 1.7, 0.9, 0.28, M.linenCream, 0.05);
  RB(so, 'Respaldo_Chaise', 7.35, 2.8, FZ + 0.36, 0.22, 0.9, 0.42, M.linenCream, 0.07);
  RB(so, 'Cojin_Chaise', 7.6, 2.83, FZ + 0.36, 1.42, 0.84, 0.15, M.linenCream, 0.07);
  for (let i = 0; i < 3; i++) {
    RB(so, `Cojin_Asiento_${i}`, 7.58, 3.72 + i * 0.99, FZ + 0.36, 0.7, 0.96, 0.16, M.linenCream, 0.07);
    const b = RB(so, `Cojin_Respaldo_${i}`, 7.6, 3.78 + i * 0.99, FZ + 0.5, 0.22, 0.88, 0.46, M.linenCream, 0.1);
    b.rotation.z = -0.12;
  }
  const bol = cyl(so, 'Cojin_Rulo', 7.85, 6.6, FZ + 0.62, 0.1, 0.62, M.velvetOlive, 32);
  bol.rotation.z = Math.PI / 2;
  [[7.78, 3.95, M.jacquardTerra, 0], [7.78, 4.55, M.velvetOlive, 1], [7.78, 5.75, M.jacquardTerra, 2]].forEach(([x, y, m, i]) =>
    RB(so, `Cojin_Deco_${i}`, x, y, FZ + 0.56, 0.15, 0.44, 0.42, m, 0.07).rotation.z = -0.2);
  throwBlanket(so, 'Manta', 7.38, 6.4, FZ + 0.59, 0.9, 0.35, M.linenOlive);
}

/* ================= Interiores ================= */
export function interiors(F, M, lamps) {
  /* ---------- SALA ---------- */
  const S = grp(F, 'Sala');
  B(S, 'Fondo_Listones', 11.2, 4.1, FZ, 0.05, 2.75, H, M.walnutDark);
  for (let k = 0; k < 34; k++) B(S, `Liston_${k}`, 11.165, 4.12 + k * 0.08, FZ, 0.035, 0.04, H, M.walnut);
  B(S, 'Pantalla_TV', 11.13, 4.8, FZ + 1.05, 0.035, 1.45, 0.82, M.screen);
  RB(S, 'Consola_TV', 10.72, 4.45, FZ + 0.3, 0.42, 2.1, 0.32, M.walnutDark, 0.01);
  B(S, 'LED_Consola', 10.72, 4.45, FZ + 0.29, 0.42, 2.1, 0.008, M.led, false);
  books(S, 'Libros_TV', 10.95, 4.75, FZ + 0.62, M, 3, 90);
  vase(S, 'Jarron_TV', 10.92, 6.2, FZ + 0.62, 'globo', M);
  candles(S, 'Velas_TV', 10.92, 5.7, FZ + 0.62, M, lamps);
  B(S, 'Alfombra', 7.15, 3.35, FZ, 3.4, 3.7, 0.012, M.rugSand);
  sofaL(S, M);
  // Consola detrás del sofá
  RB(S, 'Consola_Respaldo', 6.95, 3.9, FZ, 0.36, 2.4, 0.75, M.oak, 0.01);
  tableLamp(S, 'Lampara_Consola', 7.13, 4.35, FZ + 0.75, 'ceramica', M, lamps, 5);
  vase(S, 'Jarron_Consola', 7.13, 5.2, FZ + 0.75, 'botella', M);
  books(S, 'Libros_Consola', 7.13, 5.9, FZ + 0.75, M, 4, 90);
  // Mesas de centro anidadas: mármol + travertino
  cyl(S, 'Mesa_Centro_Pedestal', 9.35, 5.2, FZ, 0.3, 0.34, M.walnutDark, 48, 0.22);
  cyl(S, 'Mesa_Centro_Marmol', 9.35, 5.2, FZ + 0.34, 0.6, 0.05, M.marble, 64);
  cyl(S, 'Mesa_Auxiliar_Travertino', 10.0, 5.85, FZ, 0.26, 0.3, M.travertine, 48);
  tray(S, 'Bandeja', 9.2, 5.1, FZ + 0.39, M);
  vase(S, 'Cuenco_Mesa', 9.5, 5.35, FZ + 0.39, 'cuenco', M, 0.8);
  books(S, 'Libros_Mesa', 9.15, 5.45, FZ + 0.39, M, 3, -15);
  // Butacas lounge de nogal y cuero
  loungeChair(S, 'Butaca_Lounge_1', 9.6, 3.05, 187, M);
  loungeChair(S, 'Butaca_Lounge_2', 10.55, 3.45, 214, M);
  cyl(S, 'Puff_Yute', 10.2, 6.5, FZ, 0.28, 0.38, M.rugJute, 40);
  // Mesa auxiliar junto al brazo del sofá
  cyl(S, 'Mesa_Lateral', 7.85, 7.2, FZ, 0.22, 0.52, M.walnut, 40, 0.2);
  candles(S, 'Velas_Lateral', 7.85, 7.2, FZ + 0.52, M);
  // Lámpara de arco
  cyl(S, 'Lampara_Arco_Base', 6.85, 7.45, FZ, 0.17, 0.05, M.marble, 40);
  cyl(S, 'Lampara_Arco_Poste', 6.85, 7.45, FZ + 0.05, 0.014, 1.95, M.brass, 12);
  B(S, 'Lampara_Arco_Brazo', 6.85, 7.435, FZ + 1.97, 1.6, 0.03, 0.03, M.brass);
  lathe(S, 'Lampara_Arco_Pantalla', [[0, 0.24], [0.2, 0.07]], 8.45, 7.45, FZ + 1.72, M.brass);
  lamps.push({ obj: S, local: P(8.45, 7.45, FZ + 1.7), intensity: 6, distance: 5 });
  painting(S, 'Cuadro_Sala', 8.65, 7.94, FZ + 1.75, 1.6, 1.0, 'S', 'abstracto', 4, M, 'walnut', lamps);
  curtains(S, 'Cortinas_Sala', 7.0, 2.63, 'x', 3.8, 'N', M, 0.38);
  plantX(S, 'Ficus_Sala', 10.75, 3.0, FZ, 'ficus', M, 1.1, 3, 'basket');
  plantX(S, 'Monstera_Sala', 10.8, 7.45, FZ, 'monstera', M, 1.0, 7, 'black');
  [[8.0, 4.0], [9.6, 4.0], [8.0, 6.4], [9.6, 6.4]].forEach(([x, y], i) => cyl(S, `Spot_${i}`, x, y, CEIL - 0.012, 0.045, 0.012, M.bulb, 16, 0.045, false));

  /* ---------- COMEDOR ---------- */
  const D = grp(F, 'Comedor');
  B(D, 'Alfombra', 2.75, 5.65, FZ, 2.4, 2.35, 0.012, M.rugWoven);
  RB(D, 'Mesa_Roble', 2.85, 6.35, FZ + 0.71, 2.2, 1.0, 0.05, M.oak, 0.02);
  B(D, 'Mesa_Pata_O', 3.15, 6.55, FZ, 0.06, 0.6, 0.71, M.walnutDark);
  B(D, 'Mesa_Pata_E', 4.7, 6.55, FZ, 0.06, 0.6, 0.71, M.walnutDark);
  B(D, 'Mesa_Travesano', 3.15, 6.82, FZ + 0.12, 1.61, 0.06, 0.06, M.walnutDark);
  B(D, 'Camino_Mesa', 3.3, 6.72, FZ + 0.76, 1.3, 0.28, 0.004, M.linenSand);
  lathe(D, 'Cuenco_Madera', [[0, 0.1], [0.05, 0.2], [0.08, 0.24]], 3.95, 6.86, FZ + 0.764, M.teak);
  candles(D, 'Velas_Mesa', 4.5, 6.86, FZ + 0.764, M);
  vase(D, 'Jarron_Mesa', 3.45, 6.86, FZ + 0.764, 'alto', M, 0.6);
  [3.25, 3.95, 4.65].forEach((x, i) => {
    curvedChair(D, `Silla_S_${i + 1}`, x, 6.05, 180, M);
    curvedChair(D, `Silla_N_${i + 1}`, x, 7.65, 0, M);
  });
  linearChandelier(D, 'Arana_Lineal', 3.95, 6.86, 1.7, M, lamps, CEIL);
  const A = grp(D, 'Aparador');
  RB(A, 'Cuerpo', 2.0, 5.75, FZ + 0.12, 0.45, 1.6, 0.66, M.walnut, 0.01);
  for (let k = 0; k < 4; k++) B(A, `Puerta_${k}`, 2.45, 5.77 + k * 0.4, FZ + 0.15, 0.008, 0.38, 0.6, M.walnutDark);
  for (let k = 0; k < 4; k++) B(A, `Tirador_${k}`, 2.455, 5.94 + k * 0.4, FZ + 0.6, 0.01, 0.04, 0.012, M.brass);
  B(A, 'Zocalo', 2.05, 5.8, FZ, 0.35, 1.5, 0.12, M.black);
  tableLamp(A, 'Lampara_Aparador', 2.22, 6.0, FZ + 0.78, 'laton', M, lamps, 4);
  vase(A, 'Jarron_Aparador_1', 2.22, 6.75, FZ + 0.78, 'globo', M);
  vase(A, 'Jarron_Aparador_2', 2.22, 7.05, FZ + 0.78, 'botella', M, 0.8);
  painting(D, 'Cuadro_Comedor', 3.95, 8.19, FZ + 1.85, 1.8, 0.9, 'S', 'arcos', 2, M, 'brass', lamps);
  plantX(D, 'Olivo_Comedor', 5.55, 7.85, FZ, 'olivo', M, 0.95, 11, 'terracotta');

  /* ---------- COCINA ---------- */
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
  B(K, 'Repisa_Abierta_1', 3.6, 2.63, FZ + 1.55, 0.8, 0.28, 0.035, M.oak);
  B(K, 'Repisa_Abierta_2', 3.6, 2.63, FZ + 1.95, 0.8, 0.28, 0.035, M.oak);
  [3.7, 3.85, 4.0].forEach((x, i) => vase(K, `Frasco_${i}`, x, 2.75, FZ + 1.585, i === 1 ? 'globo' : 'cuenco', M, 0.5));
  books(K, 'Recetarios', 4.15, 2.78, FZ + 1.985, M, 3, 90);
  RB(K, 'Tabla_Picar', 2.6, 2.66, FZ + 0.9, 0.42, 0.025, 0.3, M.teak, 0.01);
  [2.3, 2.45, 2.6].forEach((y, i) => plantX(K, `Hierbas_${i}`, 2.12, 3.4 + i * 0.16, FZ + 0.9, 'sansevieria', M, 0.28, 40 + i, 'terracotta'));
  const I = grp(K, 'Isla_Marmol');
  B(I, 'Cuerpo', 3.15, 4.25, FZ, 1.5, 0.62, 0.86, M.walnutDark);
  B(I, 'Tapa', 3.05, 4.2, FZ + 0.86, 1.7, 0.85, 0.05, M.marble);
  B(I, 'Cascada_O', 3.05, 4.2, FZ, 0.05, 0.85, 0.86, M.marble);
  B(I, 'Cascada_E', 4.7, 4.2, FZ, 0.05, 0.85, 0.86, M.marble);
  cyl(I, 'Frutero', 3.5, 4.55, FZ + 0.91, 0.17, 0.05, M.teak, 40, 0.2);
  [[3.45, 4.5, 0.05], [3.55, 4.6, 0.045], [3.42, 4.62, 0.045]].forEach(([x, y, r], i) => sphere(I, `Fruta_${i}`, x, y, FZ + 0.95, r, i ? M.ceramicSage : M.ceramicTerra));
  vase(I, 'Jarron_Isla', 4.3, 4.6, FZ + 0.91, 'alto', M, 0.7);
  [3.45, 3.9, 4.35].forEach((x, i) => {
    const st = grp(K, `Butaco_${i + 1}`, x, 5.3, FZ);
    cyl(st, 'Base', 0, 0, 0, 0.2, 0.02, M.brass, 32);
    cyl(st, 'Poste', 0, 0, 0.02, 0.022, 0.58, M.brass, 12);
    cyl(st, 'Aro', 0, 0, 0.25, 0.16, 0.015, M.brass, 32);
    RB(st, 'Asiento', -0.19, -0.19, 0.6, 0.38, 0.38, 0.09, M.leather, 0.04);
    RB(st, 'Respaldo', -0.17, 0.13, 0.69, 0.34, 0.06, 0.16, M.leather, 0.03);
  });
  pendant(K, 'Cupula_1', 3.55, 4.62, 'cupula', M, lamps, CEIL, 1.0);
  pendant(K, 'Cupula_2', 4.25, 4.62, 'cupula', M, lamps, CEIL, 1.0);

  /* ---------- ESTAR AUXILIAR (mirador) ---------- */
  const ea = grp(F, 'Estar_Aux');
  B(ea, 'Alfombra_Yute', 0.8, 11.85, FZ, 4.2, 2.6, 0.012, M.rugJute);
  const cs = grp(ea, 'Sofa_Curvo');
  sector(cs, 'Base', 2.7, 13.6, FZ + 0.06, 1.15, 2.08, -145, -35, 0.34, M.velvetOlive, 0.04);
  sector(cs, 'Respaldo', 2.7, 13.6, FZ + 0.06, 1.88, 2.1, -147, -33, 0.82, M.velvetOlive, 0.05);
  [[-145, -110], [-107, -73], [-70, -35]].forEach(([a, b], i) => sector(cs, `Cojin_${i}`, 2.7, 13.6, FZ + 0.4, 1.17, 1.86, a + 1, b - 1, 0.14, M.velvetOlive, 0.05));
  sector(cs, 'Zocalo', 2.7, 13.6, FZ, 1.25, 2.0, -142, -38, 0.06, M.brass, 0);
  [[1.6, 12.12, M.jacquardTerra, -35], [2.7, 11.74, M.jacquardCream, 0], [3.8, 12.12, M.jacquardTerra, 35]].forEach(([x, y, m, r], i) => {
    const c = RB(cs, `Cojin_Deco_${i}`, x - 0.22, y, FZ + 0.58, 0.44, 0.14, 0.42, m, 0.07);
    c.rotation.y = THREE.MathUtils.degToRad(r);
  });
  // Mesa de centro orgánica en teca (borde vivo)
  const sh = new THREE.Shape();
  sh.moveTo(-0.7, 0); sh.bezierCurveTo(-0.7, 0.42, -0.1, 0.36, 0.2, 0.4); sh.bezierCurveTo(0.6, 0.44, 0.75, 0.15, 0.68, -0.05);
  sh.bezierCurveTo(0.62, -0.38, 0.1, -0.3, -0.2, -0.36); sh.bezierCurveTo(-0.55, -0.4, -0.7, -0.25, -0.7, 0);
  const tg = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2 });
  tg.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(tg, M.teak);
  top.position.copy(P(2.7, 13.35, FZ + 0.33)); top.castShadow = top.receiveShadow = true;
  ea.add(top);
  cyl(ea, 'Mesa_Pata_1', 2.3, 13.35, FZ, 0.09, 0.33, M.walnutDark, 24);
  cyl(ea, 'Mesa_Pata_2', 3.05, 13.3, FZ, 0.09, 0.33, M.walnutDark, 24);
  books(ea, 'Libros_Mesa', 2.5, 13.4, FZ + 0.39, M, 3, 20);
  vase(ea, 'Jarron_Mesa', 3.0, 13.3, FZ + 0.39, 'globo', M, 0.8);
  barrelChair(ea, 'Silla_Barril_1', 1.15, 14.15, 59, M);
  barrelChair(ea, 'Silla_Barril_2', 4.3, 14.2, -59, M);
  cyl(ea, 'Puff_Cuero', 0.85, 12.55, FZ, 0.26, 0.4, M.leather, 40);
  tripodLamp(ea, 'Lampara_Tripode', 0.6, 11.85, M, lamps);
  pendant(ea, 'Tambor_Rattan', 2.7, 13.25, 'tambor', M, lamps, CEIL, 0.7);
  painting(ea, 'Cuadro_Estar', 2.7, 11.31, FZ + 1.85, 2.0, 0.85, 'N', 'andes', 5, M, 'walnut');
  const bar = grp(ea, 'Bar');
  RB(bar, 'Mueble', 6.8, 11.8, FZ, 0.62, 2.4, 0.95, M.walnutDark, 0.01);
  for (let k = 0; k < 4; k++) B(bar, `Esterilla_${k}`, 6.79, 11.86 + k * 0.58, FZ + 0.12, 0.01, 0.54, 0.7, M.cane, false);
  B(bar, 'Tapa', 6.78, 11.78, FZ + 0.95, 0.66, 2.44, 0.04, M.marble);
  B(bar, 'Repisa_1', 7.1, 11.9, FZ + 1.45, 0.32, 2.2, 0.03, M.oak);
  B(bar, 'Repisa_2', 7.1, 11.9, FZ + 1.85, 0.32, 2.2, 0.03, M.oak);
  for (let k = 0; k < 6; k++) cyl(bar, `Botella_${k}`, 7.25, 12.1 + k * 0.32, FZ + 1.48, 0.04, 0.3, M.amber, 16, 0.025);
  for (let k = 0; k < 5; k++) lathe(bar, `Copa_${k}`, [[0, 0.03], [0.01, 0.004], [0.1, 0.004], [0.12, 0.03], [0.2, 0.04]], 7.25, 12.2 + k * 0.4, FZ + 1.88, M.glass, 20, false);
  tableLamp(bar, 'Lampara_Bar', 7.1, 12.15, FZ + 0.99, 'hongo', M, lamps, 3);
  lathe(bar, 'Hielera', [[0, 0.08], [0.18, 0.1]], 7.1, 13.6, FZ + 0.99, M.brass);
  // Mesa redonda de juego con dos sillas
  cyl(ea, 'Mesa_Juego', 5.4, 12.75, FZ + 0.72, 0.45, 0.04, M.walnut, 48);
  cyl(ea, 'Mesa_Juego_Pie', 5.4, 12.75, FZ, 0.06, 0.72, M.walnutDark, 24, 0.05);
  curvedChair(ea, 'Silla_Juego_1', 5.4, 12.1, 180, M, M.leather, M.oak);
  curvedChair(ea, 'Silla_Juego_2', 5.4, 13.4, 0, M, M.leather, M.oak);
  plantX(ea, 'Palma_Estar', 0.6, 14.35, FZ, 'palma', M, 1.2, 29, 'basket');
  plantX(ea, 'Sansevieria_Estar', 6.0, 14.45, FZ, 'sansevieria', M, 1.0, 31, 'black');

  /* ---------- JACUZZI ---------- */
  const jz = grp(F, 'Jacuzzi');
  B(jz, 'Deck_Teca', 7.56, 12.4, FZ, 2.6, 2.4, 0.3, M.teak);
  B(jz, 'LED_Deck', 7.56, 12.39, FZ + 0.24, 2.6, 0.01, 0.015, M.led, false);
  B(jz, 'Jacuzzi_Fondo', 7.8, 12.75, FZ + 0.3, 1.9, 1.9, 0.06, M.porcelain);
  RB(jz, 'Borde_S', 7.8, 12.75, FZ + 0.3, 1.9, 0.14, 0.45, M.porcelain, 0.04);
  RB(jz, 'Borde_N', 7.8, 14.51, FZ + 0.3, 1.9, 0.14, 0.45, M.porcelain, 0.04);
  RB(jz, 'Borde_O', 7.8, 12.89, FZ + 0.3, 0.14, 1.62, 0.45, M.porcelain, 0.04);
  RB(jz, 'Borde_E', 9.56, 12.89, FZ + 0.3, 0.14, 1.62, 0.45, M.porcelain, 0.04);
  B(jz, 'Agua', 7.94, 12.89, FZ + 0.36, 1.62, 1.62, 0.3, M.water, false);
  B(jz, 'Escalon_Teca', 8.2, 12.1, FZ, 1.1, 0.3, 0.15, M.teak);
  B(jz, 'Puerta_Jacuzzi', 9.11, 11.31, FZ, 0.04, 0.86, 2.15, M.walnutDark);
  cyl(jz, 'Pomo_Jacuzzi', 9.09, 12.05, FZ + 1.0, 0.02, 0.12, M.brass, 12);
  candles(jz, 'Velas_Deck', 9.9, 13.2, FZ + 0.3, M, lamps);
  vase(jz, 'Cuenco_Sales', 9.95, 13.9, FZ + 0.3, 'cuenco', M, 0.7);
  B(jz, 'Tumbona_Patas', 10.3, 12.2, FZ, 0.55, 1.6, 0.15, M.walnutDark);
  B(jz, 'Tumbona_Base', 10.25, 12.1, FZ + 0.15, 0.65, 1.8, 0.12, M.teak);
  RB(jz, 'Tumbona_Colchon', 10.27, 12.12, FZ + 0.27, 0.61, 1.76, 0.08, M.linenWhite, 0.035);
  RB(jz, 'Tumbona_Respaldo', 10.27, 13.55, FZ + 0.35, 0.61, 0.33, 0.4, M.linenWhite, 0.035).rotation.x = 0.5;
  B(jz, 'Toallero', 11.05, 12.0, FZ + 0.2, 0.12, 0.6, 1.2, M.teak);
  [0.75, 1.0].forEach((z, i) => RB(jz, `Toalla_${i}`, 10.99, 12.08, FZ + z, 0.07, 0.44, 0.22, M.linenWhite, 0.02));
  plantX(jz, 'Palma_Jacuzzi', 10.5, 14.4, FZ, 'palma', M, 1.1, 19, 'terracotta');
  plantX(jz, 'Monstera_Jacuzzi', 7.75, 12.15, FZ, 'monstera', M, 0.75, 23, 'cream');
  pendant(jz, 'Canasto_Jacuzzi', 8.75, 13.7, 'canasto', M, lamps, CEIL, 0.9);

  /* ---------- SUITE ---------- */
  const su = grp(F, 'Suite');
  B(su, 'Alfombra', 12.2, 11.75, FZ, 2.45, 2.5, 0.012, M.rugSand);
  B(su, 'Fondo_Cabecero', 14.77, 11.4, FZ, 0.03, 3.2, H, M.walnutDark);
  for (let k = 0; k < 40; k++) B(su, `Liston_${k}`, 14.735, 11.42 + k * 0.08, FZ, 0.035, 0.04, H, M.walnut);
  bed(su, 'Cama_King', 12.63, 13.95, -90, 1.9, 2.1, M, { throwMat: M.velvetTerra, head: 'alas', headMat: M.linenSage, headH: 1.45 });
  nightstand(su, 'Mesa_Noche_1', 14.33, 12.0, -90, M, lamps, null, 0.45);
  nightstand(su, 'Mesa_Noche_2', 14.33, 14.45, -90, M, lamps, null, 0.45);
  sconce(su, 'Aplique_1', 14.73, 11.8, FZ + 1.3, 'W', M, lamps);
  sconce(su, 'Aplique_2', 14.73, 14.2, FZ + 1.3, 'W', M, lamps);
  RB(su, 'Banca_Pie_Cama', 12.1, 12.25, FZ + 0.06, 0.45, 1.5, 0.4, M.leather, 0.05);
  B(su, 'Banca_Patas', 12.15, 12.3, FZ, 0.35, 1.4, 0.06, M.brass);
  RB(su, 'Escritorio', 11.45, 11.6, FZ + 0.74, 0.55, 1.2, 0.04, M.walnut, 0.008);
  B(su, 'Escritorio_Pata_1', 11.47, 11.62, FZ, 0.5, 0.04, 0.74, M.brass);
  B(su, 'Escritorio_Pata_2', 11.47, 12.74, FZ, 0.5, 0.04, 0.74, M.brass);
  tableLamp(su, 'Lampara_Escritorio', 11.68, 11.78, FZ + 0.78, 'hongo', M, lamps, 3);
  books(su, 'Libros_Escritorio', 11.7, 12.45, FZ + 0.78, M, 3, 90);
  curvedChair(su, 'Silla_Escritorio', 12.25, 12.2, -90, M, M.leather);
  RB(su, 'Comoda', 11.45, 13.0, FZ, 0.5, 0.85, 0.85, M.walnut, 0.01);
  roundMirror(su, 'Espejo_Redondo', 11.45, 13.42, FZ + 1.6, 0.36, 'E', M);
  vase(su, 'Jarron_Comoda', 11.68, 13.2, FZ + 0.85, 'botella', M, 0.8);
  tray(su, 'Bandeja_Comoda', 11.68, 13.6, FZ + 0.85, M);
  wingChair(su, 'Butaca_Orejera', 13.2, 14.3, 0, M);
  cyl(su, 'Mesa_Auxiliar', 13.85, 14.45, FZ, 0.2, 0.5, M.marble, 40);
  books(su, 'Libros_Auxiliar', 13.85, 14.45, FZ + 0.5, M, 2, 30);
  painting(su, 'Cuadro_Suite', 13.9, 11.06, FZ + 1.65, 1.0, 0.7, 'N', 'botanico', 6, M, 'brass');
  curtains(su, 'Cortinas_Suite', 12.2, 14.8, 'x', 2.0, 'S', M, 0.45);
  plantX(su, 'Sansevieria_Suite', 11.75, 11.32, FZ, 'sansevieria', M, 0.9, 17, 'cream');

  /* ---------- HABITACIÓN 1 ---------- */
  const h1 = grp(F, 'Hab1');
  B(h1, 'Alfombra', 12.0, 1.4, FZ, 2.5, 2.2, 0.012, M.rugSand);
  bed(h1, 'Cama_Queen', 12.3, 3.94 - 2.05, 0, 1.6, 2.05, M, { throwMat: M.velvetTerra, head: 'capitone', headMat: M.linenCream, headH: 1.2 });
  nightstand(h1, 'Mesa_Noche_1', 11.75, 3.94 - 0.42, 0, M, lamps, 'ceramica');
  nightstand(h1, 'Mesa_Noche_2', 13.98, 3.94 - 0.42, 0, M, lamps, 'ceramica');
  painting(h1, 'Cuadro_Hab1', 13.1, 3.94, FZ + 1.95, 1.2, 0.7, 'S', 'abstracto', 8, M, 'black');
  RB(h1, 'Escritorio', 14.3, 1.2, FZ + 0.72, 0.5, 1.4, 0.04, M.walnut, 0.008);
  B(h1, 'Escritorio_Pata_1', 14.32, 1.25, FZ, 0.46, 0.04, 0.72, M.brass);
  B(h1, 'Escritorio_Pata_2', 14.32, 2.51, FZ, 0.46, 0.04, 0.72, M.brass);
  curvedChair(h1, 'Silla_Escritorio', 14.0, 1.9, 90, M, M.leather);
  vase(h1, 'Jarron_Escritorio', 14.55, 1.4, FZ + 0.76, 'botella', M, 0.7);
  books(h1, 'Libros_Escritorio', 14.55, 2.3, FZ + 0.76, M, 3, 90);
  curtains(h1, 'Cortinas_Hab1', 12.25, 0.2, 'x', 1.6, 'N', M, 0.42);
  plantX(h1, 'Monstera_Hab1', 11.8, 0.6, FZ, 'monstera', M, 0.9, 13, 'basket');

  /* ---------- HABITACIÓN 2 ---------- */
  const h2 = grp(F, 'Hab2');
  B(h2, 'Alfombra', 11.9, 5.5, FZ, 2.7, 1.6, 0.012, M.rugWoven);
  bed(h2, 'Cama_1', 12.95, 6.01, 180, 1.0, 1.95, M, { throwMat: M.linenOlive, head: 'esterilla', headH: 1.1 });
  bed(h2, 'Cama_2', 14.55, 6.01, 180, 1.0, 1.95, M, { throwMat: M.linenOlive, head: 'esterilla', headH: 1.1 });
  nightstand(h2, 'Mesa_Noche', 13.68, 4.46, 180, M, lamps, 'plisada', 0.48, 'tambor');
  painting(h2, 'Cuadro_Hab2', 13.44, 4.06, FZ + 1.75, 0.55, 0.75, 'N', 'botanico', 9, M, 'walnut');
  const cl = grp(h2, 'Closet');
  B(cl, 'Cuerpo', 12.4, 7.34, FZ, 2.4, 0.6, 2.4, M.oak);
  for (let k = 0; k < 4; k++) B(cl, `Tirador_${k}`, 12.68 + k * 0.6, 7.33, FZ + 0.9, 0.015, 0.012, 0.6, M.black);
  RB(h2, 'Banca_Ventana', 14.3, 5.2, FZ, 0.5, 1.6, 0.45, M.leather, 0.04);
  RB(h2, 'Cojin_Banca', 14.55, 5.5, FZ + 0.45, 0.14, 0.42, 0.38, M.jacquardOlive, 0.06);
  curtains(h2, 'Cortinas_Hab2', 14.8, 5.2, 'y', 1.6, 'W', M, 0.38);
  plantX(h2, 'Sansevieria_Hab2', 14.45, 6.95, FZ, 'sansevieria', M, 0.85, 21, 'terracotta');

  /* ---------- HABITACIÓN 3 ---------- */
  const h3 = grp(F, 'Hab3');
  B(h3, 'Alfombra', 2.4, 8.6, FZ, 3.2, 1.6, 0.012, M.rugSand);
  bed(h3, 'Cama_1', 2.45, 11.19 - 1.95, 0, 1.0, 1.95, M, { throwMat: M.linenBlue, head: 'listones', headH: 1.0 });
  bed(h3, 'Cama_2', 4.25, 11.19 - 1.95, 0, 1.0, 1.95, M, { throwMat: M.linenBlue, head: 'listones', headH: 1.0 });
  nightstand(h3, 'Mesa_Noche', 3.51, 11.19 - 0.42, 0, M, lamps, 'hongo');
  RB(h3, 'Escritorio', 2.1, 8.31, FZ + 0.72, 1.3, 0.55, 0.04, M.oak, 0.008);
  B(h3, 'Cajonera', 2.1, 8.31, FZ, 0.45, 0.55, 0.72, M.walnutDark);
  curvedChair(h3, 'Silla_Escritorio', 3.0, 9.0, 180, M, M.linenBlue, M.oak);
  painting(h3, 'Cuadro_Hab3', 2.75, 8.31, FZ + 1.65, 0.9, 0.6, 'N', 'andes', 10, M, 'walnut');
  books(h3, 'Libros_Escritorio', 3.1, 8.5, FZ + 0.76, M, 4, 0);
  curtains(h3, 'Cortinas_Hab3', 2.0, 9.1, 'y', 1.4, 'E', M, 0.38);

  /* ---------- HALL: pequeña galería ---------- */
  const hall = grp(F, 'Hall');
  painting(hall, 'Cuadro_Hall_1', 6.01, 10.35, FZ + 1.6, 0.55, 0.75, 'E', 'botanico', 12, M, 'black');
  painting(hall, 'Cuadro_Hall_2', 6.94, 9.1, FZ + 1.6, 0.55, 0.75, 'W', 'abstracto', 13, M, 'black');

  /* ---------- VESTIER ---------- */
  const ve = grp(F, 'Vestier');
  B(ve, 'Closet_Oeste', 11.45, 8.1, FZ, 0.6, 1.85, 2.4, M.walnut);
  for (let k = 0; k < 3; k++) B(ve, `Repisa_LED_${k}`, 12.05, 8.2 + k * 0.6, FZ + 1.6, 0.006, 0.5, 0.02, M.led, false);
  B(ve, 'Closet_Sur', 12.05, 8.06, FZ, 0.89, 0.55, 2.4, M.walnutDark);
  cyl(ve, 'Puff', 12.5, 9.5, FZ, 0.23, 0.42, M.leather, 40);
  B(ve, 'Espejo', 12.88, 10.35, FZ + 0.2, 0.01, 0.5, 1.9, M.mirror);

  /* ---------- BAÑO SUITE ---------- */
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
  plantX(bs, 'Planta_Bano', 13.95, 10.6, FZ + 0.84, 'sansevieria', M, 0.4, 51, 'black');
  RB(bs, 'Toallas', 13.3, 10.45, FZ + 0.84, 0.3, 0.25, 0.12, M.linenWhite, 0.03);

  /* ---------- BAÑO SOCIAL ---------- */
  const bo = grp(F, 'Bano_Social');
  B(bo, 'Piso_Marmol', 7.06, 8.06, FZ, 1.58, 2.08, 0.008, M.marble);
  B(bo, 'Vidrio_Ducha', 7.06, 9.0, FZ, 0.9, 0.01, 2.0, M.showerGlass, false);
  cyl(bo, 'Regadera', 7.6, 8.35, FZ + 2.1, 0.12, 0.02, M.brass, 32);
  B(bo, 'Mueble_Lavamanos', 7.06, 9.15, FZ + 0.35, 0.5, 0.8, 0.45, M.walnut);
  B(bo, 'Meson', 7.06, 9.15, FZ + 0.8, 0.52, 0.8, 0.04, M.marble);
  lathe(bo, 'Lavamanos', [[0, 0.09], [0.04, 0.14], [0.12, 0.17]], 7.3, 9.55, FZ + 0.84, M.porcelain);
  roundMirror(bo, 'Espejo_Redondo', 7.06, 9.55, FZ + 1.55, 0.3, 'E', M);
  vase(bo, 'Jarron_Bano', 7.3, 9.25, FZ + 0.84, 'globo', M, 0.5);
  toilet(bo, 8.0, 9.3, M);

  /* ---------- ROPAS ---------- */
  const rp = grp(F, 'Ropas');
  RB(rp, 'Lavadora', 8.85, 8.1, FZ, 0.62, 0.62, 0.85, M.porcelain, 0.03);
  RB(rp, 'Secadora', 9.5, 8.1, FZ, 0.62, 0.62, 0.85, M.porcelain, 0.03);
  B(rp, 'Repisa', 8.8, 8.06, FZ + 1.3, 1.35, 0.35, 0.03, M.oak);
  B(rp, 'Alacena', 8.8, 8.06, FZ + 1.7, 1.35, 0.35, 0.7, M.oak);
  lathe(rp, 'Canasto_Ropa', [[0, 0.16], [0.45, 0.2]], 9.8, 9.6, FZ, M.cane, 32);

  /* ---------- CORREDOR (exterior cubierto) ---------- */
  const co = grp(F, 'Corredor_Deco');
  hammock(co, 'Hamaca', 0.35, 3.95, 1.75, 6.75, FZ + 1.45, M);
  loungeChair(co, 'Silla_Corredor_1', 8.3, 1.35, 0, M, M.linenCream, M.teak);
  loungeChair(co, 'Silla_Corredor_2', 9.75, 1.35, 0, M, M.linenCream, M.teak);
  cyl(co, 'Mesita_Corredor', 9.03, 1.55, FZ, 0.25, 0.42, M.teak, 40);
  vase(co, 'Jarron_Corredor', 9.03, 1.55, FZ + 0.42, 'globo', M, 0.7);
  plantX(co, 'Palma_Esquina', 0.75, 0.8, FZ, 'palma', M, 1.3, 61, 'terracotta');
  plantX(co, 'Sansevieria_Puerta_1', 4.6, 1.05, FZ, 'sansevieria', M, 1.0, 62, 'terracotta');
  plantX(co, 'Sansevieria_Puerta_2', 6.65, 1.05, FZ, 'sansevieria', M, 1.0, 63, 'terracotta');
  plantX(co, 'Sansevieria_Esquina', 10.75, 2.1, FZ, 'sansevieria', M, 1.1, 64, 'terracotta');
  lantern(co, 'Farol_Puerta_1', 4.75, 2.43, FZ + 2.0, 'S', M, lamps);
  lantern(co, 'Farol_Puerta_2', 6.5, 2.43, FZ + 2.0, 'S', M, lamps);
  lantern(co, 'Farol_Lateral_1', 1.8, 4.5, FZ + 2.0, 'W', M, lamps);
  lantern(co, 'Farol_Lateral_2', 1.8, 8.9, FZ + 2.0, 'W', M, lamps);
  // Balizas en el camino de acceso (solo luz propia)
  for (let k = 0; k < 4; k++) {
    [4.7, 6.6].forEach((x, j) => {
      cyl(co, `Baliza_${k}_${j}`, x, -2.5 - k * 3.2, 0, 0.05, 0.45, M.black, 16);
      cyl(co, `Baliza_Luz_${k}_${j}`, x, -2.5 - k * 3.2, 0.36, 0.051, 0.06, M.lanternGlass, 16, 0.051, false);
    });
  }
}

function toilet(parent, x, y, M) {
  const g = grp(parent, 'Sanitario');
  RB(g, 'Tanque', x + 0.45, y - 0.05, FZ + 0.4, 0.18, 0.4, 0.4, M.porcelain, 0.03);
  RB(g, 'Taza', x, y, FZ, 0.46, 0.3, 0.42, M.porcelain, 0.08);
}
