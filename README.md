# 🎨 Dibujo Fácil — Aprende a dibujar paso a paso

Por **JFMP Soluciones Digitales**.

Una página web estilo Paint, pero con **tutoriales guiados integrados** pensados para personas que nunca han dibujado. El proyecto son tres archivos (`index.html` + `style.css` + `script.js`, déjalos juntos en la misma carpeta): no requiere servidor, instalación ni internet.

## ▶️ Cómo abrirla

- **Opción rápida:** haz doble clic en `index.html` para abrirla en tu navegador.
- **Opción servidor local (recomendada para compartir):**
  ```bash
  npx serve .
  # luego abre http://localhost:3000
  ```

## 📚 Cómo funciona el aprendizaje

1. Elige una lección en el panel izquierdo (gato, casa, pez, flor, perrito, árbol o formas básicas).
2. En el lienzo aparece una **guía punteada azul suave** que debes calcar.
3. El panel del tutorial te explica cada paso con palabras simples y un truco práctico.
4. Pulsa **"Ya lo dibujé ➡️"** para avanzar; al final hay celebración 🎉 y puedes guardar tu dibujo como imagen PNG.

La guía se puede ocultar 👁️, hacer más suave (control "Guía suave") y hay una cuadrícula de ayuda 🔲 opcional.

## 🖍️ Herramientas de dibujo

| Herramienta | Qué hace |
|---|---|
| ✏️ Lápiz | Trazo libre (mouse, dedo o lápiz táctil) |
| 🖍️ Tipo de trazo | **Mina fina** (delgado, translúcido y con grano de grafito) · **Lápiz** normal con leve textura · **Plumón** (grueso, sólido y redondeado) · **Pincel** (ancho según velocidad: rápido = fino, lento = grueso) · **Tinta** 🖋️ (pluma: bajadas anchas, subidas finas, núcleo oscuro con halo húmedo). Se combinan con la presión del lápiz táctil y ajustan la vista previa de tamaño y el anillo guía |
| 🧽 Borrador | Borra pintando de blanco |
| ╱ Línea · ⬚ Cuadrado · ○ Círculo | Figuras con vista previa; opción "Rellenar figuras" |
| 🪣 Relleno | Colorea áreas cerradas con un toque |
| 💬 Bocadillo | Burbuja de diálogo con texto para cómics (ideal con viñetas) |
| 📏 Tamaño | Grosor del trazo (2–40 px) |
| 🎨 Colores | Paleta del estilo (16–18 tonos) + botón **＋ Más colores** (24 tonos extra: espectro, tierras y pieles) + fila de **recientes** + selector personalizado |
| ↩️ Deshacer / ↪️ Rehacer | Historial completo (también `Ctrl+Z` / `Ctrl+Y`) |
| 💾 Guardar | Descarga tu dibujo como PNG |
| 🔍 Zoom del lienzo | Botones ➖ / % / ➕ (50 %–800 %), **Ctrl+rueda** sobre el lienzo y `Ctrl +` / `Ctrl −` / `Ctrl+0`. Al ampliar, el lienzo se desplaza con las barras del marco para dibujar detalles finos (las coordenadas se adaptan automáticamente) · **🪟 Hoja flotante:** botón para sacar el lienzo en una ventana flotante sobre la app (arrastrable desde su barra, **pinza de dos dedos para acercar/alejar el dibujo (50–800%)**, doble clic para minimizar, ⛶ pantalla completa, ✕ para devolverla a su sitio), ideal para dibujar cómodo en el teléfono; se recuerda entre sesiones · **📄 Tamaño de hoja:** Actual (900×600), **Carta** 8.5×11″ (216×279 mm) y **Oficio** 8.5×13″ (216×330 mm), vertical u horizontal, con medidas exactas a 150 dpi y persistencia de la última elección; al cambiar de hoja el dibujo se conserva ajustado a la nueva; la hoja siempre muestra su borde y, con **📐 Márgenes**, la línea punteada del área útil (0,75″ reales en Carta/Oficio), que no sale en las descargas |

## 🎬 Animación cuadro a cuadro

Debajo del lienzo hay un pequeño estudio de animación:

1. Dibuja una escena y pulsa **📸 Capturar fotograma**.
2. Mueve solo un poquito algo (o pulsa **🆕 Lienzo para el siguiente**) y captura de nuevo. Repite.
3. Activa **🧅 Papel cebolla** para ver el fotograma anterior como fantasma y calcar el movimiento con precisión.
4. En la línea de tiempo puedes **clic en un fotograma para editarlo**, duplicarlo ⧉, borrarlo 🗑️ y reordenarlo ⬅️ ➡️.
5. Pulsa **▶ Reproducir animación** para verla en el reproductor (velocidad 1–12 fps, fotograma a fotograma ⏮ ⏭, en bucle 🔁).
6. Exporta tu película como **video `.mp4`** estándar (**H.264 con arranque rápido** generado fotograma a fotograma con WebCodecs + `mp4-muxer.js` — se reproduce en galerías, WhatsApp, VLC, etc.; si el dispositivo no soporta WebCodecs, se usa MediaRecorder MP4/WebM como respaldo) o como **lámina PNG** con todos los fotogramas.

El botón **✨ Ejemplo: pelota que rebota** genera una animación de demostración de 16 fotogramas para ver cómo funciona al instante.

## 💥 Cómic por viñetas

- **Plantillas de página real:** Clásico 2×2 · **Manga irregular** (grande arriba + reacciones + fila final) · Doble impacto · Tira horizontal · Splash. La tira se ve como una página vertical con las viñetas en su sitio y espacios entre ellas; al exportar se genera la página completa (1240×1680) con el arte **recortado por el marco** de cada viñeta (cover), como en un cómic impreso. Webtoon conserva su columna continua.
- **Selector de estilo** 🎌 Manga (blanco y negro, marcos finos, paleta de grises) · 🦸 Superhéroes americano (primarios saturados, marcos gruesos, papel crema) · 🇫🇷 Franco-belga (pastel, línea clara, marcos redondeados) · 🎈 Humor infantil (arcoíris, viñetas torcidas). El estilo cambia la paleta de dibujo al instante, el marco de la tira y el diseño de la página exportada (papel, bordes y tipografía del título). Se recuerda entre visitas. Incluye también **Tira clásica** (periódico blanco y negro, marcos irregulares de grosores variados) y **Webtoon vertical** (viñetas en una sola columna para leer deslizando en el celular; al exportar, una página larga y continua).
- **Viñetas mejoradas:**
  - **Formas por viñeta:** rectángulo, redondeada, óvalo o irregular tipo manga (recorte diagonal), con su marco correspondiente al exportar.
  - **Efectos por viñeta:** líneas de velocidad (de enfoque) o semitono de puntos, con vista previa en la tira y aplicados al exportar.
  - **Formato 1 grande** (viñeta splash a página casi completa), navegación **◀ Anterior / Siguiente ▶**, **copiar a la siguiente** y **vaciar viñeta**.
  - El cómic completo (viñetas, formas, efectos, estilo, título y viñeta activa) se **guarda dentro del proyecto activo** de cada perfil y se restaura al reabrirlo, en web, PC y APK.
- Cada viñeta se dibuja en el lienzo grande (clic en la viñeta para cargarla) y **se guarda sola** al terminar cada trazo; la viñeta activa se marca en naranja y lleva su número.
- **💬 Bocadillo:** arrastra sobre el lienzo para crear una burbuja de diálogo, escribe el texto y pulsa ✓ — el texto se ajusta solo dentro de la burbuja.
- Campo de título ("Mi cómic") que aparece encabezando la página.
- **✨ Ejemplo de cómic** precarga una historieta de 3 viñetas (el gato Mishi) para ver cómo funciona.
- **💾 Exportar mi cómic (.png)** descarga la página completa con bordes negros estilo historieta y el título.

## 🖐️ Modos de dibujo: mouse, lápiz táctil y dedo

Selector **"Modo de dibujo"** en la barra de herramientas (recomendado: **Automático** 🤖, que detecta el dispositivo real en cada trazo vía Pointer Events):

