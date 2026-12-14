import * as THREE from 'three';

// Texturas PBR (CC0, Poly Haven). Las UV de la geometría están en metros,
// así que repeat = 1 / tamaño real de la textura.
const loader = new THREE.TextureLoader();
const cache = new Map();
const BASE = import.meta.env.BASE_URL;

function tex(id, kind, tile, srgb) {
  const key = `${id}/${kind}@${tile}`;
  if (cache.has(key)) return cache.get(key);
  const t = loader.load(`${BASE}textures/${id}/${kind}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / tile, 1 / tile);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

// withMap = false: solo relieve (normal) y rugosidad, con color propio.
function pbr(id, tile, opts = {}, withMap = true) {
  return new THREE.MeshStandardMaterial({
    map: withMap ? tex(id, 'diff', tile, true) : null,
    normalMap: tex(id, 'nor', tile, false),
    roughnessMap: tex(id, 'rough', tile, false),
    ...opts,
  });
}

// Esterilla de rattan tejida (con huecos reales vía transparencia)
function caneMaterial() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = '#c9a675';
  g.lineWidth = 7;
  for (let i = -128; i < 256; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke();
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 0.06, 1 / 0.06);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, roughness: 0.8, side: THREE.DoubleSide });
}

const std = (color, roughness = 0.6, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function makeMaterials() {
  const M = {
    // Arquitectura
    floor: pbr('terracotta_floor_tiles', 2.08, { roughness: 0.85 }),
    wall: pbr('plastered_wall_04', 3.2, { color: '#f1ebe0', roughness: 0.95 }, false),
    stone: pbr('concrete_pavement', 1.8, { color: '#8f877c' }),
    path: pbr('concrete_pavement', 1.8, { color: '#d8d0c2' }),
    grass: pbr('leafy_grass', 2.0, { roughness: 1 }),
    roof: pbr('clay_roof_tiles', 4.0, { side: THREE.DoubleSide }),
    ceiling: pbr('wood_floor', 1.7, { color: '#e2b98f' }),
    // Maderas
    walnut: pbr('black_walnut_veneer_02', 1.0),
    walnutDark: pbr('black_walnut_veneer_02', 1.0, { color: '#8c6a52' }),
    oak: pbr('oak_veneer_01', 1.83),
    frame: pbr('walnut_veneer', 1.8, { color: '#8a674f' }),
    teak: pbr('teak_veneer', 1.0),
    // Piedra / metales
    marble: pbr('marble_01', 1.5, { roughness: 0.35 }),
    brass: std('#c09a5b', 0.28, 1),
    black: std('#232325', 0.55, 0.1),
    steel: std('#b9bbbd', 0.25, 1),
    mirror: std('#aeb6b9', 0.12, 0.7, { envMapIntensity: 0.18 }), // interior: casi no refleja el cielo de afuera
    porcelain: std('#f7f7f4', 0.12, 0),
    // Textiles (texturas escaneadas: bouclé, algodón waffle, popelina, jacquard, cuero, yute)
    linenCream: pbr('curly_teddy_natural', 0.33, { color: '#fffaf2' }),          // bouclé: sofás, sillas
    linenWhite: pbr('waffle_pique_cotton', 0.28, { color: '#fbfaf6' }, false),   // colchón, almohadas
    linenSand: pbr('stretch_poplin', 0.29, { color: '#ddd0ba' }, false),         // edredón
    linenOlive: pbr('poly_wool_herringbone', 0.27, { color: '#868b5e' }, false),
    linenSage: pbr('curly_teddy_natural', 0.33, { color: '#c9cfae' }),
    linenBlue: pbr('poly_wool_herringbone', 0.27, { color: '#8798a4' }, false),
    velvetTerra: pbr('scuba_suede', 0.28, { color: '#a4573a', roughness: 0.75 }, false),
    velvetOlive: pbr('scuba_suede', 0.28, { color: '#62663f', roughness: 0.75 }, false),
    jacquardTerra: pbr('quatrefoil_jacquard_fabric', 0.28, { color: '#b86a48' }, false),
    jacquardOlive: pbr('quatrefoil_jacquard_fabric', 0.28, { color: '#7f845a' }, false),
    jacquardCream: pbr('quatrefoil_jacquard_fabric', 0.28, { color: '#e8dcc6' }, false),
    leather: pbr('brown_leather', 0.4, { color: '#ffe2c8' }),
    rugSand: pbr('poly_wool_herringbone', 0.4, { color: '#ddd0b8' }, false),
    rugWoven: pbr('hessian_380', 0.35, { color: '#efe3d0' }),
    rugJute: pbr('hessian_380', 0.27),
    // Otros
    glass: new THREE.MeshPhysicalMaterial({
      color: '#dfeef2', transparent: true, opacity: 0.14, roughness: 0.03,
      metalness: 0, depthWrite: false, envMapIntensity: 1.4,
    }),
    showerGlass: new THREE.MeshPhysicalMaterial({
      color: '#e6f2f2', transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false,
    }),
    water: new THREE.MeshPhysicalMaterial({
      color: '#2f8fa8', transparent: true, opacity: 0.82, roughness: 0.04, metalness: 0.1,
    }),
    screen: std('#0d0f12', 0.18, 0.2),
    leaf: std('#3f6b35', 0.65, 0, { side: THREE.DoubleSide }),
    leafDark: std('#2f5229', 0.7, 0, { side: THREE.DoubleSide }),
    pot: std('#a86a4c', 0.8),
    potLight: std('#e3dccf', 0.6),
    rattan: std('#c7a476', 0.85),
    amber: new THREE.MeshPhysicalMaterial({ color: '#8a4a1c', transparent: true, opacity: 0.85, roughness: 0.1 }),
    // Emisivos (se escalan según el ambiente de luz)
    bulb: std('#fff4e0', 0.3, 0, { emissive: '#ffcf8a', emissiveIntensity: 0 }),
    led: std('#ffe2b0', 0.3, 0, { emissive: '#ffbf66', emissiveIntensity: 0 }),
    opal: std('#f7efe2', 0.35, 0, { emissive: '#ffd59c', emissiveIntensity: 0 }),
  };
  // Decoración
  Object.assign(M, {
    ceramicTerra: std('#b8704f', 0.85),
    ceramicSage: std('#9aa58a', 0.45),
    ceramicBlack: std('#2b2a28', 0.4),
    ceramicCream: std('#ece3d3', 0.35),
    travertine: pbr('marble_01', 1.5, { color: '#e6d3b8', roughness: 0.6 }),
    smokedGlass: new THREE.MeshPhysicalMaterial({ color: '#8a7a68', transparent: true, opacity: 0.55, roughness: 0.08, side: THREE.DoubleSide }),
    lanternGlass: std('#fff3d6', 0.2, 0, { emissive: '#ffbf66', emissiveIntensity: 0, transparent: true, opacity: 0.85 }),
    cane: caneMaterial(),
    sheer: new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.95, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    bark: std('#5c4733', 0.9),
    oliveLeaf: std('#7f8b66', 0.7, 0, { side: THREE.DoubleSide }),
    snakeLeaf: std('#4f6b3c', 0.5, 0, { side: THREE.DoubleSide }),
    pampas: std('#e3d3b4', 0.95),
    bookA: std('#7c3b2a', 0.8), bookB: std('#2f4a4a', 0.8), bookC: std('#d9cbb0', 0.8),
    wax: std('#f3ece0', 0.6),
    flame: std('#ffd28a', 0.5, 0, { emissive: '#ffb04a', emissiveIntensity: 0 }),
    rope: std('#d8c9ab', 0.9),
  });
  M.opal.side = THREE.DoubleSide;
  M.opalPleat = M.opal.clone();
  M.floor.color.setRGB(1.4, 1.12, 0.95);
  M.leather.color.setRGB(1.9, 1.45, 1.1); // cuero coñac (aclara la textura base)
  M.emissive = [M.bulb, M.led, M.opal, M.opalPleat, M.flame, M.lanternGlass];
  return M;
}
