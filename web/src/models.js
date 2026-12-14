import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { grp, P } from './geo.js';

// Modelos 3D reales (Poly Haven, CC0) cargados en segundo plano.
// Convención: el frente del modelo mira hacia -y del plano (sur) con rotación 0,
// igual que el resto del mobiliario; rot en grados gira en sentido antihorario.
const BASE = import.meta.env.BASE_URL;
export const modelManager = new THREE.LoadingManager();
const loader = new GLTFLoader(modelManager);
const cache = new Map();
export const modelInfo = {}; // id -> tamaño en metros [ancho x, fondo y, alto z]

function load(id) {
  if (!cache.has(id)) {
    cache.set(id, loader.loadAsync(`${BASE}models/${id}/${id}.gltf`).then((gltf) => {
      const s = gltf.scene;
      s.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material && o.material.map) o.material.map.anisotropy = 8;
        }
      });
      const size = new THREE.Box3().setFromObject(s).getSize(new THREE.Vector3());
      modelInfo[id] = [size.x, size.z, size.y].map((v) => +v.toFixed(3));
      return s;
    }));
  }
  return cache.get(id);
}

/**
 * Coloca un modelo. (x, y) centro en planta, z = altura de apoyo (o del techo si hang).
 * o.rot: grados · o.fit: ancho máximo deseado en metros (escala uniforme)
 * o.height: alto deseado · o.hang: cuelga desde z (lámparas) · o.lamp: {intensity, distance, dz}
 */
export function model(parent, id, x, y, z, o = {}, lamps = null) {
  const g = grp(parent, `Modelo_${id}`, x, y, z, o.rot || 0);
  g.userData.model = id;
  load(id).then((src) => {
    const m = src.clone(true);
    const box = new THREE.Box3().setFromObject(m);
    const size = box.getSize(new THREE.Vector3());
    let s = o.scale || 1;
    if (o.fit) s = o.fit / Math.max(size.x, size.z);
    if (o.height) s = o.height / size.y;
    const c = box.getCenter(new THREE.Vector3());
    const holder = new THREE.Group();
    holder.scale.setScalar(s);
    m.position.set(-c.x, o.hang ? -box.max.y : -box.min.y, -c.z);
    holder.add(m);
    g.add(holder);
    if (lamps && o.lamp) {
      const l = new THREE.PointLight('#ffc98a', 0, o.lamp.distance || 4, 2);
      l.position.copy(P(0, 0, o.lamp.dz ?? (o.hang ? -size.y * s + 0.15 : size.y * s - 0.1)));
      l.visible = false;
      l.userData = { base: o.lamp.intensity || 6, flicker: false };
      g.add(l);
      lamps.lateLights.push(l);
    }
  }).catch((e) => console.warn('Modelo no cargó:', id, e.message));
  return g;
}