| Modo | Qué adapta |
|---|---|
| 🖱️ **Mouse** | Anillo guía con el tamaño exacto del trazo al pasar sobre el lienzo, trazo constante. |
| ✏️ **Lápiz táctil** | **Presión sensible** 🎚️ (suave = fino, fuerte = grueso, con suavizado), anillo guía también al pasar sin tocar (*hover*), **botón lateral del lápiz = borrador** momentáneo y **rechazo de palma** (un dedo apoyado mientras dibujas con el lápiz se ignora; el lápiz puede tomar el control sobre un trazo de dedo). |
| 👆 **Dedo** | El trazo se dibuja **desplazado hacia arriba** (0–50 px ajustables) para poder ver la punta sin que el dedo la tape. |

Extras para trazos suaves en los tres modos: eventos fusionados del dispositivo (*coalesced events*), un solo puntero activo a la vez y menú contextual desactivado sobre el lienzo (toques largos sin interrupción). El estado muestra el dispositivo detectado al dibujar ("✏️ Lápiz táctil · presión 🎚️").

## 👋 Fácil de usar (para quien nunca dibujó)

La app está pensada para abrirse y *hacer algo en menos de 10 segundos*, sin leer manuales:

- **Pantalla de bienvenida** la primera vez (y botón ❓ Ayuda siempre): 4 botones grandes — 🎓 Aprender (empieza directo la lección del gato), ✏️ Dibujar libre, 🎬 Animar (genera el ejemplo y lo reproduce) y 💥 Cómic (precarga el ejemplo).
- **Pestañas de modo** en la cabecera: cada modo muestra **solo lo necesario** (en ✏️ Dibujar desaparecen lecciones, animación y cómic; en 🎓 Aprender se ocultan animación/cómic) para no abrumar. El modo elegido se recuerda entre visitas.
- **Botones grandes** en toda la interfaz (herramientas, colores de 34 px, acciones de 12 px depadding), con icono + palabra, pensados para dedo, mouse y lápiz.
- **Cartel de bienvenida con acciones directas** (no solo texto): cada botón *hace* la actividad, no solo la explica.
- **Botón flotante ↩️** sobre la esquina del lienzo: deshacer siempre a mano, sin buscar en menús. En móvil, la barra de acciones (Deshacer/Rehacer/Cuadrícula/Borrar/Guardar) queda fija abajo al hacer scroll.
- **Lenguaje simple** en los botones de exportación ("Guardar como video" en vez de tecnicismos) y mensajes de ánimo en cada paso ("si te equivocas, no pasa nada").
- **Diseño estilo cómic:** bordes negros gruesos en todo, sombras duras desplazadas (efecto "viñeta"), fondo de papel crema con puntitos de semitono, colores de imprenta (azul, amarillo y rojo), titulares en mayúsculas con fuente de cartel, botones que se "hunden" al pulsarlos y un ¡POW! decorativo en la cabecera.

## 📷 Escanear dibujos a mano y digitalizarlos

Botón **📷 Escanear dibujo a mano** (también: arrastrar una imagen sobre el lienzo o pegarla con Ctrl+V; en el celular abre la cámara):

1. Eliges/fotografías tu dibujo en papel.
2. Lo **digitalizas en el navegador** con vista previa en vivo y tres modos:
   - ✏️ **Líneas transparentes** (por defecto): el papel se vuelve transparente y quedan solo las líneas con bordes suaves — ideal para calcar encima, **colorear con 🪣 Relleno**, animar o meter en una viñeta.
   - ⬛⬜ **Blanco y negro** con umbral ajustable (efecto escáner).
   - 🎨 **Foto en color** tal cual.
3. Ajustes: **giro** (−45° a 45°, para fotos torcidas), **tamaño/encuadre**, **brillo**, **contraste** y **umbral** de las líneas.
4. **✓ Usar en el lienzo** lo aplica sobre el dibujo actual (con historial: ↩️ Deshacer lo quita) o **💾 Descargar escaneo** guarda el resultado como PNG (transparente en modo líneas).

**✨ Digitalización automática (un clic):** al cargar la foto se ejecuta sola (y con el botón ✨ cuando quieras): **endereza** la imagen estimando el giro por proyección de filas, **recorta** el papel sobrante centrando y acercando el dibujo, **ajusta brillo/contraste** por percentiles y calcula el **umbral óptimo de Otsu**. Tú solo revisas el resultado y pulsas ✓.

Todo el procesamiento de imagen ocurre localmente en el navegador (canvas + píxeles): la foto nunca sale del dispositivo.

## 🛠️ Estructura técnica

