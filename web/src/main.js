import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeMaterials } from './materials.js';
import { buildHouse } from './house.js';
import { P } from './geo.js';
import { VIEWS, TOUR } from './views.js';
import { initGallery } from './gallery.js';
import './style.css';

const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);

/* ---------- Render ---------- */
const host = $('#viewer');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
host.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const skyScene = new THREE.Scene(); // el cielo va aparte para que la oclusión ambiental no lo oscurezca
const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 900);

const M = makeMaterials();
const house = buildHouse(scene, M);

// Sol con sombras
const sun = new THREE.DirectionalLight('#fff1dc', 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera;
sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 90;
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.025;
sun.target.position.copy(P(7.5, 7.5, 0));
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#dfeaff', '#5b4a35', 0.25);
scene.add(hemi);

// Luces de lámparas (se encienden al atardecer / noche)
const lampLights = house.lamps.map((l) => {
  const p = new THREE.PointLight('#ffc98a', 0, l.distance, 2);
  p.position.copy(l.local);
  l.obj.add(p);
  p.userData.base = l.intensity;
  return p;
});

// Cielo HDRI real (Poly Haven, CC0)
new HDRLoader().load(`${import.meta.env.BASE_URL}hdri/alps_field_2k.hdr`, (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = t;
  // Cielo con suelo proyectado: la casa queda "parada" sobre el prado de la foto HDRI.
  skybox = new GroundedSkybox(t, 7, 160);
  skybox.position.y = 7 - 0.02;
  skyScene.add(skybox);
  applyMood(currentMood);
});

/* ---------- Post-proceso: oclusión ambiental (sombras de contacto) ---------- */
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(skyScene, camera));
const housePass = new RenderPass(scene, camera);
housePass.clear = false;
housePass.clearDepth = true;
composer.addPass(housePass);
const gtao = new GTAOPass(scene, camera, 1, 1);
gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 16 });
gtao.blendIntensity = 0.9;
gtao.enabled = params.get('ao') !== '0';
composer.addPass(gtao);
composer.addPass(new OutputPass());

