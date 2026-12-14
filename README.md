# Casa La Peña

Proyecto de vivienda campestre de una planta (15 × 15 m) en el Km 3.5 vía La Peña–Pacho.
Incluye el recorrido 3D web, el modelo SketchUp y la multimedia del proyecto (planos, renders y videos).

## Estructura

```
casa_la_peña/
├── modelo/                 Modelo SketchUp (.skp) con escenas por espacio
└── web/                    Página web (Vite + Three.js)
    ├── src/
    │   ├── house.js        La casa: muros, vanos, corredor, cubierta e interiorismo (medidas del plano)
    │   ├── materials.js    Materiales PBR con texturas reales
    │   ├── views.js        Puntos de vista y guion del recorrido / video
    │   ├── main.js         Render, luz (día / atardecer / noche), navegación, grabación de video
    │   └── gallery.js      Sección Multimedia
    ├── public/
    │   ├── media/          planos/, renders/, videos/  (la galería se arma sola)
    │   ├── textures/       Texturas CC0 de Poly Haven
    │   └── hdri/           Cielo HDRI CC0 de Poly Haven
    └── scripts/media-manifest.mjs
```

## Correr la página en el computador

```bash
cd web
npm install
npm run dev        # abre http://localhost:5173
```

## Cómo moverse (touchpad)

- Toca un espacio en la barra inferior (Sala, Cocina, Suite…) para ir directo.
- Mantén presionado el touchpad y arrastra para mirar alrededor; dos dedos para acercar o alejar.
- Flechas ▲ ▼ ⟲ ⟳ en pantalla (o el teclado / W A S D) para caminar.
- **Sin techo** muestra la distribución completa; **Día / Atardecer / Noche** cambia la luz.

## Videos y renders

- **▶ Recorrido**: paseo automático por la casa.
- **● Grabar video**: graba ese recorrido en 1080p y lo descarga (MP4 en Chrome / Edge).
- **Foto**: descarga una imagen de la vista actual.

Para publicar un archivo en la galería, cópialo en `web/public/media/planos`, `renders` o `videos`
y ejecuta `npm run media` (el build también lo hace). Los archivos deben pesar menos de 100 MB (límite de GitHub).

## Despliegue

Es un sitio estático: `npm run build` genera `web/dist/`, que sirve en GitHub Pages, Netlify,
Vercel o Cloudflare Pages (la configuración usa rutas relativas).

## Créditos

Texturas y HDRI: [Poly Haven](https://polyhaven.com) (CC0).
