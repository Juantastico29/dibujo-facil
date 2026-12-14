# PROMPT DEFINITIVO — Dibujo Fácil

Actúa como un ingeniero de software senior. Crea desde cero, completa y funcional, la aplicación web **Dibujo Fácil**: una app en español para aprender a dibujar sin saber dibujar, con lienzo estilo Paint, tutoriales guiados, animación cuadro a cuadro, editor de cómics por viñetas, escáner de dibujos a mano y proyectos por persona. Entrega archivos completos y ejecutables, sin recortes ni explicaciones vagas.

## Plataforma y arquitectura
- Web app estática sin backend, sin cuentas y sin internet: tres archivos (`index.html`, `style.css`, `script.js`) más la librería vendorizada `mp4-muxer.js`. Debe abrirse con doble clic y con un servidor local (`server.js` en Node, puerto 5173, sin cabecera de caché).
- La misma web se empaca para Windows con Electron + electron-builder (instalador NSIS con icono propio) y para Android con Capacitor 6 + Gradle (APK debug), copiando los archivos web a `www/` con un script `prepare-www.js`.
- Persistencia 100 % local con `localStorage` (funciona igual en navegador, PC y APK). Despliegue estático en Netlify (`netlify.toml`: compila con `node prepare-www.js`, publica `www/`) y repositorio en GitHub.

## Diseño (estilo cómic, fácil para principiantes)
- Papel crema `#fdf3d8` con puntitos de semitono (`radial-gradient`), bordes negros gruesos (3 px), sombras duras desplazadas (`6px 6px 0 #161616`), radios pequeños, botones que se hunden al pulsarlos.
- Colores de imprenta: azul `#2251C9`, amarillo `#FFCF3F`, rojo `#D62828`, tinta `#161616`. Titulares en mayúsculas con fuente de cartel (`"Arial Black", Impact`), resto del texto legible y grande.
- Pestañas de modo siempre visibles: **Aprender · Dibujar · Animar · Cómic**; cada modo muestra solo lo necesario. Pantalla de bienvenida la primera vez con 4 botones grandes que ejecutan la acción directamente. Botones táctiles grandes, icono + palabra, botón flotante de deshacer sobre el lienzo y barra de acciones fija abajo en móvil.

## Lienzo de dibujo
- Canvas lógico 900×600 con soporte DPR y tres capas: dibujo, guía punteada de tutorial/papel cebolla y vista previa de figuras. Pointer Events unificados para mouse, dedo y lápiz táctil, con eventos coalescidos para trazos suaves.
- **Zoom 50–400 %** con botones, Ctrl+rueda y Ctrl++/−/0; al ampliar se desplaza con barras y las coordenadas se adaptan (también al dibujar desplazado por el scroll).
- Herramientas: lápiz, borrador, línea, cuadrado, círculo, relleno (flood fill), bocadillo de diálogo con texto automático ajustado dentro de la burbuja, deshacer/rehacer (historial con snapshots, Ctrl+Z/Y), cuadrícula de ayuda y guardado PNG.
- **Tipos de trazo** para el lápiz: Mina fina (translúcida con grano), Lápiz normal (leve textura), Plumón (grueso y sólido), Pincel (ancho por velocidad) y Tinta/pluma (bajadas gruesas, subidas finas, halo húmedo), todos combinables con la presión del stylus.
- **Modos de entrada:** Automático/Mouse/Lápiz/Dedo. Lápiz: presión sensible con suavizado, anillo guía al pasar sin tocar, botón lateral = borrador y rechazo de palma (el lápiz manda sobre el dedo). Dedo: trazo desplazado hacia arriba ajustable (0–50 px). Un solo puntero activo.
- Color: paleta según estilo de cómic (16–18 tonos), botón "＋ Más colores" con 24 extra, fila de recientes y selector personalizado.

## Tutoriales de dibujo (core del producto)
- 7 lecciones en español muy simple: Formas básicas, Gato, Casa, Pez, Flor, Perro y Árbol. Cada paso muestra una **guía punteada azul** sobre el lienzo (figuras normalizadas 0–1: elipses, rectángulos, triángulos, líneas y caminos) que el usuario calca, con texto encouraging y un truco práctico.
- Panel con progreso, puntos de paso clicables, Anterior / "Ya lo dibujé" y celebración final con confetti. Las lecciones completadas se guardan **por perfil**.