let skybox = null;
let fixedSize = null; // para grabar video a 1920x1080
function resize() {
  const w = fixedSize ? fixedSize[0] : host.clientWidth;
  const h = fixedSize ? fixedSize[1] : host.clientHeight;
  renderer.setPixelRatio(fixedSize ? 1 : Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(w, h, !fixedSize);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

/* ---------- Ambiente de luz ---------- */
const MOODS = {
  dia:       { sun: [22, -9, 22], sunColor: '#fff1dc', sunI: 3.2, env: 0.85, bg: 1.0, lamps: 0, emis: 0.0, exp: 1.0 },
  atardecer: { sun: [-14, 4, 5.5], sunColor: '#ffad66', sunI: 2.6, env: 0.4, bg: 0.55, lamps: 1.0, emis: 1.2, exp: 1.08 },
  noche:     { sun: [-14, 4, 5.5], sunColor: '#8fa6ff', sunI: 0.0, env: 0.06, bg: 0.05, lamps: 2.2, emis: 2.5, exp: 1.25 },
};
let currentMood = params.get('mood') || 'dia';
function applyMood(name) {
  currentMood = name;
  const m = MOODS[name];
  const c = P(7.5, 7.5, 0);
  sun.position.copy(P(7.5 + m.sun[0], 7.5 + m.sun[1], m.sun[2]));
  sun.color.set(m.sunColor);
  sun.intensity = m.sunI;
  scene.environmentIntensity = m.env;
  if (skybox) skybox.material.color.setScalar(m.bg);
  hemi.intensity = name === 'noche' ? 0.03 : 0.25;
  lampLights.forEach((l) => (l.intensity = l.userData.base * m.lamps));
  M.emissive.forEach((e) => (e.emissiveIntensity = m.emis));
  baseExposure = m.exp;
  renderer.toneMappingExposure = baseExposure;
  sun.target.position.copy(c);
  document.querySelectorAll('[data-mood]').forEach((b) => b.classList.toggle('on', b.dataset.mood === name));
}
let baseExposure = 1;

/* ---------- Navegación ---------- */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.45;
controls.zoomSpeed = 0.7;
controls.screenSpacePanning = true;
controls.maxPolarAngle = Math.PI * 0.495;

const byId = Object.fromEntries(VIEWS.map((v) => [v.id, v]));
let current = null;
let busy = false;

function setLimits(v) {
  controls.minDistance = v.exterior ? 3 : 0.4;
  controls.maxDistance = v.exterior ? 70 : 7;
}
function setDollhouse(on) {
  house.layers.roof.visible = !on;
  house.layers.ceiling.visible = !on;
  $('#btn-techo').classList.toggle('on', on);
}
function placeAt(v) {
  camera.position.copy(P(...v.eye));
  controls.target.copy(P(...v.target));
  setLimits(v);
  setDollhouse(!!v.dollhouse);
  controls.update();
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function animate(dur, fn) {
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / (dur * 1000));
      fn(k);
      if (k < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}
const fade = (to, dur = 0.35) => {
  const from = renderer.toneMappingExposure;
  return animate(dur, (k) => (renderer.toneMappingExposure = from + (to - from) * k));
};

// Ir a una vista: vuelo suave entre exteriores, fundido a negro si hay que atravesar muros.
async function goTo(id, { quick = false } = {}) {
  const v = byId[id];
  if (!v || busy) return;
  busy = true;
  controls.enabled = false;
  const smooth = current && current.exterior && v.exterior && !quick;
  if (smooth) {
    setDollhouse(!!v.dollhouse);
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    const p1 = P(...v.eye), t1 = P(...v.target);
    await animate(1.8, (k) => {
      const e = ease(k);
      camera.position.lerpVectors(p0, p1, e);
      controls.target.lerpVectors(t0, t1, e);
    });
    setLimits(v);
  } else if (current && !quick) {
    await fade(0, 0.3);
    placeAt(v);
    await fade(baseExposure, 0.45);
  } else {
    placeAt(v);
  }
  current = v;
  controls.enabled = true;
  busy = false;
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === id));
  const lbl = $('#room-label');
  if (lbl) lbl.textContent = v.label;
}

// Caminar (teclado o botones en pantalla): mueve cámara y objetivo juntos.
const walk = { f: 0, r: 0, turn: 0, u: 0 };
const keymap = { ArrowUp: ['f', 1], KeyW: ['f', 1], ArrowDown: ['f', -1], KeyS: ['f', -1],
  ArrowLeft: ['turn', 1], KeyA: ['r', -1], ArrowRight: ['turn', -1], KeyD: ['r', 1], KeyQ: ['turn', 1], KeyE: ['turn', -1],
  Space: ['u', 1], ShiftLeft: ['u', -1], ShiftRight: ['u', -1] }; // espacio sube, shift baja
window.addEventListener('keydown', (e) => { const k = keymap[e.code]; if (k && !e.repeat) { walk[k[0]] = k[1]; e.preventDefault(); } });
window.addEventListener('keyup', (e) => { const k = keymap[e.code]; if (k) { walk[k[0]] = 0; e.preventDefault(); } });
document.querySelectorAll('[data-walk]').forEach((b) => {
  const [axis, val] = b.dataset.walk.split(':');
  const on = (e) => { e.preventDefault(); walk[axis] = +val; };
  const off = () => (walk[axis] = 0);
  b.addEventListener('pointerdown', on);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, off));
});
function applyWalk(dt) {
  if (!walk.f && !walk.r && !walk.turn && !walk.u) return;
  if (walk.u) {
    const dy = walk.u * (current && current.exterior ? 4 : 1.2) * dt;
    const ny = Math.min(40, Math.max(0.5, camera.position.y + dy));
    controls.target.y += ny - camera.position.y;
    camera.position.y = ny;
  }
  const dir = new THREE.Vector3().subVectors(controls.target, camera.position);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6 || (!walk.f && !walk.r && !walk.turn)) return;
  dir.normalize();
  const right = new THREE.Vector3(-dir.z, 0, dir.x);
  const speed = (current && current.exterior ? 4.5 : 1.4) * dt;
  const move = dir.multiplyScalar(walk.f * speed).add(right.multiplyScalar(walk.r * speed));
  camera.position.add(move);
  controls.target.add(move);
  if (walk.turn) {
    const ang = walk.turn * 1.1 * dt;
    const off = new THREE.Vector3().subVectors(controls.target, camera.position);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
    controls.target.copy(camera.position).add(off);
  }
}

