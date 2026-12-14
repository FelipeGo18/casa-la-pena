// Sección Multimedia: lee public/media/manifest.json (generado por `npm run media`)
// y permite previsualizar archivos locales arrastrándolos.
const BASE = import.meta.env.BASE_URL;
const SECTIONS = [
  { key: 'planos', title: 'Planos' },
  { key: 'renders', title: 'Renders e imágenes' },
  { key: 'videos', title: 'Videos' },
  { key: 'modelos', title: 'Modelos 3D' },
];
const isImg = (f) => /\.(png|jpe?g|webp|svg|gif)$/i.test(f);
const isVid = (f) => /\.(mp4|webm|mov)$/i.test(f);

export async function initGallery(root) {
  let manifest = {};
  try {
    manifest = await (await fetch(`${BASE}media/manifest.json`, { cache: 'no-store' })).json();
  } catch { /* sin manifest todavía */ }

  root.innerHTML = `
    <header class="g-head">
      <h2>Multimedia</h2>
      <p>Planos, renders, videos y modelos del proyecto.</p>
    </header>
    <div class="g-sections"></div>
    <section class="g-upload">
      <h3>Agregar archivos</h3>
      <label class="drop" tabindex="0">
        <input type="file" multiple accept="image/*,video/*,.svg,.pdf,.skp" hidden />
        <strong>Arrastra aquí</strong> o haz clic para elegir planos, renders o videos
        <small>Vista previa local. Para publicarlos, guárdalos en <code>web/public/media/&lt;carpeta&gt;/</code> y ejecuta <code>npm run media</code>.</small>
      </label>
      <div class="g-grid local"></div>
    </section>
    <div class="lightbox" hidden></div>`;

  const sections = root.querySelector('.g-sections');
  SECTIONS.forEach(({ key, title }) => {
    const items = manifest[key] || [];
    if (!items.length) return;
    const sec = document.createElement('section');
    sec.innerHTML = `<h3>${title} <span>${items.length}</span></h3><div class="g-grid"></div>`;
    const grid = sec.querySelector('.g-grid');
    items.forEach((it) => grid.appendChild(card(`${BASE}media/${key}/${it.file}`, it.title, it.file, it.size)));
    sections.appendChild(sec);
  });

  // Vista previa local (no sube nada a internet)
  const drop = root.querySelector('.drop');
  const input = drop.querySelector('input');
  const local = root.querySelector('.g-grid.local');
  const addFiles = (files) => [...files].forEach((f) => local.appendChild(card(URL.createObjectURL(f), f.name, f.name, f.size)));
  input.onchange = () => addFiles(input.files);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); };

  // Visor a pantalla completa: botón Volver, ✕, tecla Esc y botón atrás del navegador / celular
  const lb = root.querySelector('.lightbox');
  document.body.appendChild(lb); // fuera de la galería, para quedar encima de la barra superior
  function close(fromHistory = false) {
    if (lb.hidden) return;
    lb.hidden = true;
    lb.innerHTML = '';
    if (!fromHistory && history.state && history.state.visor) history.back();
  }
  function open(url, file, title) {
    lb.innerHTML = `
      <div class="lb-bar">
        <button class="lb-back" type="button">← Volver</button>
        <span class="lb-title">${title}</span>
        <button class="lb-close" type="button" aria-label="Cerrar">✕</button>
      </div>
      <div class="lb-media">${isVid(file) ? `<video src="${url}" controls autoplay playsinline></video>` : `<img src="${url}" alt="${title}" />`}</div>`;
    lb.hidden = false;
    history.pushState({ visor: true }, '');
    lb.querySelector('.lb-back').onclick = () => close();
    lb.querySelector('.lb-close').onclick = () => close();
  }
  // solo el fondo cierra; tocar la imagen o los controles del video no
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target.classList.contains('lb-media')) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  window.addEventListener('popstate', () => close(true));
  function card(url, title, file, size) {
    const el = document.createElement('figure');
    el.className = 'g-card';
    const mb = size ? `${(size / 1048576).toFixed(1)} MB` : '';
    let media;
    if (isImg(file)) media = `<img src="${url}" alt="${title}" loading="lazy" />`;
    else if (isVid(file)) media = `<video src="${url}#t=2" muted preload="metadata"></video><span class="play">▶</span>`;
    else media = `<div class="file">${file.split('.').pop().toUpperCase()}</div>`;
    el.innerHTML = `<div class="thumb">${media}</div><figcaption>${title}<small>${mb}</small></figcaption>`;
    el.onclick = () => (isImg(file) || isVid(file) ? open(url, file, title) : window.open(url, '_blank'));
    return el;
  }
}
