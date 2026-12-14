import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeMaterials } from './materials.js';
import { buildHouse, FZ, DOORS } from './house.js';
import { modelManager } from './models.js';
import { P } from './geo.js';
import { VIEWS, TOUR } from './views.js';
import { initGallery } from './gallery.js';
import './style.css';

const params = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);
// Celular / tablet: menos resolución y sin oclusión ambiental para que vaya fluido
const MOBILE = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600;
if (MOBILE) document.body.classList.add('mobile');
const maxDPR = () => Math.min(window.devicePixelRatio, MOBILE ? 1.25 : 1.5);

/* ---------- Render ---------- */
const host = $('#viewer');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(maxDPR());
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
host.appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const skyScene = new THREE.Scene(); // el cielo va aparte para que la oclusión ambiental no lo oscurezca
const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 900);

const M = makeMaterials();
const house = buildHouse(scene, M);

// Sol con sombras
const sun = new THREE.DirectionalLight('#fff1dc', 3.2);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(MOBILE ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.025;
sun.target.position.copy(P(7.5, 7.5, 0));
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#dfeaff', '#5b4a35', 0.25);
scene.add(hemi);

// Luces de lámparas: apagadas (y fuera del cálculo) de día
const lampLights = house.lamps.map((l) => {
  const p = new THREE.PointLight(l.outdoor ? '#ffbf70' : '#ffc98a', 0, l.distance, 2);
  p.position.copy(l.local);
  p.visible = false;
  p.userData = { base: l.intensity, flicker: !!l.flicker };
  l.obj.add(p);
  return p;
});

const allLamps = () => lampLights.concat(house.lamps.lateLights);
let skybox = null;
new HDRLoader().load(`${import.meta.env.BASE_URL}hdri/alps_field_2k.hdr`, (t) => {
  t.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = t;
  skybox = new GroundedSkybox(t, 7, 160);
  skybox.position.y = 7 - 0.02;
  skyScene.add(skybox);
  applyMood(currentMood);
});

/* ---------- Post-proceso ---------- */
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: MOBILE ? 2 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(skyScene, camera));
const housePass = new RenderPass(scene, camera);
housePass.clear = false;
housePass.clearDepth = true;
composer.addPass(housePass);
const gtao = new GTAOPass(scene, camera, 1, 1);
gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.0, samples: 16 });
gtao.blendIntensity = 0.9;
gtao.enabled = !MOBILE && params.get('ao') !== '0';
composer.addPass(gtao);
composer.addPass(new OutputPass());