/* ---------- Recorrido y grabación de video ---------- */
let touring = false;
async function dwell(seconds, deg = 14) {
  // Movimiento cinematográfico: acercamiento lento + giro leve
  const p0 = camera.position.clone(), t = controls.target.clone();
  const off = new THREE.Vector3().subVectors(p0, t);
  const dist = off.length();
  await animate(seconds, (k) => {
    if (!touring) return;
    const e = ease(k);
    const o = off.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(-deg * e * Math.min(1, 3.5 / dist)));
    o.setLength(dist * (1 - (deg ? 0.12 : 0.06) * e));
    camera.position.copy(t).add(o);
  });
}
async function runTour() {
  touring = true;
  document.body.classList.add('touring');
  for (const id of TOUR) {
    if (!touring) break;
    if (!current || current.id !== id) await goTo(id);
    const v = byId[id];
    await dwell(v.exterior ? 5 : 5.5, v.orbit ?? (v.exterior ? 14 : 7));
  }
  touring = false;
  document.body.classList.remove('touring');
}
function stopTour() { touring = false; }

async function recordVideo() {
  if (!('MediaRecorder' in window)) { alert('Este navegador no permite grabar video. Usa Chrome o Edge.'); return; }
  const types = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
  fixedSize = [1920, 1080];
  resize();
  document.body.classList.add('recording');
  await goTo(TOUR[0], { quick: true });
  current = byId[TOUR[0]];
  const stream = renderer.domElement.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start(250);
  await runTour();
  rec.stop();
  await done;
  const ext = mime.includes('mp4') ? 'mp4' : 'webm';
  const blob = new Blob(chunks, { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Casa_La_Pena_recorrido_${currentMood}.${ext}`;
  a.click();
  fixedSize = null;
  resize();
  document.body.classList.remove('recording');
}

/* ---------- Captura de imagen (render) ---------- */
function snapshot() {
  composer.render();
  const a = document.createElement('a');
  a.href = renderer.domElement.toDataURL('image/png');
  a.download = `Casa_La_Pena_${current ? current.id : 'vista'}_${currentMood}.png`;
  a.click();
}

/* ---------- Interfaz ---------- */
const chips = $('#views');
VIEWS.forEach((v) => {
  const b = document.createElement('button');
  b.className = 'chip';
  b.dataset.view = v.id;
  b.textContent = v.label;
  b.onclick = () => { stopTour(); goTo(v.id); };
  chips.appendChild(b);
});
document.querySelectorAll('[data-mood]').forEach((b) => (b.onclick = () => applyMood(b.dataset.mood)));
$('#btn-techo').onclick = () => setDollhouse(house.layers.roof.visible);
$('#btn-tour').onclick = () => (touring ? stopTour() : runTour());
$('#btn-video').onclick = () => !touring && recordVideo();
$('#btn-foto').onclick = snapshot;
$('#btn-help').onclick = () => $('#help').classList.toggle('open');
$('#help').onclick = (e) => (e.target.id === 'help' || e.target.id === 'help-close') && $('#help').classList.remove('open');
window.addEventListener('keydown', (e) => e.code === 'Escape' && $('#help').classList.remove('open'));
document.querySelectorAll('.tabs [data-tab]').forEach((b) => (b.onclick = () => {
  document.body.dataset.tab = b.dataset.tab;
  document.querySelectorAll('.tabs [data-tab]').forEach((x) => x.classList.toggle('on', x === b));
}));
if (params.get('noui') === '1') document.body.classList.add('noui');
initGallery($('#gallery'));

/* ---------- Carga ---------- */
THREE.DefaultLoadingManager.onProgress = (_u, loaded, total) => {
  $('#loader-bar').style.width = `${Math.round((loaded / total) * 100)}%`;
};
THREE.DefaultLoadingManager.onLoad = () => {
  document.body.classList.add('ready');
  setTimeout(() => (window.__ready = true), 400);
};

// Solo para pruebas automáticas (?debug=1)
if (params.get('debug') === '1') window.__debug = { camera, controls };

resize();
applyMood(currentMood);
goTo(params.get('view') || 'fachada', { quick: true });

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  applyWalk(dt);
  controls.update();
  composer.render();
});
