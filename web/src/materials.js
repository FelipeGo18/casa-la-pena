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
    walnut: pbr('walnut_veneer', 1.8),
    walnutDark: pbr('walnut_veneer', 1.8, { color: '#7d5c46' }),
    frame: pbr('walnut_veneer', 1.8, { color: '#8a674f' }),
    teak: pbr('teak_veneer', 1.0),
    // Piedra / metales
    marble: pbr('marble_01', 1.5, { roughness: 0.35 }),
    brass: std('#c09a5b', 0.28, 1),
    black: std('#232325', 0.55, 0.1),
    steel: std('#b9bbbd', 0.25, 1),
    mirror: std('#dfe6ea', 0.02, 1),
    porcelain: std('#f7f7f4', 0.12, 0),
    // Textiles
    linenCream: pbr('rough_linen', 0.27, { color: '#e9dfcd' }, false),
    linenWhite: pbr('rough_linen', 0.27, { color: '#fbfaf7' }, false),
    linenSand: pbr('rough_linen', 0.27, { color: '#d9ccb6' }, false),
    linenOlive: pbr('rough_linen', 0.27, { color: '#8c9064' }, false),
    linenSage: pbr('rough_linen', 0.27, { color: '#a9ae8a' }, false),
    linenBlue: pbr('rough_linen', 0.27, { color: '#8a9aa6' }, false),
    velvetTerra: pbr('velour_velvet', 0.28, { color: '#9c5236', roughness: 0.8 }, false),
    velvetOlive: pbr('velour_velvet', 0.28, { color: '#5f6340', roughness: 0.8 }, false),
    rugSand: pbr('rough_linen', 0.5, { color: '#d6c8ad' }, false),
    rugWoven: pbr('rough_linen', 0.8, { color: '#b8a17f' }, false),
    rugJute: pbr('rough_linen', 0.6, { color: '#b49668' }, false),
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
  M.floor.color.setRGB(1.4, 1.12, 0.95);
  M.emissive = [M.bulb, M.led, M.opal];
  return M;
}