let fixedSize = null; // para grabar video a 1920x1080
function resize() {
  const w = fixedSize ? fixedSize[0] : host.clientWidth;
  const h = fixedSize ? fixedSize[1] : host.clientHeight;
  renderer.setPixelRatio(fixedSize ? 1 : maxDPR());
  renderer.setSize(w, h, !fixedSize);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 72 : 60; // en celular vertical, campo de visión más amplio
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

/* ---------- Ambiente de luz ---------- */
const MOODS = {
  dia:       { sun: [22, -9, 22], sunColor: '#fff1dc', sunI: 3.2, env: 0.85, bg: 1.0, lamps: 0, emis: 0.0, exp: 1.0 },
  atardecer: { sun: [-14, 4, 5.5], sunColor: '#ffad66', sunI: 2.6, env: 0.4, bg: 0.55, lamps: 1.0, emis: 1.2, exp: 1.08 },
  noche:     { sun: [-14, 4, 5.5], sunColor: '#8fa6ff', sunI: 0.0, env: 0.06, bg: 0.05, lamps: 2.2, emis: 2.5, exp: 1.25 },
};
let currentMood = MOODS[params.get('mood')] ? params.get('mood') : 'dia';
let baseExposure = 1;
function applyMood(name) {
  currentMood = name;
  const m = MOODS[name];
  sun.position.copy(P(7.5 + m.sun[0], 7.5 + m.sun[1], m.sun[2]));
  sun.color.set(m.sunColor);
  sun.intensity = m.sunI;
  sun.castShadow = m.sunI > 0;
  scene.environmentIntensity = m.env;
  if (skybox) skybox.material.color.setScalar(m.bg);
  hemi.intensity = name === 'noche' ? 0.03 : 0.25;
  allLamps().forEach((l) => { l.intensity = l.userData.base * m.lamps; l.visible = m.lamps > 0; });
  M.emissive.forEach((e) => (e.emissiveIntensity = m.emis));
  baseExposure = m.exp;
  renderer.toneMappingExposure = baseExposure;
  document.querySelectorAll('[data-mood]').forEach((b) => b.classList.toggle('on', b.dataset.mood === name));
}

/* ---------- Navegación ----------
   Afuera  ("orbitar"): girar alrededor de la casa, sin inercia.
   Adentro ("mirar"):   arrastrar gira la cabeza desde donde estás (como Street View),
                        rueda / dos dedos / pellizco avanzan, doble clic camina hasta ese punto. */
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = false; // se detiene en cuanto sueltas
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.8;
controls.screenSpacePanning = true;
controls.maxPolarAngle = Math.PI * 0.495;

let mode = 'orbit';
function setMode(m) {
  mode = m;
  controls.enabled = m === 'orbit';
  canvas.style.cursor = m === 'look' ? 'grab' : 'default';
  if (m === 'look') {
    // objetivo a 2 m al frente, a la altura de la vista
    const dir = new THREE.Vector3().subVectors(controls.target, camera.position).normalize();
    controls.target.copy(camera.position).addScaledVector(dir, 2);
  }
  document.body.dataset.mode = m;
}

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
// En pantallas verticales (celular) las vistas exteriores se alejan para que quepa la casa
const eyeFor = (v) => {
  const e = P(...v.eye), t = P(...v.target);
  return v.exterior && camera.aspect < 0.85 ? t.clone().add(e.sub(t).multiplyScalar(1.75)) : P(...v.eye);
};
function placeAt(v) {
  camera.position.copy(eyeFor(v));
  controls.target.copy(P(...v.target));
  setLimits(v);
  setDollhouse(!!v.dollhouse);
  setMode(v.exterior ? 'orbit' : 'look');
  camera.lookAt(controls.target);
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

async function goTo(id, { quick = false } = {}) {
  const v = byId[id];
  if (!v || busy) return;
  busy = true;
  controls.enabled = false;
  const smooth = current && current.exterior && v.exterior && !quick;
  if (smooth) {
    setDollhouse(!!v.dollhouse);
    const p0 = camera.position.clone(), t0 = controls.target.clone();
    const p1 = eyeFor(v), t1 = P(...v.target);
    await animate(1.6, (k) => {
      const e = ease(k);
      camera.position.lerpVectors(p0, p1, e);
      controls.target.lerpVectors(t0, t1, e);
    });
    setLimits(v);
    setMode('orbit');
  } else if (current && !quick) {
    await fade(0, 0.3);
    placeAt(v);
    await fade(baseExposure, 0.45);
  } else {
    placeAt(v);
  }
  current = v;
  busy = false;
  controls.enabled = mode === 'orbit';
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === id));
  $('#room-label').textContent = v.label;
}

// --- Modo "mirar": arrastrar gira la vista desde la posición actual
const UP = new THREE.Vector3(0, 1, 0);
const EYE = 1.45; // altura de ojos sobre el piso
function look(dx, dy) {
  const off = new THREE.Vector3().subVectors(controls.target, camera.position);
  const len = off.length();
  let yaw = Math.atan2(off.x, off.z), pitch = Math.asin(THREE.MathUtils.clamp(off.y / len, -1, 1));
  const k = MOBILE ? 0.006 : 0.0042; // radianes por píxel
  yaw += dx * k;   // arrastrar a la derecha: la escena se mueve con el dedo
  pitch = THREE.MathUtils.clamp(pitch + dy * k, -1.25, 1.25);
  off.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(len);
  controls.target.copy(camera.position).add(off);
}
function moveForward(d) {
  const dir = new THREE.Vector3().subVectors(controls.target, camera.position);
  dir.y = 0;
  if (dir.lengthSq() < 1e-6) return;
  dir.normalize().multiplyScalar(d);
  camera.position.add(dir);
  controls.target.add(dir);
}
const pointers = new Map();
let pinch = 0, dragged = 0;
const pinchDist = () => { const [a, b] = [...pointers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', (e) => {
  dragged = 0;
  if (mode !== 'look' || busy) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) pinch = pinchDist();
  dragged = 0;
  canvas.style.cursor = 'grabbing';
  stopTour();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons) dragged += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
  const p = pointers.get(e.pointerId);
  if (!p || mode !== 'look') return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1) look(dx, dy);
  else if (pointers.size === 2) { const d = pinchDist(); moveForward((d - pinch) * 0.01); pinch = d; }
});
const release = (e) => { pointers.delete(e.pointerId); if (mode === 'look') canvas.style.cursor = 'grab'; };
['pointercancel', 'lostpointercapture'].forEach((ev) => canvas.addEventListener(ev, release));
// Doble clic / doble toque detectado a mano (el evento dblclick no es fiable con captura de puntero ni en celular)
let lastTap = { t: 0, x: 0, y: 0 };
canvas.addEventListener('pointerup', (e) => {
  const wasDrag = dragged > 8;
  release(e);
  if (wasDrag || e.button > 0) return;
  const now = performance.now();
  if (now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
    lastTap.t = 0;
    stopTour();
    walkTo(e.clientX, e.clientY);
  } else lastTap = { t: now, x: e.clientX, y: e.clientY };
});
canvas.addEventListener('wheel', (e) => {
  if (mode !== 'look') return;
  e.preventDefault();
  moveForward(THREE.MathUtils.clamp(-e.deltaY * 0.0025, -0.5, 0.5));
}, { passive: false });

