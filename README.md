# Casa La Peña

Proyecto de vivienda campestre de una planta (15 × 15 m) en el Km 3.5 vía La Peña–Pacho.
Incluye el recorrido 3D web, el modelo SketchUp y la multimedia del proyecto (planos, renders y videos).

## Estructura

```
casa_la_peña/
├── modelo/                 Modelo SketchUp (.skp) con escenas por espacio
└── web/                    Página web (Vite + Three.js)
    ├── src/
    │   ├── house.js        La casa: muros, vanos, corredor y cubierta (medidas del plano)
    │   ├── interiors.js    Mobiliario por espacio (cada uno con su estilo)
    │   ├── decor.js        Cuadros, cortinas, plantas, lámparas, cerámicas, hamaca
    │   ├── models.js       Carga de muebles 3D reales (glTF) en segundo plano
    │   ├── materials.js    Materiales PBR con texturas reales
    │   ├── views.js        Puntos de vista y guion del recorrido / video
    │   ├── main.js         Render, luz (día / atardecer / noche), navegación, grabación de video
    │   └── gallery.js      Sección Multimedia
    ├── public/
    │   ├── media/          planos/, renders/, videos/  (la galería se arma sola)
    │   ├── models/         Muebles y objetos 3D CC0 de Poly Haven (glTF)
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

## Cómo moverse

Funciona en computador (mouse o touchpad) y en celular.

- **Ir a un espacio:** toca su nombre en la barra inferior (Sala, Cocina, Suite…).
- **Mirar alrededor (adentro):** arrastra; giras la cabeza sin moverte, como en Street View. Sin inercia.
- **Caminar hasta un punto:** doble clic o doble toque en el piso o en un mueble.
- **Avanzar / retroceder:** rueda del mouse, dos dedos en el touchpad o pellizco en el celular.
- **Flechas:** ← → miran a los lados y ↑ ↓ miran arriba y abajo; la cámara no se mueve de su sitio.
- **Caminar con teclado:** W / S avanzan y retroceden · Espacio / Shift suben y bajan la cámara.
- **Pantalla:** ▲ ▼ miran arriba y abajo · ⟲ ⟳ miran a los lados.
- **Afuera** (Fachada, Aérea, Maqueta): arrastrar gira alrededor de la casa.
- **Sin techo** muestra la distribución; **Día / Atardecer / Noche** cambia la luz.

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

Texturas, HDRI y modelos 3D (sillas, butacas, mesas, mueble de TV, mecedoras, lámparas,
jarrones, plantas): [Poly Haven](https://polyhaven.com) (CC0).

## Verificación de puertas

Ningún mueble debe invadir el paso de una puerta: `house.js` registra cada puerta en `DOORS`
y con `?debug=1` se puede revisar que la zona de 70 cm a cada lado esté libre.