## Animación cuadro a cuadro
- Capturar fotograma desde el lienzo, línea de tiempo con miniaturas (clic para editar, duplicar, borrar, reordenar), fondo vacío para el siguiente, **papel cebolla** (fotograma anterior/siguiente como fantasma regulable) y botón de ejemplo "pelota que rebota" (16 fotogramas generados).
- Reproductor modal con play/pause, paso a paso, velocidad 1–12 fps y bucle.
- Exportar video **MP4 estándar H.264 con arranque rápido** generado fotograma a fotograma con WebCodecs (`VideoEncoder` + `mp4-muxer`, moov al inicio), con respaldo a MediaRecorder (MP4/WebM) si el dispositivo no soporta WebCodecs. Exportar también lámina PNG de fotogramas.

## Cómic por viñetas (página real)
- Área de página vertical (aspecto 1/1.35) con **plantillas**: Splash (1), Clásico 2×2 (4), Doble impacto (3), Tira horizontal (3) y Manga irregular (6: grande arriba, reacciones al centro y tres abajo). Webtoon fuerza columna vertical continua.
- Cada viñeta se dibuja en el lienzo grande (clic en la viñeta para cargarla) y actúa como **marco recortable** (cover).
- **Estilos:** Manga (B/N, marcos finos, grises), Superhéroes americano (primarios, marcos gruesos, papel crema, título en caja amarilla), Franco-belga (pastel, línea clara, redondeado), Humor infantil (arcoíris, viñetas torcidas), Tira clásica (periódico B/N, marcos irregulares) y Webtoon vertical. El estilo cambia papel, bordes, tipografía del título, marco de la tira y la paleta de dibujo.
- **Forma por viñeta:** rectángulo, redondeada, óvalo e irregular (recorte diagonal manga). **Efecto por viñeta:** ninguno, líneas de velocidad de enfoque o semitono de puntos, con vista previa en la tira.
- Navegación Anterior/Siguiente con contador, copiar a la siguiente y vaciar viñeta. Exportar la **página completa PNG** (1240×1680) con título, canaletas, recorte por marco, forma, efecto y borde del estilo.

## Escáner de dibujos a mano
- Entrada por archivo/cámara (input `capture="environment"`), arrastrar sobre el lienzo o pegar con Ctrl+V.
- **Digitalización automática en un clic (y al cargar la foto):** enderezado por perfil de proyección (−12°…12° con refinado), niveles automáticos por percentiles, umbral óptimo de Otsu y recorte inteligente (centra y acerca el dibujo).
- Modos manuales: líneas transparentes (papel removido, bordes suaves; ideal para calcar/colorear), blanco y negro por umbral, y foto en color; controles de giro, encuadre, brillo, contraste y umbral. Aplicar al lienzo (deshacer posible) o descargar PNG. Todo el procesamiento en cliente con Canvas/ImageData.

## Proyectos y perfiles por persona
- Botón 📁 Proyectos: perfiles locales con nombre (crear/cambiar); cada perfil guarda sus **lecciones completadas** y sus **proyectos**.
- Proyectos con nombre, miniatura y fecha: crear, abrir (seguir con uno existente), renombrar y borrar. El proyecto activo se **autoguardada al dibujar** y se restaura al reabrir; cambiar de proyecto/perfil guarda primero lo que había. El cómic completo (viñetas en JPEG liviano, formas, efectos, estilo, título y viñeta activa) se guarda dentro del proyecto. Si `localStorage` se llena, degradar a JPEG y avisar.

## Guardado multiplataforma
- Web/Electron: descarga clásica del archivo. **APK:** como el WebView ignora `<a download>`, usar `@capacitor/filesystem` (escribir en DOCUMENTS) + `@capacitor/share` (menú del sistema para conservar el archivo), con respaldo a Web Share API. Detectar el entorno con `Capacitor.isNativePlatform()`.

## Criterios de aceptación
La app abre sin errores de consola, dibuja con los tres tipos de puntero, el zoom no descuadra las coordenadas, las 7 lecciones se completan con su guía, la animación se reproduce y exporta un MP4 que decodifica en cualquier reproductor, el cómic exporta una página completa, el escáner digitalifica solo, los proyectos/perfiles persisten tras recargar, y se puede compilar el instalador de Windows y el APK desde los scripts del proyecto.

Todo el texto de la interfaz en español, con tono amable y alentador para principiantes y niños.