// Doble clic / doble toque: caminar hasta ese punto
const ray = new THREE.Raycaster();
const visible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
async function walkTo(clientX, clientY) {
  if (busy) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.intersectObject(scene, true).find((h) => visible(h.object) && !(h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5 && !h.object.material.isShadowMaterial));
  if (!hit) return;
  const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : UP;
  const inside = hit.point.x > -0.2 && hit.point.x < 15.2 && hit.point.z < 0.2 && hit.point.z > -15.2;
  let dest;
  if (n.y > 0.6) dest = new THREE.Vector3(hit.point.x, (inside ? FZ : hit.point.y) + EYE, hit.point.z);
  else {
    const back = new THREE.Vector3().subVectors(camera.position, hit.point).setY(0).normalize().multiplyScalar(0.7);
    dest = hit.point.clone().add(back);
    dest.y = (inside ? FZ : 0) + EYE;
  }
  busy = true;
  setDollhouse(false);
  const dir = new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize();
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  const t1 = dest.clone().addScaledVector(dir, 2);
  t1.y = dest.y - 0.15;
  if (mode === 'orbit') {
    // desde afuera: mirar hacia el punto elegido
    const toward = new THREE.Vector3().subVectors(dest, p0).setY(0).normalize();
    t1.copy(dest).addScaledVector(toward, 2); t1.y = dest.y - 0.15;
  }
  await animate(Math.min(1.8, 0.5 + p0.distanceTo(dest) * 0.12), (k) => {
    const e = ease(k);
    camera.position.lerpVectors(p0, dest, e);
    controls.target.lerpVectors(t0, t1, e);
  });
  busy = false;
  setMode('look');
  current = { id: 'libre', label: inside ? 'Caminando' : 'Afuera', exterior: false };
  document.querySelectorAll('[data-view]').forEach((b) => b.classList.remove('on'));
  $('#room-label').textContent = current.label;
}

// Teclado y pad en pantalla: caminar, girar, subir (Espacio) y bajar (Shift)
const walk = { f: 0, r: 0, turn: 0, u: 0, tilt: 0 };
// Flechas: ← → giran la cámara a los lados y ↑ ↓ la inclinan (mirar arriba / abajo), sin moverla de su sitio.
// W / S avanzan y retroceden; Espacio / Shift suben y bajan la cámara.
const keymap = { ArrowUp: ['tilt', 1], KeyW: ['f', 1], ArrowDown: ['tilt', -1], KeyS: ['f', -1],
  ArrowLeft: ['turn', 1], KeyA: ['r', -1], ArrowRight: ['turn', -1], KeyD: ['r', 1], KeyQ: ['turn', 1], KeyE: ['turn', -1],
  Space: ['u', 1], ShiftLeft: ['u', -1], ShiftRight: ['u', -1] };
window.addEventListener('keydown', (e) => { const k = keymap[e.code]; if (k && !e.repeat) { walk[k[0]] = k[1]; e.preventDefault(); } });
window.addEventListener('keyup', (e) => { const k = keymap[e.code]; if (k) { walk[k[0]] = 0; e.preventDefault(); } });
document.querySelectorAll('[data-walk]').forEach((b) => {
  const [axis, val] = b.dataset.walk.split(':');
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); walk[axis] = +val; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => (walk[axis] = 0)));
});
function applyWalk(dt) {
  if (!walk.f && !walk.r && !walk.turn && !walk.u && !walk.tilt) return;
  if (walk.tilt) {
    // inclinar: el objetivo gira hacia arriba o abajo alrededor de la cámara (la cámara no se mueve)
    const off = new THREE.Vector3().subVectors(controls.target, camera.position);
    const len = off.length();
    const yaw = Math.atan2(off.x, off.z);
    const pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(off.y / len, -1, 1)) + walk.tilt * 0.9 * dt, -1.25, 1.25);
    off.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(len);
    controls.target.copy(camera.position).add(off);
  }
  const ext = mode === 'orbit';
  if (walk.u) {
    const ny = Math.min(40, Math.max(0.5, camera.position.y + walk.u * (ext ? 4 : 1.2) * dt));
    controls.target.y += ny - camera.position.y;
    camera.position.y = ny;
  }
  if (walk.f || walk.r) {
    const dir = new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize();
    const right = new THREE.Vector3(-dir.z, 0, dir.x);
    const v = (ext ? 4.5 : 1.4) * dt;
    const move = dir.multiplyScalar(walk.f * v).add(right.multiplyScalar(walk.r * v));
    camera.position.add(move);
    controls.target.add(move);
  }
  if (walk.turn) {
    const off = new THREE.Vector3().subVectors(controls.target, camera.position).applyAxisAngle(UP, walk.turn * 1.1 * dt);
    controls.target.copy(camera.position).add(off);
  }
}