- Tres archivos separados y fáciles de mantener: `index.html` (estructura), `style.css` (todos los estilos: base, modo fácil de uso, estilo cómic y estilos de cómic) y `script.js` (toda la lógica: lienzo, tutoriales, animación, cómics, escáner y modos de entrada). Publicable en cualquier hosting estático.
- Tres capas de canvas: dibujo, guía del tutorial y vista previa de figuras.
- Las guías de cada paso se definen con formas normalizadas (0–1); agregar una lección nueva es solo añadir un objeto al arreglo `LESSONS` en el script.
- Responsive: en móvil las lecciones se muestran en carrusel horizontal y el panel del tutorial debajo del lienzo.

## 📁 Proyectos por persona

Botón **📁 Proyectos** en la cabecera (funciona igual en web, PC y APK, todo en el `localStorage` del dispositivo, sin cuentas ni servidor):

- **👤 Perfiles:** crea un perfil por persona (＋ Nuevo perfil, o cámbialos con la lista). Cada perfil guarda **sus lecciones completadas** y **sus proyectos** por separado.
- **📂 Proyectos:** ＋ Nuevo proyecto (lienzo en blanco con nombre), abrir uno existente, renombrarlo o borrarlo. Cada proyecto guarda una miniatura y la fecha.
- El proyecto activo se **autoguardada solo al dibujar** y se restaura al reabrir la app; cambiar de perfil/proyecto guarda primero lo que tenías en curso. Si el espacio se llena, la app degrada el guardado a JPEG liviano y avisa. Los diálogos de renombrar/confirmar son **propios** (el `prompt()`/`confirm()` nativo no aparece en el WebView de Android) y el guardado en el APK usa el puente nativo disponible (`nativePromise`, proxy de Plugins o callback) con imagen optimizada si es muy grande, para que no falle por mensajes gigantes.

## 🚀 Publicar y compilar

El repositorio Git ya está inicializado y confirmado localmente (rama `main`). Para publicar en GitHub y Netlify solo falta tu cuenta (inicio de sesión interactivo):

### GitHub
- **Desde VS Code (recomendado):** `Ctrl+Shift+G` → **Publish to GitHub** e inicia sesión con tu cuenta.
- **Con GitHub CLI:** `winget install GitHub.cli` → `gh auth login` → `gh repo create dibujo-facil --public --source=. --push`

### Netlify
- **Arrastrar y soltar:** entra a [app.netlify.com/drop](https://app.netlify.com/drop) y arrastra la carpeta del proyecto (o la carpeta `www/` tras `npm run prepare-www`).
- **Desde GitHub:** conecta el repo en Netlify; `netlify.toml` ya viene listo (compila con `node prepare-www.js` y publica `www/`).

### 🖥️ Programa de escritorio (Windows .exe instalable)
```bash
npm install
npm run dist        # genera dist/Dibujo-Facil-Setup-1.0.0.exe (instalador NSIS)
```
En `dist/win-unpacked/` también queda la app sin instalar (`Dibujo Fácil.exe`). El instalador permite elegir carpeta y crea accesos en escritorio y menú Inicio.

### 📱 APK de Android (Capacitor)
```bash
npm install
npm run apk:debug   # genera android/app/build/outputs/apk/debug/app-debug.apk
```
Copia en la raíz: `DibujoFacil-debug.apk` (firmado con clave de depuración — instalable en cualquier Android activando "orígenes desconocidos"; para Play Store hace falta una clave de publicación propia y compilar en modo release). **Guardar en Android:** el WebView ignora las descargas web, así que la app guarda con los plugins nativos **Filesystem + Share** (`@capacitor/filesystem`, `@capacitor/share`: escribe el archivo y abre el menú del sistema para conservarlo en Galería/Descargas). Además, el lienzo se **autoguardada** en `localStorage` y se restaura al reabrir la app en web y APK.

## 💡 Ideas de mejora (futuras)

- Guardar el avance en `localStorage` para que el progreso persista entre visitas.
- Más lecciones (paisajes, animales, letras) y niveles.
- Modo "calcar desde foto" para practicar sobre cualquier imagen.
- Publicar gratis en Netlify, Vercel o GitHub Pages subiendo los tres archivos (`index.html`, `style.css`, `script.js`).
