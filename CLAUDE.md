# miketopus.com

Portafolio personal de Mike (miketopus), Product Designer en Bogotá.
También aloja la página de Wall Space (wall-space.html).

## Stack
- Sitio estático: HTML, CSS y JS vanilla. Sin frameworks ni build step.
- Componentes como Web Components en `js/components/` (`site-header`, `site-footer`, `footer-space`, `work-card`).
- Funciones serverless de Vercel en `api/`:
  - `api/dribbble.js` → shots de Dribbble (usa `DRIBBBLE_TOKEN`).
  - `api/unsplash.js` → fotos de Unsplash (usa `UNSPLASH_ACCESS_KEY`).
  - Los tokens viven solo en Vercel (Environment Variables). Nunca en el navegador ni en el repo.
- Datos estáticos en `data/` (ej. `shot-gallery.json`).

## Estructura
- Páginas: `index.html`, `work.html`, `single.html` (detalle de shot), `about.html`, `wall-space.html`, `ds.html`, `typ.html`.
- Estilos: `css/styles.css` (base y tokens), `css/about.css`, `css/coming-soon.css`, `css/footer-space.css`.
- Scripts: `js/` (animaciones, filtros de work, Dribbble, Unsplash).
- Assets: `assets/` (iconos en `assets/icons/`, logos, imágenes por página).

## Despliegue
- Hosting: Vercel, proyecto `miketopus-site`. Dominios: miketopus.com y www.miketopus.com.
- Rama de producción: `claude/mike-main`. Todo push ahí sale a producción.
- Trabaja siempre en una rama nueva y abre un PR. Vercel genera un preview por rama.
- Revisa el preview en desktop y mobile antes de hacer merge.

## Desarrollo local
- Servir la carpeta raíz como estático: `python3 -m http.server 8080` y abrir http://localhost:8080/index.html
- Las rutas `/api/*` solo funcionan con `vercel dev` (necesita las variables de entorno).

## Diseño
- Tokens en `:root` de `css/styles.css`: `--bg-*`, `--text-*`, `--radius-*`, `--font-head`, `--font-mono`.
  Usa siempre tokens, no colores ni tamaños sueltos.
- Tipografías: Archivo Black (títulos) + IBM Plex Mono (texto).
- Estética: fondo oscuro, acentos azul y morado, guiños retro gamer (Space Invaders).
- Tono del copy: casual, cálido, títulos en minúscula.
- Convención de nombres: descriptivo funcional (`button-primary`, `card-elevated`).
  Prefijos por marca: `mk-` (miketopus) y `ws-` (Wall Space).
- Mobile first y accesibilidad WCAG AA (contraste, foco visible, `alt` en imágenes, `prefers-reduced-motion`).

## Reglas
- Commits cortos y descriptivos en español.
- No subir archivos pesados (.blend, PSD, videos sin comprimir). Imágenes en WebP o JPG optimizado, idealmente menos de 300 KB.
- No agregar dependencias ni frameworks sin preguntar.
- Repo público: no incluir secretos, precios ni información privada.
- En textos para Mike: español, sin guiones largos.
