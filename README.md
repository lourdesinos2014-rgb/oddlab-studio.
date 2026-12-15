# oddlab-studio.
# ODDLAB® Animation Studio

Estudio 3D interactivo (Three.js + WebGL, ES Modules). Sin backend, sin API keys.

## Estructura
- `index.html`, `css/style.css`: interfaz táctil 9:16.
- `js/main.js`: renderer, bucle y orquestación.
- `js/episode.js`: guion del Ep.01 por tiempos (escenas, posiciones, acciones, diálogos, efectos, cámara).
- `js/camera.js`: cámara con keyframes Hermite y seguimiento de personajes.
- `js/models/`: `workshop.js` (taller), `printer.js` (Ender 3), `gear.js` (engranaje único).
- `js/characters/`: `rig.js` (esqueleto y acciones), `human.js`, `robot.js`.
- `js/effects.js`: partículas deterministas y holograma CAD/slicer.
- `js/audio.js`: música, efectos y voces (WebAudio + voces del navegador).
- `js/editor.js`: controles. `js/export.js`: grabación 9:16.

## Publicar en GitHub Pages desde el iPhone
1. En github.com (Safari, "Sitio de escritorio") abrí tu repo > Add file > Upload files.
2. Subí TODOS los archivos respetando carpetas (incluido `.nojekyll`). Para reemplazar, usá los mismos nombres.
3. Settings > Pages > Source: Deploy from branch > main / root.
4. Abrí `https://TU_USUARIO.github.io/TU_REPO/`.

## Dependencia
Three.js 0.160.0 se carga desde unpkg (import map en `index.html`). Requiere internet y Safari 16.4+.