/* ---------- Recorrido y video ---------- */
let touring = false;
async function dwell(seconds, deg = 14) {
  const p0 = camera.position.clone(), t = controls.target.clone();
  const off = new THREE.Vector3().subVectors(p0, t);
  const dist = off.length();
  await animate(seconds, (k) => {
    if (!touring) return;
    const e = ease(k);
    const o = off.clone().applyAxisAngle(UP, THREE.MathUtils.degToRad(-deg * e * Math.min(1, 3.5 / dist)));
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
    // durante el recorrido la cámara gira alrededor del punto de interés
    const v = byId[id];
    const keepTarget = controls.target.clone();
    controls.target.copy(P(...v.target));
    await dwell(v.exterior ? 5 : 5.5, v.orbit ?? (v.exterior ? 14 : 7));
    if (!touring) controls.target.copy(keepTarget);
  }
  touring = false;
  document.body.classList.remove('touring');
}
function stopTour() { touring = false; }

async function recordVideo() {
  if (!('MediaRecorder' in window) || !canvas.captureStream) { alert('Este navegador no permite grabar video. Usa Chrome o Edge en computador.'); return; }
  const types = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t));
  fixedSize = [1920, 1080];
  resize();
  document.body.classList.add('recording');
  await goTo(TOUR[0], { quick: true });
  const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start(250);
  await runTour();
  rec.stop();
  await done;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(chunks, { type: mime }));
  a.download = `Casa_La_Pena_recorrido_${currentMood}.${mime.includes('mp4') ? 'mp4' : 'webm'}`;
  a.click();
  fixedSize = null;
  resize();
  document.body.classList.remove('recording');
}

function snapshot() {
  composer.render();
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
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
  b.onclick = () => { stopTour(); goTo(v.id); document.body.classList.remove('menu-open'); };
  chips.appendChild(b);
});
document.querySelectorAll('[data-mood]').forEach((b) => (b.onclick = () => applyMood(b.dataset.mood)));
$('#btn-techo').onclick = () => setDollhouse(house.layers.roof.visible);
$('#btn-tour').onclick = () => { document.body.classList.remove('menu-open'); touring ? stopTour() : runTour(); };
$('#btn-video').onclick = () => !touring && recordVideo();
$('#btn-foto').onclick = snapshot;
$('#btn-menu').onclick = () => document.body.classList.toggle('menu-open');
$('#btn-help').onclick = () => $('#help').classList.add('open');
$('#help').onclick = (e) => (e.target.id === 'help' || e.target.id === 'help-close') && $('#help').classList.remove('open');
window.addEventListener('keydown', (e) => e.code === 'Escape' && $('#help').classList.remove('open'));
document.querySelectorAll('.tabs [data-tab]').forEach((b) => (b.onclick = () => {
  document.body.dataset.tab = b.dataset.tab;
  document.body.classList.remove('menu-open');
  document.querySelectorAll('.tabs [data-tab]').forEach((x) => x.classList.toggle('on', x === b));
}));
if (params.get('noui') === '1') document.body.classList.add('noui');
initGallery($('#gallery'));

// Solo para pruebas automáticas (?debug=1)
if (params.get('debug') === '1') window.__debug = { camera, controls, getMode: () => mode, walkTo, scene, doors: DOORS, furniture: house.layers.furniture };

/* ---------- Carga ---------- */
THREE.DefaultLoadingManager.onProgress = (_u, loaded, total) => {
  $('#loader-bar').style.width = `${Math.round((loaded / total) * 100)}%`;
};
// Los muebles 3D cargan en segundo plano; al terminar se aplican sus luces
modelManager.onLoad = () => { applyMood(currentMood); window.__modelsReady = true; };
THREE.DefaultLoadingManager.onLoad = () => {
  document.body.classList.add('ready');
  setTimeout(() => (window.__ready = true), 400);
};

resize();
applyMood(currentMood);
goTo(params.get('view') || 'fachada', { quick: true });

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  applyWalk(dt);
  if (mode === 'orbit' && !busy) controls.update();
  else camera.lookAt(controls.target);
  // velas que titilan
  const t = clock.elapsedTime;
  allLamps().forEach((l, i) => { if (l.userData.flicker && l.visible) l.intensity = l.userData.base * MOODS[currentMood].lamps * (0.85 + 0.15 * Math.sin(t * 9 + i * 3) * Math.sin(t * 13 + i)); });
  composer.render();
});
