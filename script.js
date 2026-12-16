/* Dibujo Fácil — lógica de la app (antes dentro de index.html) */
"use strict";
/* ============================================================
   DIBUJO FÁCIL — app con tutoriales guiados paso a paso
   ============================================================ */
let W = 900, H = 600;                 // tamaño lógico del lienzo (lo cambia el selector de hoja)
const DPR = Math.min(window.devicePixelRatio || 1, 2);

const drawCanvas   = document.getElementById('drawCanvas');
const guideCanvas  = document.getElementById('guideCanvas');
const previewCanvas= document.getElementById('previewCanvas');
const dctx  = drawCanvas.getContext('2d');
const gctx  = guideCanvas.getContext('2d');
const pctx  = previewCanvas.getContext('2d');

[drawCanvas, guideCanvas, previewCanvas].forEach(c => { c.width = W * DPR; c.height = H * DPR; });
[dctx, gctx, pctx].forEach(ctx => ctx.setTransform(DPR, 0, 0, DPR, 0, 0));

function clearWhite(ctx){ ctx.save(); ctx.setTransform(DPR,0,0,DPR,0,0); ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,W,H); ctx.restore(); }
clearWhite(dctx);

/* ---------- Estado ---------- */
let tool = 'brush';
let currentColor = '#232946';
let brushSize = 6;
let fillShapes = false;
let showGrid = false;
let guideVisible = true;
let guideAlpha = 0.60;
let currentLesson = null;   // objeto lección
let currentStep = 0;
let completedLessons = new Set();
let isDrawing = false;
let lastPos = null;
let startPos = null;

/* ---------- Historial (deshacer / rehacer) ---------- */
let undoStack = [], redoStack = [];
const btnUndo = document.getElementById('btnUndo');
const btnRedo = document.getElementById('btnRedo');

function pushHistory(){
  undoStack.push(drawCanvas.toDataURL());
  if (undoStack.length > 40) undoStack.shift();
  redoStack = [];
  updateHistoryButtons();
}
function restoreSnapshot(dataUrl){
  const img = new Image();
  img.onload = () => { dctx.save(); dctx.setTransform(1,0,0,1,0,0); dctx.clearRect(0,0,drawCanvas.width,drawCanvas.height); dctx.drawImage(img,0,0); dctx.restore(); syncActivePanel(); };
  img.src = dataUrl;
}
function updateHistoryButtons(){
  btnUndo.disabled = undoStack.length === 0;
  btnRedo.disabled = redoStack.length === 0;
  if (btnUndoFloatEl) btnUndoFloatEl.disabled = btnUndo.disabled;
}
function undo(){
  if (!undoStack.length) return;
  redoStack.push(drawCanvas.toDataURL());
  restoreSnapshot(undoStack.pop());
  updateHistoryButtons();
}
function redo(){
  if (!redoStack.length) return;
  undoStack.push(drawCanvas.toDataURL());
  restoreSnapshot(redoStack.pop());
  updateHistoryButtons();
}
btnUndo.addEventListener('click', undo);
btnRedo.addEventListener('click', redo);
window.addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return; // escribiendo texto (bocadillos/título)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z'){ e.preventDefault(); e.shiftKey ? redo() : undo(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y'){ e.preventDefault(); redo(); }
});

/* ---------- Herramientas ---------- */
document.querySelectorAll('#toolRow .tool-btn').forEach(btn => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});
function setTool(t){
  tool = t;
  document.querySelectorAll('#toolRow .tool-btn').forEach(b => b.classList.toggle('selected', b.dataset.tool === t));
  drawCanvas.style.cursor = (t === 'fill') ? 'pointer' : 'crosshair';
}
document.getElementById('chkFillShape').addEventListener('change', e => fillShapes = e.target.checked);

/* ---------- Tamaño ---------- */
const sizeRange = document.getElementById('sizeRange');
const sizeDot = document.getElementById('sizeDot');
const sizeVal = document.getElementById('sizeVal');
sizeRange.addEventListener('input', () => {
  brushSize = +sizeRange.value;
  const d = Math.max(3, Math.min(32, brushSize * 0.9));
  sizeDot.style.width = d + 'px'; sizeDot.style.height = d + 'px';
  sizeVal.textContent = brushSize + ' px';
});

/* ---------- Colores ---------- */
const PALETTE = ['#232946','#ffffff','#ef4444','#f97316','#facc15','#22c55e','#06b6d4','#3b82f6','#7c5cff','#ec4899','#92400e','#78716c','#fda4af','#86efac','#93c5fd','#c4b5fd'];
const paletteEl = document.getElementById('palette');
/* Reconstruible: cada estilo de cómic trae su propia paleta */
function buildPalette(colors){
  paletteEl.innerHTML = '';
  colors.forEach(hex => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'swatch' + (hex.toLowerCase() === currentColor.toLowerCase() ? ' selected' : '');
    b.style.background = hex; b.title = hex; b.setAttribute('aria-label', 'Color ' + hex);
    b.addEventListener('click', () => { setColor(hex); addRecentColor(hex); });
    paletteEl.appendChild(b);
  });
}
buildPalette(PALETTE);

/* Paleta ampliada: 24 tonos extra (espectro completo, tierras y pieles) */
const EXTRA_COLORS = ['#ef476f','#ff6b6b','#ff8c42','#ffd23f','#f9dc5c','#a3e635','#4ade80','#2dd4bf','#22d3ee','#38bdf8','#818cf8','#a78bfa','#e879f9','#f472b6','#b45309','#92400e','#78350f','#d6a419','#a16207','#365314','#14532d','#1e3a5f','#581c87','#500724'];
const extraPaletteEl = document.getElementById('extraPalette');
EXTRA_COLORS.forEach(hex => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'swatch';
  b.style.background = hex; b.title = hex; b.setAttribute('aria-label', 'Color ' + hex);
  b.addEventListener('click', () => { setColor(hex); addRecentColor(hex); });
  extraPaletteEl.appendChild(b);
});
const btnMoreColors = document.getElementById('btnMoreColors');
btnMoreColors.addEventListener('click', () => {
  extraPaletteEl.hidden = !extraPaletteEl.hidden;
  btnMoreColors.textContent = extraPaletteEl.hidden ? '＋ Más colores' : '− Menos colores';
});

/* Colores recientes: los últimos que elegiste, siempre a mano */
let recentColors = [];
const recentRowEl = document.getElementById('recentRow');
const recentPaletteEl = document.getElementById('recentPalette');
function addRecentColor(hex){
  const c = hex.toLowerCase();
  recentColors = [c, ...recentColors.filter(x => x !== c)].slice(0, 8);
  recentPaletteEl.innerHTML = '';
  recentColors.forEach(h => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'swatch recent-swatch';
    b.style.background = h; b.title = h; b.setAttribute('aria-label', 'Color reciente ' + h);
    b.addEventListener('click', () => { setColor(h); addRecentColor(h); });
    recentPaletteEl.appendChild(b);
  });
  recentRowEl.hidden = recentColors.length === 0;
}
function setColor(hex){
  currentColor = hex;
  document.getElementById('customColor').value = hex;
  document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('selected', s.title.toLowerCase() === hex.toLowerCase()));
  sizeDot.style.background = (tool === 'eraser') ? '#ffffff' : hex;
}
document.getElementById('customColor').addEventListener('input', e => setColor(e.target.value));
document.getElementById('customColor').addEventListener('change', e => addRecentColor(e.target.value));

/* ---------- Coordenadas ---------- */
function getPos(e){
  const rect = drawCanvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height)
  };
}

/* ---------- Dibujo a mano alzada ---------- */
function strokeLine(ctx, from, to, color, size){
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = size;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  ctx.restore();
}

/* ---------- Figuras (vista previa + confirmar) ---------- */
function drawShape(ctx, shapeTool, a, b){
  ctx.save();
  ctx.strokeStyle = currentColor; ctx.lineWidth = brushSize;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (shapeTool === 'bubble'){
    // Bocadillo de diálogo: óvalo blanco con línea de color + colita triangular
    const col = (currentColor === '#ffffff') ? '#232946' : currentColor;
    const x1 = Math.min(a.x,b.x), x2 = Math.max(a.x,b.x);
    const y1 = Math.min(a.y,b.y), y2 = Math.max(a.y,b.y);
    const cx = (x1+x2)/2, cy = (y1+y2)/2;
    const rx = Math.max(34,(x2-x1)/2), ry = Math.max(26,(y2-y1)/2);
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(4, brushSize);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    const px1 = cx - rx*0.30, px2 = cx + rx*0.04;
    const py  = cy + ry*0.80;
    const tipX = cx - rx*0.48, tipY = Math.min(H - 8, cy + ry + 38);
    ctx.beginPath();
    ctx.moveTo(px1, py); ctx.lineTo(tipX, tipY); ctx.lineTo(px2, Math.min(py, cy + ry*0.92));
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px1, py); ctx.lineTo(tipX, tipY); ctx.lineTo(px2, Math.min(py, cy + ry*0.92));
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (fillShapes){ ctx.fillStyle = currentColor; }
  ctx.beginPath();
  if (shapeTool === 'line'){
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  } else if (shapeTool === 'rect'){
    const x = Math.min(a.x,b.x), y = Math.min(a.y,b.y), w = Math.abs(b.x-a.x), h = Math.abs(b.y-a.y);
    ctx.rect(x, y, w, h);
  } else if (shapeTool === 'circle'){
    const rx = Math.abs(b.x-a.x)/2, ry = Math.abs(b.y-a.y)/2;
    ctx.ellipse((a.x+b.x)/2, (a.y+b.y)/2, rx, ry, 0, 0, Math.PI*2);
  }
  if (fillShapes && shapeTool !== 'line') ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/* ---------- Relleno (bucket) ---------- */
function hexToRgb(hex){
  const h = hex.replace('#','');
  return [parseInt(h.substr(0,2),16), parseInt(h.substr(2,2),16), parseInt(h.substr(4,2),16)];
}
function floodFill(logicalX, logicalY, fillHex){
  const sx = Math.floor(logicalX * DPR), sy = Math.floor(logicalY * DPR);
  const wpx = drawCanvas.width, hpx = drawCanvas.height;
  if (sx < 0 || sy < 0 || sx >= wpx || sy >= hpx) return;
  const img = dctx.getImageData(0,0,wpx,hpx);
  const data = img.data;
  const idx0 = (sy*wpx + sx) * 4;
  const tr = data[idx0], tg = data[idx0+1], tb = data[idx0+2], ta = data[idx0+3];
  const [fr,fg,fb] = hexToRgb(fillHex);
  if (tr===fr && tg===fg && tb===fb && ta===255) return;
  const tol = 40;
  const match = i => Math.abs(data[i]-tr)<=tol && Math.abs(data[i+1]-tg)<=tol && Math.abs(data[i+2]-tb)<=tol && Math.abs(data[i+3]-ta)<=28;
  const stack = [[sx,sy]];
  while (stack.length){
    const [x,y] = stack.pop();
    let i = (y*wpx + x)*4;
    if (!match(i)) continue;
    // ir a la izquierda
    let nx = x;
    while (nx >= 0 && match((y*wpx+nx)*4)) nx--;
    nx++;
    let up = false, down = false;
    while (nx < wpx && match((y*wpx+nx)*4)){
      i = (y*wpx+nx)*4;
      data[i]=fr; data[i+1]=fg; data[i+2]=fb; data[i+3]=255;
      if (y > 0){ if (match(((y-1)*wpx+nx)*4)){ if(!up){ stack.push([nx,y-1]); up=true; } } else up=false; }
      if (y < hpx-1){ if (match(((y+1)*wpx+nx)*4)){ if(!down){ stack.push([nx,y+1]); down=true; } } else down=false; }
      nx++;
    }
  }
  dctx.putImageData(img,0,0);
}

/* ---------- Eventos del lienzo ---------- */
drawCanvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  /* Un solo puntero a la vez. El lápiz táctil manda sobre el dedo:
     si la palma toca mientras dibujas con el lápiz, se ignora (rechazo de palma). */
  if (isDrawing && e.pointerId !== activePointerId){
    if (e.pointerType === 'pen' && activePointerType === 'touch'){
      activePointerId = e.pointerId; activePointerType = e.pointerType;
      startPos = adjustedPos(e); lastPos = startPos; lastWidth = null;
      noteInputDevice(e);
    }
    return;
  }
  try { drawCanvas.setPointerCapture(e.pointerId); } catch(_){ /* punteros sintéticos */ }
  activePointerId = e.pointerId; activePointerType = e.pointerType;
  noteInputDevice(e);
  const pos = getPos(e);
  if (tool === 'fill'){
    pushHistory(); floodFill(pos.x, pos.y, currentColor); syncActivePanel();
    activePointerId = null; activePointerType = null;
    return;
  }
  const effTool = effectiveTool(e);
  const adj = adjustedPos(e, pos);
  isDrawing = true; lastPos = adj; startPos = adj;
  lastWidth = effWidth(e, effTool);
  updateBrushCursor(e, pos, effTool);
  if (effTool === 'brush' || effTool === 'eraser'){
    pushHistory();
    drawInitialDot(adj, effTool, lastWidth); // punto inicial (para toques sin arrastrar)
  }
});
drawCanvas.addEventListener('pointermove', e => {
  noteInputDevice(e);
  updateBrushCursor(e); // anillo guía (mouse/lápiz, también al pasar sin tocar)
  if (!isDrawing) return;
  if (e.pointerId !== activePointerId) return; // otro dedo/palma: ignorar
  const effTool = effectiveTool(e);
  // Eventos fusionados del dispositivo: trazos más suaves en lápiz/mouse de alta frecuencia
  const evs = (typeof e.getCoalescedEvents === 'function' && e.getCoalescedEvents().length)
    ? e.getCoalescedEvents() : [e];
  for (const ev of evs){
    const pos = adjustedPos(ev);
    if (effTool === 'brush' || effTool === 'eraser'){
      const dist = Math.hypot(pos.x - lastPos.x, pos.y - lastPos.y);
      const w = effWidth(ev, effTool, dist, pos.y - lastPos.y); lastWidth = w;
      drawBrushSegment(lastPos, pos, w, effTool === 'eraser' ? '#ffffff' : currentColor, effTool);
      lastPos = pos;
    } else if (effTool === 'line' || effTool === 'rect' || effTool === 'circle' || effTool === 'bubble'){
      pctx.save(); pctx.setTransform(DPR,0,0,DPR,0,0); pctx.clearRect(0,0,W,H); pctx.restore();
      drawShape(pctx, effTool, startPos, pos);
    }
  }
});
function endPointer(e){
  if (!isDrawing) return;
  if (e && activePointerId !== null && e.pointerId !== activePointerId) return;
  isDrawing = false;
  if (tool === 'line' || tool === 'rect' || tool === 'circle' || tool === 'bubble'){
    const pos = adjustedPos(e);
    pushHistory();
    drawShape(dctx, tool, startPos, pos);
    pctx.save(); pctx.setTransform(DPR,0,0,DPR,0,0); pctx.clearRect(0,0,W,H); pctx.restore();
    if (tool === 'bubble') openBubbleTextEntry(startPos, pos);
  }
  syncActivePanel();
  lastPos = null; startPos = null; lastWidth = null;
  activePointerId = null; activePointerType = null;
  if (e) updateBrushCursor(e);
}
drawCanvas.addEventListener('pointerup', endPointer);
drawCanvas.addEventListener('pointercancel', endPointer);

/* ---------- Acciones del lienzo ---------- */
document.getElementById('btnClear').addEventListener('click', async () => {
  if (!await appConfirm('¿Borrar todo el dibujo?', 'Puedes deshacerlo con ↩️ Deshacer.', 'Sí, borrar todo')) return;
  pushHistory(); clearWhite(dctx); syncActivePanel(); scheduleAutosave();
  toast('🗑️ Lienzo limpio. ¡A dibujar de nuevo!');
});
const btnGrid = document.getElementById('btnGrid');
btnGrid.addEventListener('click', () => {
  showGrid = !showGrid;
  btnGrid.textContent = '🔲 Cuadrícula: ' + (showGrid ? 'ON' : 'OFF');
  renderGuideLayer();
});

/* ---------- Guardar ---------- */
/* En el navegador (y en Electron) la descarga clásica funciona, pero en el
   APK el WebView ignora <a download>: allí se usa el puente nativo de
   Capacitor (Filesystem para escribir el archivo + Share para guardarlo
   en Galería/Descargas u otra app). */
function isNativeApp(){
  try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  catch(_){ return false; }
}
function downloadAsset(source, filename){
  const doAnchor = url => {
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
  };
  if (!isNativeApp()){
    if (typeof source === 'string') doAnchor(source);
    else { const url = URL.createObjectURL(source); doAnchor(url); setTimeout(() => URL.revokeObjectURL(url), 4000); }
    return;
  }
  const toDataUrl = src => new Promise((res, rej) => {
    if (typeof src === 'string') return res(src);
    const fr = new FileReader();
    fr.onload = () => res(fr.result); fr.onerror = rej;
    fr.readAsDataURL(src);
  });
  toDataUrl(source).then(async dataUrl => {
    try {
      const optimized = await optimizeNativeDataUrl(dataUrl);
      const written = await capNativeCall('Filesystem', 'writeFile',
        { path: filename, data: optimized, directory: 'DOCUMENTS' });
      toast('💾 ¡Dibujo guardado! Elige dónde conservarlo:');
      try {
        await capNativeCall('Share', 'share',
          { title: 'Dibujo Fácil', files: [written.uri], dialogTitle: 'Guardar mi dibujo' });
      } catch(_){ /* el usuario cerró el menú: el archivo ya quedó guardado */ }
    } catch (err) {
      console.error('Error guardando en la app:', err);
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], filename, { type: blob.type || 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })){
          await navigator.share({ files: [file], title: 'Dibujo Fácil' });
          return;
        }
      } catch(_){}
      doAnchor(dataUrl);
    }
  }).catch(err => { console.error(err); if (typeof source === 'string') doAnchor(source); });
}

/* Autoguardado del lienzo: al reabrir la app (¡y el APK!) tu dibujo sigue ahí */
let autosaveTimer = null;
function scheduleAutosave(){
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    saveCurrentProject(true); // dentro del proyecto activo de tu perfil (sin duplicar en la clave vieja)
  }, 500);
}
function restoreAutosavedDrawing(){
  let saved = null;
  try {
    const prof = currentProfileData();
    const pr = prof && prof.projects.find(p => p.id === prof.activeProjectId);
    saved = (pr && pr.canvas) ? pr.canvas : localStorage.getItem('dibujoFacilLienzo');
  } catch(_){}
  if (!saved) return;
  const img = new Image();
  img.onload = () => {
    try {
      dctx.save(); dctx.setTransform(1,0,0,1,0,0);
      dctx.clearRect(0,0,drawCanvas.width, drawCanvas.height);
      dctx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
      dctx.restore();
    } catch(_){}
  };
  img.src = saved;
}
drawCanvas.addEventListener('pointerup', scheduleAutosave);
drawCanvas.addEventListener('pointerdown', e => { if (tool === 'fill') scheduleAutosave(); });
btnUndo.addEventListener('click', scheduleAutosave);
btnRedo.addEventListener('click', scheduleAutosave);
document.getElementById('btnClear').addEventListener('click', scheduleAutosave);
document.getElementById('btnBubbleOk').addEventListener('click', scheduleAutosave);
document.getElementById('btnScanApply').addEventListener('click', scheduleAutosave);

function saveDrawing(){
  const name = currentLesson ? currentLesson.fileSlug : 'mi-dibujo';
  downloadAsset(drawCanvas.toDataURL('image/png'), name + '.png');
  if (!isNativeApp()) toast('💾 ¡Dibujo guardado! Búscalo en tu carpeta de descargas.');
}
document.getElementById('btnSave').addEventListener('click', saveDrawing);
document.getElementById('btnSaveTop').addEventListener('click', saveDrawing);
document.getElementById('btnSaveCelebrate').addEventListener('click', saveDrawing);

/* ============================================================
   GUÍAS DE LOS TUTORIALES
   Formas normalizadas 0..1 (x sobre ancho, y sobre alto).
   Tipos: ellipse {cx,cy,rx,ry} · rect {x,y,w,h} · line {x1,y1,x2,y2}
          triangle/polygon/path {points:[[x,y],...], close:bool}
   ============================================================ */
const LESSONS = [
{
  id:'formas', emoji:'🔵', fileSlug:'formas-basicas', title:'Formas básicas', level:'Muy fácil', mins:'5 min',
  steps:[
    { emoji:'⭕', title:'Un círculo', text:'Dibuja un círculo grande en el centro, como una pelota. Despacio, con la mano relajada. Si no sale perfecto, ¡no pasa nada!',
      tip:'💡 Truco: dibújalo en 4 curvas cortitas unidas, como si fuera un pan dulce.',
      shapes:[{t:'ellipse',cx:.5,cy:.48,rx:.16,ry:.24}] },
    { emoji:'⬜', title:'Un cuadrado', text:'Ahora un cuadrado debajo del círculo: línea abajo, línea arriba y dos líneas a los lados, como una cajita.',
      tip:'💡 Apóyate en la cuadrícula: cada lado mide 3 cuadritos.',
      shapes:[{t:'rect',x:.38,y:.30,w:.24,h:.36}] },
    { emoji:'🔺', title:'Un triángulo', text:'Dibuja un triángulo: una línea abajo y dos líneas que se juntan arriba, como el techo de una casa.',
      tip:'💡 Primero la base, luego sube hasta la puntita del centro.',
      shapes:[{t:'triangle',points:[[.5,.26],[.32,.62],[.68,.62]]}] },
    { emoji:'⭐', title:'Una estrella', text:'Una estrella se hace con líneas: baja, cruza, sube... Sigue la guía despacio, línea por línea.',
      tip:'💡 Piénsala como una "W" gigante y luego cierra la puntita de arriba.',
      shapes:[{t:'polygon',points:[[.5,.22],[.57,.40],[.75,.41],[.61,.53],[.66,.71],[.5,.60],[.34,.71],[.39,.53],[.25,.41],[.43,.40]]}] },
    { emoji:'🎉', title:'¡Ya sabes las formas!', text:'¡Increíble! Todo lo que dibujaremos hoy es esto: círculos, cuadrados y triángulos. Ahora elige una lección y combínalas.',
      tip:'💡 Prueba a mezclar: ¿qué sale si a un círculo le pones un triángulo encima?',
      shapes:[] },
  ]
},
{
  id:'gato', emoji:'🐱', fileSlug:'mi-gato', title:'Un gato', level:'Muy fácil', mins:'6 min',
  steps:[
    { emoji:'😺', title:'La carita', text:'Empieza con un círculo grande en el centro. Esa será la cabeza de tu gato. Calca la guía ovalada.',
      tip:'💡 En 4 curvas cortitas, sin levantar el dedo.',
      shapes:[{t:'ellipse',cx:.5,cy:.42,rx:.19,ry:.28}] },
    { emoji:'👂', title:'Las orejitas', text:'Arriba de la cabeza dibuja dos triángulos pequeños: son las orejas puntiagudas del gato. Uno a cada lado.',
      tip:'💡 Cada oreja es solo un "triangulito" apoyado en la cabeza.',
      shapes:[{t:'triangle',points:[[.35,.28],[.36,.10],[.49,.20]]},{t:'triangle',points:[[.65,.28],[.64,.10],[.51,.20]]}] },
    { emoji:'👀', title:'Ojos y nariz', text:'Dibuja dos ojitos redondos y una naricita en forma de triangulito en el centro. ¡Ya se ve la carita!',
      tip:'💡 Los ojitos van a la misma altura, como dos hermanitos.',
      shapes:[{t:'ellipse',cx:.43,cy:.40,rx:.028,ry:.045},{t:'ellipse',cx:.57,cy:.40,rx:.028,ry:.045},{t:'path',points:[[.48,.49],[.52,.49],[.5,.53],[.48,.49]]}] },
    { emoji:'〰️', title:'Los bigotes', text:'A cada lado de la nariz, dibuja 2 líneas largas y rectas hacia afuera. Son los bigotes de tu gato.',
      tip:'💡 Líneas rápidas y seguras = bigotes derechos. ¡Sin miedo!',
      shapes:[{t:'line',x1:.40,y1:.48,x2:.20,y2:.43},{t:'line',x1:.40,y1:.53,x2:.20,y2:.56},{t:'line',x1:.60,y1:.48,x2:.80,y2:.43},{t:'line',x1:.60,y1:.53,x2:.80,y2:.56}] },
    { emoji:'🐾', title:'El cuerpo y la cola', text:'Debajo de la cabeza, un óvalo grande para el cuerpo. Y una colita curvada que sube a un lado, como una "C" gigante.',
      tip:'💡 La cola nace del cuerpo y se curva hacia arriba, juguetona.',
      shapes:[{t:'ellipse',cx:.5,cy:.80,rx:.22,ry:.17},{t:'path',points:[[.68,.84],[.84,.80],[.88,.64],[.86,.52]]}] },
    { emoji:'🎨', title:'¡A colorear!', text:'Elige tu color favorito, toma la herramienta 🪣 Relleno y toca dentro de cada parte para pintarla. ¡Tu gato está listo!',
      tip:'💡 Un gato anaranjado, uno gris o uno de mil colores: ¡todos son hermosos!',
      shapes:[] },
  ]
},
{
  id:'casa', emoji:'🏠', fileSlug:'mi-casa', title:'Una casita', level:'Muy fácil', mins:'6 min',
  steps:[
    { emoji:'⬜', title:'Las paredes', text:'Empieza por un cuadrado grande en el centro. Esas serán las paredes de tu casita.',
      tip:'💡 Dibuja el suelo primero, luego los lados y el techo.',
      shapes:[{t:'rect',x:.32,y:.45,w:.36,h:.35}] },
    { emoji:'🔺', title:'El techo', text:'Encima del cuadrado, un triángulo ancho como un sombrero. ¡Es el techo! Debe ser más ancho que la casa.',
      tip:'💡 La base del triángulo es la línea de arriba de tu cuadrado.',
      shapes:[{t:'triangle',points:[[.5,.21],[.25,.46],[.75,.46]]}] },
    { emoji:'🚪', title:'Puerta y chimenea', text:'En el centro, un rectángulo alto: la puerta. Y en el techo, un rectangulito torcido o derecho: la chimenea.',
      tip:'💡 La chimenea nace del techo y sube un poquito.',
      shapes:[{t:'rect',x:.46,y:.62,w:.09,h:.18},{t:'rect',x:.62,y:.27,w:.06,h:.13}] },
    { emoji:'🪟', title:'Las ventanitas', text:'Dibuja dos cuadrados pequeños, uno a cada lado de la puerta. Ponles una cruz adentro si quieres.',
      tip:'💡 Como dos hermanitos mirando a la calle.',
      shapes:[{t:'rect',x:.36,y:.55,w:.07,h:.11},{t:'rect',x:.57,y:.55,w:.07,h:.11}] },
    { emoji:'☀️', title:'El sol y el jardín', text:'En una esquina, un círculo con rayitas: el sol. Abajo, unas líneas cortas que suben: el pasto y las flores.',
      tip:'💡 El sol lleva rayitos alrededor, como su corona.',
      shapes:[{t:'ellipse',cx:.14,cy:.18,rx:.06,ry:.09},{t:'line',x1:.08,y1:.22,x2:.04,y2:.28},{t:'line',x1:.14,y1:.26,x2:.14,y2:.34},{t:'line',x1:.20,y1:.22,x2:.24,y2:.28},{t:'path',points:[[.10,.85],[.12,.78],[.14,.85]]},{t:'path',points:[[.84,.85],[.86,.78],[.88,.85]]}] },
    { emoji:'🎨', title:'¡A colorear!', text:'Pinta el techo de rojo, las paredes de amarillo... Usa 🪣 Relleno tocando dentro de cada parte. ¡Tu casita quedó hermosa!',
      tip:'💡 ¿De qué color es tu casa soñada? ¡Píntala así!',
      shapes:[] },
  ]
},
{
  id:'pez', emoji:'🐠', fileSlug:'mi-pez', title:'Un pez', level:'Muy fácil', mins:'5 min',
  steps:[
    { emoji:'🐟', title:'El cuerpo', text:'Dibuja un óvalo acostado, como un huevo de lado. Ese es el cuerpo de tu pez, que nada hacia la izquierda.',
      tip:'💡 Ancho y redondito: como una pelota un poco aplastada.',
      shapes:[{t:'ellipse',cx:.42,cy:.48,rx:.25,ry:.23}] },
    { emoji:'🔺', title:'La colita', text:'A la derecha del cuerpo, un triángulo grande acostado. Es la cola que mueve para nadar.',
      tip:'💡 La puntita del triángulo toca el cuerpo; ábrelo hacia la derecha.',
      shapes:[{t:'triangle',points:[[.65,.48],[.85,.28],[.85,.68]]}] },
    { emoji:'👀', title:'El ojo y la boca', text:'Cerca de la izquierda, un ojito redondo. Y una boquita pequeña en forma de "C" en la esquina.',
      tip:'💡 El ojo va arriba; la boca, en la puntita del cuerpo.',
      shapes:[{t:'ellipse',cx:.27,cy:.41,rx:.028,ry:.045},{t:'path',points:[[.19,.50],[.23,.54],[.19,.58]]}] },
    { emoji:'〰️', title:'Las aletas', text:'Arriba, un triangulito pequeño: la aleta. Y adentro del cuerpo, una curvita como una "C": la branquia.',
      tip:'💡 Las aletas son como manitos que ayudan a nadar.',
      shapes:[{t:'triangle',points:[[.40,.29],[.53,.29],[.46,.16]]},{t:'path',points:[[.36,.36],[.30,.48],[.36,.60]]}] },
    { emoji:'🫧', title:'Las burbujas', text:'Arriba de la boca, dibuja 3 círculos pequeños subiendo: ¡son las burbujas que suelta al respirar!',
      tip:'💡 Una chiquita, una mediana y una grande, como escalera.',
      shapes:[{t:'ellipse',cx:.13,cy:.34,rx:.022,ry:.035},{t:'ellipse',cx:.10,cy:.24,rx:.030,ry:.045},{t:'ellipse',cx:.14,cy:.13,rx:.038,ry:.055}] },
    { emoji:'🎨', title:'¡Al agua!', text:'Pinta el mar de azul con el trazo grande o el relleno, y tu pez de colores brillantes. ¡A nadar!',
      tip:'💡 Los peces más bonitos son los de muchos colores.',
      shapes:[] },
  ]
},
{
  id:'flor', emoji:'🌸', fileSlug:'mi-flor', title:'Una flor', level:'Muy fácil', mins:'5 min',
  steps:[
    { emoji:'⭕', title:'El centro', text:'En el centro, un círculo mediano. Es el corazoncito de tu flor. Puedes ponerle puntitos sonrientes si quieres.',
      tip:'💡 No muy grande: los pétalos lo rodearán.',
      shapes:[{t:'ellipse',cx:.5,cy:.34,rx:.075,ry:.11}] },
    { emoji:'🌺', title:'Los pétalos', text:'Dibuja 5 óvalos alrededor del centro, como los pétalos de una margarita: arriba, a los lados y abajo. ¡Como una estrella gorda!',
      tip:'💡 Cada pétalo es un óvalo apoyado en el centro.',
      shapes:[{t:'ellipse',cx:.5,cy:.16,rx:.06,ry:.095},{t:'ellipse',cx:.325,cy:.27,rx:.06,ry:.095},{t:'ellipse',cx:.675,cy:.27,rx:.06,ry:.095},{t:'ellipse',cx:.37,cy:.47,rx:.06,ry:.095},{t:'ellipse',cx:.63,cy:.47,rx:.06,ry:.095}] },
    { emoji:'🌱', title:'El tallo', text:'Desde el centro hacia abajo, una línea larga y derecha hasta casi el final del papel. Es el tallo verde.',
      tip:'💡 Línea lenta y segura, bien derecha.',
      shapes:[{t:'line',x1:.5,y1:.44,x2:.5,y2:.84}] },
    { emoji:'🍃', title:'Las hojitas', text:'A mitad del tallo, dos hojitas redondeadas hacia los lados, como manitas verdes que abrazan.',
      tip:'💡 Una hojita a cada lado, como las alas de un pájaro.',
      shapes:[{t:'ellipse',cx:.38,cy:.66,rx:.105,ry:.055},{t:'ellipse',cx:.62,cy:.66,rx:.105,ry:.055}] },
    { emoji:'☀️', title:'El sol y el pasto', text:'En una esquina, el sol con rayitos. Y abajo, unas hierbitas subiendo desde el borde.',
      tip:'💡 Las hierbitas son "V" chiquitas repetidas.',
      shapes:[{t:'ellipse',cx:.86,cy:.16,rx:.055,ry:.085},{t:'line',x1:.80,y1:.20,x2:.76,y2:.26},{t:'line',x1:.86,y1:.24,x2:.86,y2:.32},{t:'line',x1:.92,y1:.20,x2:.96,y2:.26},{t:'path',points:[[.12,.92],[.16,.80],[.20,.92]]},{t:'path',points:[[.78,.92],[.82,.80],[.86,.92]]}] },
    { emoji:'🎨', title:'¡A colorear!', text:'Pétalos rosados, centro amarillo, tallo verde... ¡Tu flor ya floreció! Usa 🪣 Relleno para pintar fácil.',
      tip:'💡 Prueba pétalos de colores distintos: ¡una flor arcoíris!',
      shapes:[] },
  ]
},
{
  id:'perro', emoji:'🐶', fileSlug:'mi-perro', title:'Un perrito', level:'Fácil', mins:'7 min',
  steps:[
    { emoji:'🐕', title:'La cabeza', text:'Un círculo grande y redondito, un poco a la izquierda. Será la cabeza de tu perrito.',
      tip:'💡 Cuatro curvas cortitas unidas, despacio.',
      shapes:[{t:'ellipse',cx:.42,cy:.38,rx:.20,ry:.27}] },
    { emoji:'👂', title:'Las orejas', text:'A cada lado de la cabeza, dos óvalos largos que cuelgan hacia abajo: ¡las orejas de un perrito dormilón!',
      tip:'💡 Largas y apoyadas en la cabeza, como dos lágrimas.',
      shapes:[{t:'ellipse',cx:.215,cy:.43,rx:.055,ry:.16},{t:'ellipse',cx:.625,cy:.43,rx:.055,ry:.16}] },
    { emoji:'👃', title:'El hocico y la nariz', text:'Abajo en el centro, un óvalo chiquito para el hocico. Adentro, una naricita redonda y una lengüita si quieres.',
      tip:'💡 La nariz va arriba del hocico, como un botón.',
      shapes:[{t:'ellipse',cx:.42,cy:.53,rx:.10,ry:.11},{t:'ellipse',cx:.42,cy:.48,rx:.042,ry:.055}] },
    { emoji:'👀', title:'Los ojitos', text:'Dos ojitos redondos arriba del hocico, bien separados. ¡Ya nos está mirando!',
      tip:'💡 Un puntito negro en cada ojito los hace brillar.',
      shapes:[{t:'ellipse',cx:.34,cy:.33,rx:.028,ry:.045},{t:'ellipse',cx:.50,cy:.33,rx:.028,ry:.045}] },
    { emoji:'🐾', title:'El cuerpo, patas y cola', text:'Un óvalo grande acostado: el cuerpo. Cuatro patitas cortas abajo y una colita que sube moviéndose, ¡feliz!',
      tip:'💡 Las patitas son rectángulos chiquitos con pie.',
      shapes:[{t:'ellipse',cx:.54,cy:.79,rx:.27,ry:.155},{t:'rect',x:.33,y:.86,w:.07,h:.10},{t:'rect',x:.68,y:.86,w:.07,h:.10},{t:'path',points:[[.78,.74],[.90,.66],[.92,.52]]}] },
    { emoji:'🎨', title:'¡A colorear!', text:'Pinta tu perrito de su color favorito y no olvides una manchita en el ojo si quieres. ¡Guau, qué bonito!',
      tip:'💡 Un collar rojo con una medallita lo hace aún más especial.',
      shapes:[] },
  ]
},
{
  id:'arbol', emoji:'🌳', fileSlug:'mi-arbol', title:'Un árbol', level:'Fácil', mins:'7 min',
  steps:[
    { emoji:'🪵', title:'El tronco', text:'En el centro, un rectángulo alto y angosto desde el suelo hasta el medio. Es el tronco del árbol.',
      tip:'💡 Un poquito más ancho abajo, como una torre.',
      shapes:[{t:'rect',x:.46,y:.55,w:.08,h:.32},{t:'line',x1:.46,y1:.60,x2:.47,y2:.84}] },
    { emoji:'🍃', title:'La copa', text:'Encima del tronco, dibuja 3 círculos grandes juntos como nubes: uno a cada lado y uno arriba en el centro.',
      tip:'💡 Como 3 pelotas abrazadas formando una nube verde.',
      shapes:[{t:'ellipse',cx:.36,cy:.33,rx:.17,ry:.20},{t:'ellipse',cx:.64,cy:.33,rx:.17,ry:.20},{t:'ellipse',cx:.5,cy:.19,rx:.18,ry:.17}] },
    { emoji:'🍎', title:'Las manzanas', text:'Adentro de la copa, dibuja puntitos redondos repartidos: ¡son las manzanas rojas listas para comer!',
      tip:'💡 Espárcelas como estrellitas, unas arriba y otras abajo.',
      shapes:[{t:'ellipse',cx:.36,cy:.28,rx:.026,ry:.04},{t:'ellipse',cx:.60,cy:.25,rx:.026,ry:.04},{t:'ellipse',cx:.50,cy:.38,rx:.026,ry:.04},{t:'ellipse',cx:.33,cy:.42,rx:.026,ry:.04},{t:'ellipse',cx:.67,cy:.42,rx:.026,ry:.04}] },
    { emoji:'☁️', title:'Nubes y sol', text:'En el cielo, nubes como algodones (óvalos juntitos) y un sol con rayitos en la esquina.',
      tip:'💡 Las nubes son 2 o 3 círculos abrazados.',
      shapes:[{t:'ellipse',cx:.14,cy:.20,rx:.09,ry:.075},{t:'ellipse',cx:.21,cy:.16,rx:.07,ry:.09},{t:'ellipse',cx:.86,cy:.13,rx:.05,ry:.075},{t:'line',x1:.93,y1:.09,x2:.97,y2:.05},{t:'line',x1:.93,y1:.17,x2:.97,y2:.21}] },
    { emoji:'🌱', title:'El suelo y las flores', text:'Abajo, una línea larga: el suelo. Y unas florecitas chiquitas con su tallito aquí y allá.',
      tip:'💡 Flores = un puntito con 4 pétalos mini.',
      shapes:[{t:'line',x1:.05,y1:.88,x2:.95,y2:.88},{t:'ellipse',cx:.20,cy:.80,rx:.022,ry:.035},{t:'line',x1:.20,y1:.83,x2:.20,y2:.88},{t:'ellipse',cx:.80,cy:.82,rx:.022,ry:.035},{t:'line',x1:.80,y1:.85,x2:.80,y2:.88}] },
    { emoji:'🎨', title:'¡A colorear!', text:'Tronco café, hojas verdes, manzanas rojas... ¡Tu árbol quedó hermoso! Guarda tu dibujo con orgullo.',
      tip:'💡 En otoño el árbol se pinta de naranja y amarillo. ¡Prueba otra versión!',
      shapes:[] },
  ]
}
];

/* ---------- Render de tarjetas de lecciones ---------- */
const lessonList = document.getElementById('lessonList');
function renderLessons(){
  lessonList.innerHTML = '';
  LESSONS.forEach(lesson => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'lesson-card' + (currentLesson && currentLesson.id === lesson.id ? ' active' : '');
    const done = completedLessons.has(lesson.id);
    card.innerHTML =
      '<span class="lesson-emoji">' + lesson.emoji + '</span>' +
      '<span><h3>' + lesson.title + ' ' + (done ? '<span class="badge done">✓ Completado</span>' : '') + '</h3>' +
      '<span class="lesson-meta"><span class="badge easy">' + lesson.level + '</span> · ⏱️ ' + lesson.mins +
      ' · ' + lesson.steps.length + ' pasos</span></span>';
    card.addEventListener('click', () => startLesson(lesson.id));
    lessonList.appendChild(card);
  });
}
renderLessons();

/* ---------- Dibujar la guía (y la cuadrícula) ---------- */
function renderGuideLayer(){
  gctx.save();
  gctx.setTransform(DPR,0,0,DPR,0,0);
  gctx.clearRect(0,0,W,H);

  /* Papel cebolla: fotogramas vecinos como fantasma (animación) */
  drawOnionSkin();

  if (showGrid){
    gctx.strokeStyle = 'rgba(59,130,246,0.16)'; gctx.lineWidth = 1;
    gctx.beginPath();
    for (let x = 50; x < W; x += 50){ gctx.moveTo(x,0); gctx.lineTo(x,H); }
    for (let y = 50; y < H; y += 50){ gctx.moveTo(0,y); gctx.lineTo(W,y); }
    gctx.stroke();
  }

  /* Márgenes de la hoja (área útil): Carta/Oficio = 0,75″ reales a 150 dpi.
     Grosor y letras escalan según el ancho en pantalla para leerse
     también en el teléfono (lienzo chico = letra lógica más grande). */
  if (showMargins){
    const inset = (currentPaper === 'actual') ? 60 : Math.round(0.75 * 150);
    const dispW = Math.max(200, drawCanvas.clientWidth || W);
    const k = W / dispW; // píxeles lógicos por píxel de pantalla
    const lw = Math.max(4.5, 1.8 * k);
    const rulerFont = Math.max(26, Math.round(12 * k));
    const badgeFont = Math.max(30, Math.round(14 * k));
    const tickLen = Math.max(22, Math.round(10 * k));
    gctx.save();
    gctx.strokeStyle = 'rgba(214,40,40,0.72)';
    gctx.lineWidth = lw;
    gctx.setLineDash([Math.max(16, 7 * k), Math.max(10, 4.5 * k)]);
    gctx.strokeRect(inset, inset, Math.max(10, W - inset * 2), Math.max(10, H - inset * 2));
    gctx.setLineDash([]);
    gctx.fillStyle = 'rgba(214,40,40,0.82)';
    gctx.font = '800 ' + Math.round(rulerFont * 0.85) + 'px system-ui, sans-serif';
    gctx.textAlign = 'left'; gctx.textBaseline = 'bottom';
    gctx.fillText('MARGEN', inset + 6, inset - 8);
    gctx.restore();
    /* Reglas en pulgadas (150 px = 1″) + medida impresa en la esquina:
       al cambiar de hoja se nota al instante (8″, 11″, 13″…). */
    gctx.save();
    gctx.fillStyle = 'rgba(32,38,46,0.72)';
    gctx.strokeStyle = 'rgba(32,38,46,0.72)';
    gctx.lineWidth = Math.max(2, 0.9 * k);
    gctx.font = '800 ' + rulerFont + 'px system-ui, sans-serif';
    if (currentPaper !== 'actual'){
      gctx.textAlign = 'center'; gctx.textBaseline = 'top';
      for (let inch = 0, x = 0; x <= W; inch++, x += 150){
        gctx.beginPath(); gctx.moveTo(x, 0); gctx.lineTo(x, tickLen); gctx.stroke();
        if (inch > 0) gctx.fillText(String(inch), x, tickLen + 4);
      }
      gctx.textAlign = 'left'; gctx.textBaseline = 'alphabetic';
      for (let inch = 1, y = 150; y <= H; inch++, y += 150){
        gctx.beginPath(); gctx.moveTo(0, y); gctx.lineTo(tickLen, y); gctx.stroke();
        gctx.fillText(String(inch), tickLen + 4, y + rulerFont * 0.35);
      }
    }
    gctx.textAlign = 'right'; gctx.textBaseline = 'alphabetic';
    gctx.font = '800 ' + badgeFont + 'px system-ui, sans-serif';
    gctx.fillStyle = 'rgba(214,40,40,0.82)';
    gctx.fillText(currentPaper === 'actual' ? (W + '×' + H + ' px') : ((W/150).toFixed(1) + '″ × ' + (H/150).toFixed(1) + '″'), W - 14, H - 14);
    gctx.restore();
  }

  if (currentLesson && guideVisible){
    const shapes = currentLesson.steps[currentStep].shapes || [];
    gctx.strokeStyle = 'rgba(37,99,235,' + guideAlpha + ')';
    gctx.fillStyle   = 'rgba(37,99,235,' + (guideAlpha * 0.14) + ')';
    gctx.lineWidth = 3;
    gctx.setLineDash([10, 8]);
    gctx.lineCap = 'round'; gctx.lineJoin = 'round';
    shapes.forEach(s => {
      gctx.beginPath();
      if (s.t === 'ellipse'){
        gctx.ellipse(s.cx*W, s.cy*H, s.rx*W, s.ry*H, 0, 0, Math.PI*2);
      } else if (s.t === 'rect'){
        gctx.rect(s.x*W, s.y*H, s.w*W, s.h*H);
      } else if (s.t === 'line'){
        gctx.moveTo(s.x1*W, s.y1*H); gctx.lineTo(s.x2*W, s.y2*H);
      } else if (s.t === 'triangle' || s.t === 'polygon' || s.t === 'path'){
        s.points.forEach((p,i) => i === 0 ? gctx.moveTo(p[0]*W, p[1]*H) : gctx.lineTo(p[0]*W, p[1]*H));
        if (s.t !== 'path' || s.points.length > 2 && s._close) gctx.closePath();
        if (s.t === 'triangle' || s.t === 'polygon') gctx.closePath();
      }
      gctx.fill();
      gctx.stroke();
    });
    gctx.setLineDash([]);
  }
  gctx.restore();
}

/* ---------- Flujo del tutorial ---------- */
const tutPanel   = document.getElementById('tutorialPanel');
const tutTitle   = document.getElementById('tutTitle');
const stepEmoji  = document.getElementById('stepEmoji');
const stepTitle  = document.getElementById('stepTitle');
const stepText   = document.getElementById('stepText');
const stepTip    = document.getElementById('stepTip');
const progressBar= document.getElementById('progressBar');
const progressText=document.getElementById('progressText');
const stepDots   = document.getElementById('stepDots');
const btnPrev    = document.getElementById('btnPrev');
const btnNext    = document.getElementById('btnNext');
const btnToggleGuide = document.getElementById('btnToggleGuide');

function startLesson(id){
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson) return;
  currentLesson = lesson; currentStep = 0;
  pushHistory(); clearWhite(dctx); syncActivePanel();
  guideVisible = true;
  btnToggleGuide.textContent = '👁️ Guía: visible';
  tutPanel.hidden = false;
  document.getElementById('welcomeBanner').hidden = true;
  tutTitle.textContent = lesson.emoji + ' Cómo dibujar: ' + lesson.title;
  renderStep();
  renderLessons();
  setTool('brush');
  toast('✏️ ¡A calcar! Sigue la guía punteada azul, paso a paso.');
  tutPanel.scrollIntoView({ behavior:'smooth', block:'nearest' });
}

function renderStep(){
  if (!currentLesson) return;
  const step = currentLesson.steps[currentStep];
  const total = currentLesson.steps.length;
  stepEmoji.textContent = step.emoji;
  stepTitle.textContent = 'Paso ' + (currentStep+1) + ': ' + step.title;
  stepText.textContent = step.text;
  if (step.tip){ stepTip.hidden = false; stepTip.textContent = step.tip; } else stepTip.hidden = true;

  const pct = Math.round(((currentStep+1) / total) * 100);
  progressBar.style.width = pct + '%';
  progressText.textContent = 'Paso ' + (currentStep+1) + ' de ' + total + ' · ' + pct + '%';

  btnPrev.disabled = currentStep === 0;
  btnNext.textContent = (currentStep === total - 1) ? '🎉 ¡Terminé! ➡️' : 'Ya lo dibujé ➡️';

  stepDots.innerHTML = '';
  currentLesson.steps.forEach((s,i) => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'dot' + (i === currentStep ? ' current' : '') + (i < currentStep ? ' done' : '');
    d.title = 'Paso ' + (i+1) + ': ' + s.title;
    d.setAttribute('aria-label', d.title);
    d.addEventListener('click', () => { currentStep = i; renderStep(); });
    stepDots.appendChild(d);
  });
  renderGuideLayer();
}

btnNext.addEventListener('click', () => {
  if (!currentLesson) return;
  if (currentStep < currentLesson.steps.length - 1){
    currentStep++; renderStep();
  } else {
    finishLesson();
  }
});
btnPrev.addEventListener('click', () => {
  if (currentStep > 0){ currentStep--; renderStep(); }
});
btnToggleGuide.addEventListener('click', () => {
  guideVisible = !guideVisible;
  btnToggleGuide.textContent = guideVisible ? '👁️ Guía: visible' : '🙈 Guía: oculta';
  renderGuideLayer();
});
const guideAlphaRange = document.getElementById('guideAlphaRange');
guideAlphaRange.addEventListener('input', () => {
  guideAlpha = +guideAlphaRange.value / 100;
  document.getElementById('guideAlphaVal').textContent = guideAlphaRange.value + '%';
  renderGuideLayer();
});

function exitTutorial(silent){
  currentLesson = null; currentStep = 0;
  tutPanel.hidden = true;
  guideVisible = true;
  renderGuideLayer();
  renderLessons();
  if (!silent) toast('✏️ Modo libre: dibuja lo que quieras.');
}
document.getElementById('btnExitTut').addEventListener('click', () => exitTutorial(false));
/* Los botones Aprender/Dibujar libre de la cabecera se reemplazaron por las
   pestañas de modo (ver setMode en el bloque de facilidad de uso). */

/* ---------- Celebración ---------- */
const celebrateModal = document.getElementById('celebrateModal');
function finishLesson(){
  if (currentLesson){ completedLessons.add(currentLesson.id); saveProfileProgress(); }
  document.getElementById('celebrateTitle').textContent =
    '🎉 ¡Felicidades! ¡Dibujaste ' + (currentLesson ? currentLesson.title.toLowerCase() : 'tu dibujo') + '!';
  celebrateModal.hidden = false;
  launchConfetti();
  renderLessons();
}
function launchConfetti(){
  const box = document.getElementById('celebrateBox');
  const pieces = ['🎉','⭐','🎨','✨','🌈','💖','🎈','🏆'];
  for (let i = 0; i < 36; i++){
    const s = document.createElement('span');
    s.className = 'confetti-piece';
    s.textContent = pieces[Math.floor(Math.random() * pieces.length)];
    s.style.left = (Math.random() * 92) + '%';
    s.style.animationDelay = (Math.random() * 0.9) + 's';
    s.style.fontSize = (1 + Math.random() * 1.2) + 'rem';
    box.appendChild(s);
    setTimeout(() => s.remove(), 4200);
  }
}
document.getElementById('btnKeepDrawing').addEventListener('click', () => {
  celebrateModal.hidden = true;
  exitTutorial(true);
  toast('🎨 Sigue coloreando y agregando detalles a tu dibujo.');
});
document.getElementById('btnAnotherLesson').addEventListener('click', () => {
  celebrateModal.hidden = true;
  exitTutorial(true);
  document.getElementById('lessonsPanel').scrollIntoView({ behavior:'smooth', block:'start' });
});

/* ---------- Bienvenida / consejos ---------- */
document.getElementById('welcomeClose').addEventListener('click', () => {
  document.getElementById('welcomeBanner').hidden = true;
});

const TIPS = [
  'Apoya el dedo o el mouse y muévelo despacio. Las líneas lentas salen más derechas.',
  '¿Te equivocaste? No pasa nada: pulsa ↩️ Deshacer y vuelve a intentarlo.',
  'Todo dibujo empieza con formas simples: círculos, cuadrados y triángulos.',
  'Usa la 🔲 Cuadrícula como ayuda para que tus líneas queden derechas.',
  'La guía punteada es solo una ayuda: puedes hacerla suave con el control “Guía suave”.',
  'Empieza siempre con formas grandes y agrega los detalles al final.',
  'Firma tu dibujo abajo en una esquina… ¡es una obra de arte!'
];
let tipIdx = 0;
setInterval(() => {
  tipIdx = (tipIdx + 1) % TIPS.length;
  document.getElementById('tipText').textContent = TIPS[tipIdx];
}, 9000);

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

/* ============================================================
   ANIMACIÓN CUADRO A CUADRO (fotograma a fotograma)
   Flujo: dibujar → 📸 capturar → mover un poquito → capturar…
   ============================================================ */
let frames = [];            // [{src:dataURL, img:HTMLImageElement}]
let selectedFrame = -1;
let onionEnabled = false;
let onionOpacity = 0.30;
let animFps = 6;

const timelineEl  = document.getElementById('timeline');
const frameInfo   = document.getElementById('frameInfo');
const btnDupFrame = document.getElementById('btnDupFrame');
const btnDelFrame = document.getElementById('btnDelFrame');
const btnMoveL    = document.getElementById('btnMoveFrameL');
const btnMoveR    = document.getElementById('btnMoveFrameR');
const btnPlayPanel= document.getElementById('btnOpenPlayer');

function makeFrame(src){
  const img = new Image();
  img.src = src;
  img.onload = () => renderGuideLayer();   // repintar papel cebolla cuando cargue
  return { src, img };
}
function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }
function loadImageEl(src){
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

/* ---------- Papel cebolla (onion skin) ---------- */
function drawOnionSkin(){
  if (!onionEnabled || selectedFrame < 0 || !frames.length) return;
  gctx.save();
  const next = frames[selectedFrame + 1];
  const prev = frames[selectedFrame - 1];
  if (next && next.img && next.img.complete && next.img.naturalWidth){
    gctx.globalAlpha = onionOpacity * 0.5;
    gctx.drawImage(next.img, 0, 0, W, H);
  }
  if (prev && prev.img && prev.img.complete && prev.img.naturalWidth){
    gctx.globalAlpha = onionOpacity;
    gctx.drawImage(prev.img, 0, 0, W, H);
  }
  gctx.restore();
}
document.getElementById('chkOnion').addEventListener('change', e => {
  onionEnabled = e.target.checked;
  renderGuideLayer();
  if (onionEnabled && selectedFrame < 0) toast('🧅 Papel cebolla activado: pulsa un fotograma de la línea de tiempo para ver su anterior como fantasma.');
});
document.getElementById('onionRange').addEventListener('input', e => {
  onionOpacity = +e.target.value / 100;
  document.getElementById('onionVal').textContent = e.target.value + '%';
  renderGuideLayer();
});

/* ---------- Línea de tiempo ---------- */
function renderTimeline(){
  timelineEl.innerHTML = '';
  if (!frames.length){
    timelineEl.innerHTML = '<div class="timeline-empty">🎞️ Todavía no hay fotogramas.<br>Dibuja algo arriba y pulsa <b>📸 Capturar fotograma</b>.</div>';
  } else {
    frames.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'frame-thumb' + (i === selectedFrame ? ' selected' : '');
      b.title = 'Fotograma ' + (i+1) + ' — clic para editarlo en el lienzo';
      const im = document.createElement('img');
      im.src = f.src; im.alt = 'Fotograma ' + (i+1); im.draggable = false;
      const sp = document.createElement('span');
      sp.textContent = '#' + (i+1);
      b.appendChild(im); b.appendChild(sp);
      b.addEventListener('click', () => loadFrame(i));
      timelineEl.appendChild(b);
      if (i === selectedFrame) b.scrollIntoView({ behavior:'smooth', inline:'center', block:'nearest' });
    });
  }
  frameInfo.textContent = 'Fotogramas: ' + frames.length +
    (selectedFrame >= 0 ? ' · Editando #' + (selectedFrame+1) : '');
  btnDupFrame.disabled  = selectedFrame < 0;
  btnDelFrame.disabled  = selectedFrame < 0;
  btnMoveL.disabled     = selectedFrame <= 0;
  btnMoveR.disabled     = selectedFrame < 0 || selectedFrame >= frames.length - 1;
  btnPlayPanel.disabled = frames.length < 2;
  document.getElementById('btnExportVideo').disabled = frames.length < 1;
  document.getElementById('btnExportSheet').disabled = frames.length < 1;
}

/* ---------- Capturar / cargar / editar fotogramas ---------- */
function captureFrame(){
  frames.push(makeFrame(drawCanvas.toDataURL('image/png')));
  selectedFrame = frames.length - 1;
  renderTimeline(); renderGuideLayer();
  toast('📸 Fotograma #' + frames.length + ' capturado. Ahora mueve algo un poquito y captura el siguiente.');
}
document.getElementById('btnCaptureFrame').addEventListener('click', captureFrame);

document.getElementById('btnBlankNext').addEventListener('click', () => {
  pushHistory(); clearWhite(dctx);
  toast('🆕 Lienzo limpio. Dibuja el siguiente movimiento y pulsa 📸 Capturar.');
});

async function loadFrame(i){
  if (i < 0 || i >= frames.length) return;
  const img = frames[i].img && frames[i].img.complete && frames[i].img.naturalWidth
    ? frames[i].img : await loadImageEl(frames[i].src);
  pushHistory();
  dctx.save(); dctx.setTransform(1,0,0,1,0,0);
  dctx.clearRect(0,0,drawCanvas.width, drawCanvas.height);
  dctx.drawImage(img, 0, 0);
  dctx.restore();
  selectedFrame = i;
  renderTimeline(); renderGuideLayer();
  toast('🎞️ Editando el fotograma #' + (i+1) + '. Al terminar, vuelve a capturar si hiciste cambios (o pulsa otro fotograma).');
}

btnDupFrame.addEventListener('click', () => {
  if (selectedFrame < 0) return;
  frames.splice(selectedFrame + 1, 0, makeFrame(frames[selectedFrame].src));
  selectedFrame++;
  renderTimeline(); renderGuideLayer();
  toast('⧉ Fotograma duplicado (#' + (selectedFrame+1) + '). Útil para repetir un movimiento.');
});
btnDelFrame.addEventListener('click', async () => {
  if (selectedFrame < 0) return;
  if (!await appConfirm('Borrar fotograma', '¿Borrar el fotograma #' + (selectedFrame+1) + '?', 'Sí, borrar')) return;
  frames.splice(selectedFrame, 1);
  selectedFrame = Math.min(selectedFrame, frames.length - 1);
  renderTimeline(); renderGuideLayer();
});
btnMoveL.addEventListener('click', () => {
  if (selectedFrame <= 0) return;
  [frames[selectedFrame-1], frames[selectedFrame]] = [frames[selectedFrame], frames[selectedFrame-1]];
  selectedFrame--; renderTimeline(); renderGuideLayer();
});
btnMoveR.addEventListener('click', () => {
  if (selectedFrame < 0 || selectedFrame >= frames.length - 1) return;
  [frames[selectedFrame+1], frames[selectedFrame]] = [frames[selectedFrame], frames[selectedFrame+1]];
  selectedFrame++; renderTimeline(); renderGuideLayer();
});

/* ---------- Ejemplo automático: pelota que rebota ---------- */
function generateDemoFrames(){
  const tmp = document.createElement('canvas');
  tmp.width = W * DPR; tmp.height = H * DPR;
  const c = tmp.getContext('2d');
  const groundY = 505;
  const seq = [175,245,345,425,455,425,345,245,175,245,345,425,455,425,345,245]; // altura del centro (rebote doble)
  const out = [];
  seq.forEach((cy, t) => {
    c.save(); c.setTransform(DPR,0,0,DPR,0,0);
    c.fillStyle = '#ffffff'; c.fillRect(0,0,W,H);
    // sombra
    const hgt = Math.max(0, (groundY - 60) - cy);
    const shW = Math.max(30, 95 - hgt * 0.16);
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.beginPath(); c.ellipse(450, groundY + 6, shW, 12, 0, 0, Math.PI*2); c.fill();
    // sol (quieto en todos los fotogramas)
    c.strokeStyle = '#f59e0b'; c.lineWidth = 6; c.lineCap = 'round';
    for (let a = 0; a < Math.PI*2; a += Math.PI/5){
      c.beginPath();
      c.moveTo(792 + Math.cos(a)*58, 92 + Math.sin(a)*58);
      c.lineTo(792 + Math.cos(a)*76, 92 + Math.sin(a)*76);
      c.stroke();
    }
    c.fillStyle = '#facc15'; c.beginPath(); c.arc(792, 92, 46, 0, Math.PI*2); c.fill();
    // nube
    c.fillStyle = '#e0e7ff';
    c.beginPath(); c.ellipse(150, 100, 85, 34, 0, 0, Math.PI*2); c.fill();
    c.beginPath(); c.ellipse(205, 86, 55, 30, 0, 0, Math.PI*2); c.fill();
    // suelo
    c.strokeStyle = '#22c55e'; c.lineWidth = 10;
    c.beginPath(); c.moveTo(50, groundY); c.lineTo(850, groundY); c.stroke();
    // pelota (se aplasta al tocar el suelo)
    const squash = (cy + 60 >= groundY - 4);
    c.fillStyle = '#ef4444';
    c.beginPath();
    if (squash) c.ellipse(450, groundY - 34, 74, 36, 0, 0, Math.PI*2);
    else c.arc(450, cy, 60, 0, Math.PI*2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.beginPath(); c.arc(squash ? 425 : 428, squash ? groundY - 48 : cy - 22, 15, 0, Math.PI*2); c.fill();
    c.restore();
    out.push(tmp.toDataURL('image/png'));
  });
  return out;
}
document.getElementById('btnDemoAnim').addEventListener('click', () => {
  const firstNew = frames.length;
  generateDemoFrames().forEach(src => frames.push(makeFrame(src)));
  selectedFrame = firstNew;
  renderTimeline(); renderGuideLayer();
  toast('✨ ¡Ejemplo listo! Pulsa ▶ Reproducir para ver la pelota rebotar, y luego intenta hacer la tuya.');
});

/* ---------- Velocidad (fps) ---------- */
function setFps(v){
  animFps = Math.max(1, Math.min(12, +v || 6));
  document.getElementById('animFpsRange').value = animFps;
  document.getElementById('animFpsRangeM').value = animFps;
  document.getElementById('fpsVal').textContent = animFps + ' fps';
  document.getElementById('fpsValM').textContent = animFps + ' fps';
  if (playing) restartPlayTimer();
}
document.getElementById('animFpsRange').addEventListener('input', e => setFps(e.target.value));
document.getElementById('animFpsRangeM').addEventListener('input', e => setFps(e.target.value));

/* ---------- Reproductor ---------- */
const animModal  = document.getElementById('animModal');
const animCanvas = document.getElementById('animCanvas');
animCanvas.width = W * DPR; animCanvas.height = H * DPR;
const actx = animCanvas.getContext('2d');
const btnPlayPause = document.getElementById('btnPlayPause');
const playCounter  = document.getElementById('playCounter');
let playIdx = 0, playing = false, playTimer = null;

function drawPlayFrame(){
  if (!frames.length) return;
  const f = frames[playIdx];
  actx.save(); actx.setTransform(DPR,0,0,DPR,0,0);
  actx.fillStyle = '#ffffff'; actx.fillRect(0,0,W,H);
  if (f.img && f.img.complete && f.img.naturalWidth) actx.drawImage(f.img, 0, 0, W, H);
  actx.restore();
  playCounter.textContent = (playIdx+1) + ' / ' + frames.length;
}
function stopPlayTimer(){ if (playTimer){ clearInterval(playTimer); playTimer = null; } playing = false; btnPlayPause.textContent = '▶ Reproducir'; }
function restartPlayTimer(){
  stopPlayTimer();
  playing = true;
  btnPlayPause.textContent = '⏸ Pausar';
  playTimer = setInterval(() => {
    playIdx++;
    if (playIdx >= frames.length){
      if (document.getElementById('chkLoop').checked) playIdx = 0;
      else { playIdx = frames.length - 1; drawPlayFrame(); stopPlayTimer(); return; }
    }
    drawPlayFrame();
  }, Math.round(1000 / animFps));
}
function openPlayer(){
  if (frames.length < 2){ toast('🎞️ Necesitas al menos 2 fotogramas para animar. Dibuja, captura 📸, mueve algo y captura de nuevo.'); return; }
  animModal.hidden = false;
  playIdx = 0; stopPlayTimer(); drawPlayFrame();
}
btnPlayPanel.addEventListener('click', openPlayer);
btnPlayPause.addEventListener('click', () => playing ? stopPlayTimer() : restartPlayTimer());
document.getElementById('btnPlayPrev').addEventListener('click', () => {
  stopPlayTimer(); playIdx = (playIdx - 1 + frames.length) % frames.length; drawPlayFrame();
});
document.getElementById('btnPlayNext').addEventListener('click', () => {
  stopPlayTimer(); playIdx = (playIdx + 1) % frames.length; drawPlayFrame();
});
document.getElementById('btnClosePlayer').addEventListener('click', () => {
  stopPlayTimer(); animModal.hidden = true;
});
animModal.addEventListener('click', e => { if (e.target === animModal){ stopPlayTimer(); animModal.hidden = true; } });

/* ---------- Exportar video MP4 (WebCodecs: H.264 estándar con arranque rápido) ---------- */
/* El MP4 de MediaRecorder sale fragmentado (moov al final) y algunos visores
   no lo abren. Aquí codificamos cada fotograma con VideoEncoder (H.264) y
   lo muxamos con mp4-muxer.js en un MP4 normal, reproducible en todo. */
async function exportVideoMp4Wc(){
  if (!window.Mp4Muxer || !('VideoEncoder' in window) || !('VideoFrame' in window)) return null;
  const { Muxer, ArrayBufferTarget } = window.Mp4Muxer;
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: W, height: H },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset'
  });
  let encError = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: e => { encError = e; }
  });
  const cfg = { codec: 'avc1.640028', width: W, height: H, bitrate: 5000000, framerate: animFps };
  const support = await VideoEncoder.isConfigSupported(cfg);
  if (!support.supported) return null;
  encoder.configure(support.config);
  const vc = document.createElement('canvas'); vc.width = W; vc.height = H;
  const vctx = vc.getContext('2d');
  const frameDur = Math.round(1000000 / animFps);
  for (let i = 0; i < frames.length; i++){
    const img = await loadImageEl(frames[i].src);
    vctx.fillStyle = '#ffffff'; vctx.fillRect(0,0,W,H);
    vctx.drawImage(img, 0, 0, W, H);
    const vf = new VideoFrame(vc, { timestamp: i * frameDur, duration: frameDur });
    encoder.encode(vf, { keyFrame: i % Math.max(1, animFps) === 0 });
    vf.close();
    if (encError) throw encError;
  }
  await encoder.flush();
  encoder.close();
  if (encError) throw encError;
  muxer.finalize();
  const buf = muxer.target.buffer;
  if (!buf || !buf.byteLength) return null;
  return new Blob([buf], { type: 'video/mp4' });
}

/* ---------- Exportar video (MP4 WebCodecs; respaldo: MediaRecorder) ---------- */
document.getElementById('btnExportVideo').addEventListener('click', async () => {
  if (!frames.length){ toast('🎞️ Primero captura al menos un fotograma.'); return; }
  if (!window.MediaRecorder && !window.Mp4Muxer){ toast('😕 Tu navegador no permite exportar video. Prueba con Chrome o Edge.'); return; }
  const btn = document.getElementById('btnExportVideo');
  btn.disabled = true; toast('🎞️ Creando tu video MP4… un momento.');
  try {
    // 1) MP4 estándar por WebCodecs (se reproduce en todo: galería, WhatsApp, VLC…)
    try {
      const wcBlob = await exportVideoMp4Wc();
      if (wcBlob && wcBlob.size){
        downloadAsset(wcBlob, 'mi-animacion.mp4');
        toast('💾 ¡Video MP4 guardado! Busca “mi-animacion.mp4” en tus descargas.');
        return;
      }
    } catch (e) { console.warn('MP4 por WebCodecs no disponible; usando MediaRecorder:', e); }
    const vc = document.createElement('canvas'); vc.width = W; vc.height = H;
    const vctx = vc.getContext('2d');
    const stream = vc.captureStream(animFps);
    const mime = ['video/mp4;codecs=avc1.640028','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
      .find(m => window.MediaRecorder.isTypeSupported(m)) || '';
    const isMp4 = mime.startsWith('video/mp4');
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5000000 } : undefined);
    const chunks = [];
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise(r => rec.onstop = r);
    rec.start();
    for (const f of frames){
      const img = await loadImageEl(f.src);
      vctx.fillStyle = '#ffffff'; vctx.fillRect(0,0,W,H);
      vctx.drawImage(img, 0, 0, W, H);
      await sleep(Math.round(1000 / animFps));
    }
    rec.stop(); await done;
    const blob = new Blob(chunks, { type: isMp4 ? 'video/mp4' : 'video/webm' });
    downloadAsset(blob, isMp4 ? 'mi-animacion.mp4' : 'mi-animacion.webm');
    toast(isMp4
      ? '💾 ¡Video MP4 guardado! Busca “mi-animacion.mp4” en tus descargas.'
      : '💾 ¡Video guardado! (WebM: este navegador no graba MP4) Busca “mi-animacion.webm”.');
  } catch (err){
    console.error(err);
    toast('😕 No se pudo crear el video en este navegador.');
  } finally { btn.disabled = false; }
});

/* ---------- Exportar lámina de fotogramas (sprite sheet) ---------- */
document.getElementById('btnExportSheet').addEventListener('click', async () => {
  if (!frames.length){ toast('🎞️ Primero captura al menos un fotograma.'); return; }
  const tw = 450, th = 300;
  const cols = Math.min(4, frames.length);
  const rows = Math.ceil(frames.length / cols);
  const sheet = document.createElement('canvas');
  sheet.width = cols * tw; sheet.height = rows * th;
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#ffffff'; sctx.fillRect(0,0,sheet.width, sheet.height);
  for (let i = 0; i < frames.length; i++){
    const img = await loadImageEl(frames[i].src);
    sctx.drawImage(img, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
  }
  downloadAsset(sheet.toDataURL('image/png'), 'animacion-lamina.png');
  toast('💾 ¡Lámina guardada! Cada cuadrito es un fotograma de tu animación.');
});

renderTimeline();

/* ============================================================
   CÓMIC POR VIÑETAS + BOCADILLOS DE DIÁLOGO 💬
   Cada viñeta es un dibujo (900×600) que se edita en el lienzo
   grande; al terminar cada trazo se guarda automáticamente.
   ============================================================ */
let comicPanels = [];         // [{src, img}]
let activePanel = -1;
let comicLayout = 0;          // nº de viñetas (deriva de la plantilla)
let comicTemplate = 'clasico'; // plantilla de página elegida
let comicStyle = 'americano'; // estilo elegido (manga | americano | franco | humor)
let comicInitialized = false;
const COMIC_LAYOUTS = { 1:[1,1], 2:[2,1], 3:[3,1], 4:[2,2], 6:[3,2] }; // [columnas, filas] (respaldo webtoon)
/* Plantillas de página real: rects [x, y, w, h] en fracciones de la página */
const PAGE_LAYOUTS = {
  clasico: { name: 'Clásico 2×2', rects: [
    [.045,.055,.435,.415],[.52,.055,.435,.415],
    [.045,.515,.435,.415],[.52,.515,.435,.415] ] },
  manga: { name: 'Manga irregular', rects: [
    [.04,.045,.92,.33],
    [.04,.415,.44,.255],[.52,.415,.44,.255],
    [.04,.71,.28,.245],[.36,.71,.28,.245],[.68,.71,.28,.245] ] },
  doble: { name: 'Doble impacto', rects: [
    [.04,.045,.92,.52],
    [.04,.605,.44,.35],[.52,.605,.44,.35] ] },
  tira: { name: 'Tira horizontal', rects: [
    [.04,.22,.29,.5],[.355,.22,.29,.5],[.67,.22,.29,.5] ] },
  splash: { name: 'Splash', rects: [
    [.035,.035,.93,.93] ] }
};
const comicStripEl = document.getElementById('comicStrip');
const comicInfoEl  = document.getElementById('comicInfo');

function blankPanelSrc(){
  const c = document.createElement('canvas');
  c.width = W * DPR; c.height = H * DPR;
  const x = c.getContext('2d');
  x.setTransform(DPR,0,0,DPR,0,0);
  x.fillStyle = '#ffffff'; x.fillRect(0,0,W,H);
  return c.toDataURL('image/png');
}
let _blankSrc = null;
function getBlankSrc(){ if (!_blankSrc) _blankSrc = blankPanelSrc(); return _blankSrc; }

/* ---------- Guardar automáticamente la viñeta activa ---------- */
function syncActivePanel(){
  if (!comicInitialized || activePanel < 0 || activePanel >= comicPanels.length) return;
  const src = drawCanvas.toDataURL('image/png');
  comicPanels[activePanel].src = src;
  const thumb = comicStripEl.querySelector('.comic-panel[data-i="' + activePanel + '"] img');
  if (thumb) thumb.src = src;
  scheduleComicSave();
}

/* ---------- Dibujar la tira de viñetas ---------- */
function renderComicStrip(){
  comicStripEl.innerHTML = '';
  document.querySelectorAll('.comic-template-btn').forEach(b =>
    b.classList.toggle('selected', b.dataset.template === comicTemplate));
  if (!comicPanels.length){
    comicStripEl.className = 'comic-strip';
    comicStripEl.style.cssText = '';
    comicStripEl.innerHTML = '<div class="comic-strip-empty">💥 Todavía no hay viñetas.<br>Elige arriba el diseño de la página y a crear tu historia.</div>';
    comicInfoEl.textContent = 'Sin viñetas todavía';
    syncPanelControls();
    return;
  }
  const isWebtoon = comicStyle === 'webtoon';
  const rects = (PAGE_LAYOUTS[comicTemplate] || PAGE_LAYOUTS.clasico).rects;
  comicStripEl.className = (isWebtoon ? 'comic-strip' : 'comic-page') + ' style-' + comicStyle;
  comicStripEl.style.background = COMIC_STYLES[comicStyle].paper;
  if (isWebtoon){
    comicStripEl.style.gridTemplateColumns = '1fr';
    comicStripEl.style.maxWidth = '540px';
    comicStripEl.style.marginLeft = comicStripEl.style.marginRight = 'auto';
  } else {
    comicStripEl.style.gridTemplateColumns = '';
    comicStripEl.style.maxWidth = '';
    comicStripEl.style.marginLeft = comicStripEl.style.marginRight = '';
  }
  comicPanels.forEach((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'comic-panel' + (i === activePanel ? ' active' : '')
      + ' shape-' + (p.shape || 'rect') + (p.fx && p.fx !== 'none' ? ' fx-' + p.fx : '');
    b.dataset.i = i;
    b.title = 'Viñeta ' + (i+1) + ' — clic para dibujarla en el lienzo grande';
    if (!isWebtoon && rects[i]){
      const rc = rects[i];
      b.style.left = (rc[0] * 100) + '%';
      b.style.top = (rc[1] * 100) + '%';
      b.style.width = (rc[2] * 100) + '%';
      b.style.height = (rc[3] * 100) + '%';
    }
    const im = document.createElement('img');
    im.src = p.src; im.alt = 'Viñeta ' + (i+1); im.draggable = false;
    const num = document.createElement('span');
    num.className = 'panel-num'; num.textContent = i + 1;
    b.appendChild(im);
    if (p.fx && p.fx !== 'none'){
      const ov = document.createElement('div');
      ov.className = 'panel-fx fx-' + p.fx;
      b.appendChild(ov);
    }
    b.appendChild(num);
    b.addEventListener('click', () => loadPanel(i));
    comicStripEl.appendChild(b);
  });
  comicInfoEl.textContent = 'Viñetas: ' + comicPanels.length +
    ' · Página: ' + (PAGE_LAYOUTS[comicTemplate] ? PAGE_LAYOUTS[comicTemplate].name : '') +
    (activePanel >= 0 ? ' · Dibujando la #' + (activePanel+1) + ' en el lienzo de arriba' : '');
  syncPanelControls();
}

/* ---------- Cargar una viñeta en el lienzo grande ---------- */
async function loadPanel(i, skipSync){
  if (i < 0 || i >= comicPanels.length) return;
  if (!skipSync) syncActivePanel(); // guardar lo que había antes de cambiar
  const img = await loadImageEl(comicPanels[i].src);
  pushHistory();
  dctx.save(); dctx.setTransform(1,0,0,1,0,0);
  dctx.clearRect(0,0,drawCanvas.width, drawCanvas.height);
  dctx.drawImage(img, 0, 0);
  dctx.restore();
  activePanel = i;
  renderComicStrip();
  toast('💥 Viñeta #' + (i+1) + ': dibújala en el lienzo grande. Se guarda sola al terminar cada trazo.');
}

/* ---------- Elegir diseño de página (plantilla de viñetas) ---------- */
function setComicTemplate(key, silent){
  const tpl = PAGE_LAYOUTS[key] || PAGE_LAYOUTS.clasico;
  comicTemplate = PAGE_LAYOUTS[key] ? key : 'clasico';
  const n = tpl.rects.length;
  comicLayout = n;
  if (!comicInitialized){
    comicPanels = [makeFrame(drawCanvas.toDataURL('image/png'))]; // tu dibujo actual = viñeta 1
    comicInitialized = true;
    activePanel = 0;
  }
  while (comicPanels.length < n) comicPanels.push(makeFrame(getBlankSrc()));
  if (comicPanels.length > n) comicPanels.length = n;
  if (activePanel >= n) activePanel = n - 1;
  if (activePanel < 0 && n > 0) activePanel = 0;
  renderComicStrip();
  scheduleComicSave();
  if (!silent) toast('💥 Página «' + tpl.name + '» (' + n + ' viñetas). Pulsa una viñeta y dibújala arriba.');
}
document.querySelectorAll('.comic-template-btn').forEach(b =>
  b.addEventListener('click', () => setComicTemplate(b.dataset.template)));

/* ---------- Texto dentro del bocadillo ---------- */
function wrapBubbleLines(ctx, text, maxWidth, fontPx){
  ctx.font = '800 ' + fontPx + 'px "Segoe UI", system-ui, sans-serif';
  const words = text.split(/\s+/).filter(Boolean);
  const lines = []; let cur = '';
  words.forEach(w => {
    const trial = cur ? cur + ' ' + w : w;
    if (ctx.measureText(trial).width <= maxWidth || !cur) cur = trial;
    else { lines.push(cur); cur = w; }
  });
  if (cur) lines.push(cur);
  // palabra larguísima: partirla en trozos
  const out = [];
  lines.forEach(l => {
    if (ctx.measureText(l).width <= maxWidth) { out.push(l); return; }
    let part = '';
    for (const ch of l){
      if (ctx.measureText(part + ch).width > maxWidth && part){ out.push(part); part = ch; }
      else part += ch;
    }
    if (part) out.push(part);
  });
  return out.length ? out : [''];
}
function drawBubbleText(ctx, box, text){
  const x1 = Math.min(box.x1, box.x2), x2 = Math.max(box.x1, box.x2);
  const y1 = Math.min(box.y1, box.y2), y2 = Math.max(box.y1, box.y2);
  const cx = (x1+x2)/2, cy = (y1+y2)/2;
  const bw = Math.max(60, x2-x1), bh = Math.max(44, y2-y1);
  let fs = Math.max(15, Math.min(44, Math.round(bh * 0.36)));
  let lines = wrapBubbleLines(ctx, text, bw * 0.80, fs);
  while (lines.length * fs * 1.28 > bh * 1.15 && fs > 11){
    fs -= 2;
    lines = wrapBubbleLines(ctx, text, bw * 0.80, fs);
  }
  ctx.save();
  ctx.font = '800 ' + fs + 'px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#232946';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lh = fs * 1.28;
  const startY = cy - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lh));
  ctx.restore();
}

/* ---------- Entrada de texto del bocadillo (sobre el lienzo) ---------- */
const bubbleWrap  = document.getElementById('bubbleInputWrap');
const bubbleInput = document.getElementById('bubbleTextInput');
let bubbleBox = null;

function openBubbleTextEntry(a, b){
  bubbleBox = { x1:a.x, y1:a.y, x2:b.x, y2:b.y };
  const minX = Math.min(a.x,b.x), maxX = Math.max(a.x,b.x);
  const minY = Math.min(a.y,b.y), maxY = Math.max(a.y,b.y);
  bubbleWrap.style.left  = (minX / W * 100) + '%';
  bubbleWrap.style.width = Math.max(26, (maxX-minX) / W * 100) + '%';
  if (minY < 120){ // bocadillo muy arriba: poner el editorcito debajo para que no lo corte el borde
    bubbleWrap.style.top = (maxY / H * 100) + '%';
    bubbleWrap.style.transform = 'translateY(12%)';
  } else {
    bubbleWrap.style.top = (minY / H * 100) + '%';
    bubbleWrap.style.transform = 'translateY(-130%)';
  }
  bubbleWrap.hidden = false;
  bubbleInput.value = '';
  setTimeout(() => bubbleInput.focus(), 30);
}
function closeBubbleEntry(){
  bubbleWrap.hidden = true;
  bubbleBox = null;
}
function confirmBubbleText(){
  const text = bubbleInput.value.trim();
  if (text && bubbleBox){
    drawBubbleText(dctx, bubbleBox, text);
    syncActivePanel();
    toast('💬 ¡Diálogo puesto! Dibuja otro bocadillo o sigue con tu historia.');
  }
  closeBubbleEntry();
}
document.getElementById('btnBubbleOk').addEventListener('click', confirmBubbleText);
document.getElementById('btnBubbleCancel').addEventListener('click', closeBubbleEntry);
bubbleInput.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); confirmBubbleText(); } });
bubbleInput.addEventListener('pointerdown', e => e.stopPropagation());

/* ---------- Ejemplo de cómic: el gato Mishi ---------- */
function generateDemoComicSrcs(){
  const texts = ['¡Hola! Soy Mishi 🐱', '¡Hoy salí a jugar! 🎾', '¡Miren qué salto! ✨'];
  return texts.map((txt, v) => {
    const c = document.createElement('canvas');
    c.width = W * DPR; c.height = H * DPR;
    const x = c.getContext('2d');
    x.setTransform(DPR,0,0,DPR,0,0);
    x.fillStyle = '#ffffff'; x.fillRect(0,0,W,H);
    // suelo y sol
    x.strokeStyle = '#22c55e'; x.lineWidth = 10; x.lineCap = 'round';
    x.beginPath(); x.moveTo(50, 515); x.lineTo(850, 515); x.stroke();
    x.strokeStyle = '#f59e0b'; x.lineWidth = 6;
    for (let a = 0; a < Math.PI*2; a += Math.PI/5){
      x.beginPath();
      x.moveTo(110 + Math.cos(a)*54, 95 + Math.sin(a)*54);
      x.lineTo(110 + Math.cos(a)*70, 95 + Math.sin(a)*70);
      x.stroke();
    }
    x.fillStyle = '#facc15'; x.beginPath(); x.arc(110, 95, 42, 0, Math.PI*2); x.fill();
    // el gato (cabeza grande)
    const gx = 300, gy = v === 2 ? 250 : 320;
    x.fillStyle = '#fde68a'; x.strokeStyle = '#232946'; x.lineWidth = 7; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(gx-105,gy-95); x.lineTo(gx-115,gy-215); x.lineTo(gx-15,gy-130); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(gx+105,gy-95); x.lineTo(gx+115,gy-215); x.lineTo(gx+15,gy-130); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(gx, gy, 150, 135, 0, 0, Math.PI*2); x.fill(); x.stroke();
    x.fillStyle = '#232946';
    x.beginPath(); x.arc(gx-55, gy-15, 13, 0, Math.PI*2); x.fill();
    x.beginPath(); x.arc(gx+55, gy-15, 13, 0, Math.PI*2); x.fill();
    x.beginPath(); x.moveTo(gx-14, gy+32); x.lineTo(gx+14, gy+32); x.lineTo(gx, gy+50); x.closePath(); x.fill();
    x.lineWidth = 5; x.strokeStyle = '#232946';
    [[-70,30,-175,5],[-70,55,-175,60],[70,30,175,5],[70,55,175,60]].forEach(([x1,y1,x2,y2]) => {
      x.beginPath(); x.moveTo(gx+x1, gy+y1); x.lineTo(gx+x2, gy+y2); x.stroke();
    });
    if (v === 1){ // pelotita
      x.fillStyle = '#ef4444'; x.beginPath(); x.arc(620, 470, 42, 0, Math.PI*2); x.fill();
      x.strokeStyle = 'rgba(35,41,70,0.5)'; x.lineWidth = 4;
      x.beginPath(); x.arc(620, 470, 42, 0.4, 2.2); x.stroke();
    }
    if (v === 2){ // líneas de movimiento
      x.strokeStyle = '#3b82f6'; x.lineWidth = 6;
      [400,445,490].forEach(yy => { x.beginPath(); x.moveTo(120, yy); x.lineTo(200, yy); x.stroke(); });
    }
    // bocadillo con el diálogo
    const prevColor = currentColor; currentColor = '#232946';
    drawShape(x, 'bubble', {x:470,y:55}, {x:835,y:205});
    currentColor = prevColor;
    drawBubbleText(x, {x1:470,y1:55,x2:835,y2:205}, txt);
    return c.toDataURL('image/png');
  });
}
document.getElementById('btnDemoComic').addEventListener('click', async () => {
  comicLayout = 3;
  comicInitialized = true;
  comicPanels = generateDemoComicSrcs().map(src => makeFrame(src));
  activePanel = 0;
  renderComicStrip();
  await loadPanel(0, true);
  toast('✨ ¡Cómic de ejemplo listo! Pulsa otra viñeta, cambia el diálogo con 💬 Bocadillo y crea tu historia.');
});

/* ---------- Exportar la página del cómic (.png) ---------- */
document.getElementById('btnExportComic').addEventListener('click', async () => {
  syncActivePanel();
  if (!comicPanels.length){ toast('💥 Primero elige el diseño de la página (plantilla de viñetas).'); return; }
  const cfg = COMIC_STYLES[comicStyle];
  const title = document.getElementById('comicTitle').value.trim();
  const titleH = title ? 130 : 0;
  let page;

  const drawTitle = (x, pageW, margin) => {
    if (!title) return;
    x.font = cfg.titleFont;
    x.textBaseline = 'middle';
    x.textAlign = cfg.titleAlign;
    const txp = cfg.titleAlign === 'right' ? pageW - margin
              : cfg.titleAlign === 'left'  ? margin : pageW / 2;
    if (cfg.titleBg){
      const tw = x.measureText(title).width + 56;
      const bx = cfg.titleAlign === 'center' ? pageW/2 - tw/2
               : cfg.titleAlign === 'right'  ? pageW - margin - tw : margin;
      x.fillStyle = cfg.titleBg; x.fillRect(bx, margin + 12, tw, titleH - 24);
      x.strokeStyle = cfg.ink; x.lineWidth = 5; x.strokeRect(bx, margin + 12, tw, titleH - 24);
    }
    x.fillStyle = cfg.titleColor;
    x.fillText(title, txp, margin + titleH/2);
  };

  const drawPanelAt = async (x, i, tx, ty, w, h, borderScale) => {
    const src = comicPanels[i] ? comicPanels[i].src : getBlankSrc();
    const img = await loadImageEl(src);
    const shape = (comicPanels[i] && comicPanels[i].shape) || 'rect';
    const fxv = (comicPanels[i] && comicPanels[i].fx) || 'none';
    const bwI = (cfg.irregular ? Math.max(3, cfg.border + [0,5,-2,3,1,-3][i % 6]) : cfg.border) * borderScale;
    x.save();
    x.translate(tx + w/2, ty + h/2);
    if (cfg.tilt) x.rotate((i % 2 ? 1 : -1) * 0.012);
    panelShapePath(x, -w/2, -h/2, w, h, shape);
    x.clip();
    // Recorte "cover": el arte se enmarca como en un cómic real
    const ia = img.naturalWidth / img.naturalHeight, ta = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ia > ta){ sw = img.naturalHeight * ta; sx = (img.naturalWidth - sw) / 2; }
    else { sh = img.naturalWidth / ta; sy = (img.naturalHeight - sh) / 2; }
    x.drawImage(img, sx, sy, sw, sh, -w/2, -h/2, w, h);
    if (fxv === 'speed') drawSpeedLines(x, w, h, i);
    else if (fxv === 'halftone') drawHalftone(x, w, h);
    x.restore();
    x.strokeStyle = cfg.ink; x.lineWidth = bwI;
    panelShapePath(x, tx, ty, w, h, shape);
    x.stroke();
  };

  if (COMIC_STYLES[comicStyle].cols){
    // Webtoon: columna vertical continua (tiles 600×400 apilados)
    const tileW = 600, tileH = 400, gap = cfg.gap, margin = 48;
    const rows = Math.max(1, comicPanels.length);
    page = document.createElement('canvas');
    page.width = margin*2 + tileW;
    page.height = margin*2 + titleH + rows*tileH + (rows-1)*gap;
    const x = page.getContext('2d');
    x.fillStyle = cfg.paper; x.fillRect(0,0,page.width,page.height);
    drawTitle(x, page.width, margin);
    for (let i = 0; i < rows; i++){
      await drawPanelAt(x, i, margin, margin + titleH + i*(tileH+gap), tileW, tileH, 1);
    }
  } else {
    // Página real (plantilla): lienzo vertical con las viñetas en su sitio
    const PW = 1240, PH = 1680, margin = 56;
    page = document.createElement('canvas');
    page.width = PW; page.height = PH;
    const x = page.getContext('2d');
    x.fillStyle = cfg.paper; x.fillRect(0,0,PW,PH);
    drawTitle(x, PW, margin);
    const area = { x: margin, y: margin + titleH, w: PW - margin*2, h: PH - margin*2 - titleH };
    const rects = (PAGE_LAYOUTS[comicTemplate] || PAGE_LAYOUTS.clasico).rects;
    for (let i = 0; i < rects.length; i++){
      const rc = rects[i];
      await drawPanelAt(x, i,
        area.x + rc[0]*area.w, area.y + rc[1]*area.h,
        rc[2]*area.w, rc[3]*area.h, 1.9);
    }
  }
  const slug = (title || 'mi-comic').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'mi-comic';
  downloadAsset(page.toDataURL('image/png'), slug + '.png');
  toast('💾 ¡Cómic guardado como imagen! Busca “' + slug + '.png” en tus descargas.');
});

renderComicStrip();

/* ---------- Estilos de cómic 🎌🦸🇫🇷🎈 ----------
   Cada estilo cambia: marco de viñetas (tira + exportación),
   papel y tipografía del título exportado, y la paleta de
   colores con la que dibujas. */
const COMIC_STYLES = {
  manga: {
    name:'Manga', paper:'#ffffff', ink:'#111111', border:5, gap:20, tilt:false,
    titleFont:'700 66px Georgia, "Times New Roman", serif', titleAlign:'right', titleColor:'#111111', titleBg:null,
    desc:'Manga (Japón): blanco y negro, viñetas finas y título clásico a la derecha. La paleta pasa a grises — ideal para tinta y tramas (tonos).',
    palette:['#000000','#1a1a1a','#2e2e2e','#404040','#595959','#707070','#878787','#9e9e9e','#b5b5b5','#c9c9c9','#dbdbdb','#ebebeb','#f5f5f5','#ffffff','#3a3a3a','#8a8580']
  },
  americano: {
    name:'Superhéroes', paper:'#f7ecd0', ink:'#161616', border:12, gap:30, tilt:false,
    titleFont:'900 66px "Arial Black", Impact, sans-serif', titleAlign:'left', titleColor:'#161616', titleBg:'#ffcf3f',
    desc:'Superhéroes (EE. UU.): colores primarios bien saturados, marcos gruesos y papel crema de periódico.',
    palette:['#161616','#ffffff','#d62828','#2251c9','#ffcf3f','#2a9d8f','#f77f00','#ef476f','#4361ee','#ffd60a','#06d6a0','#8338ec','#ff8500','#7209b7','#4cc9f0','#80ed99','#f72585','#560bad']
  },
  franco: {
    name:'Franco-belga', paper:'#fffdf5', ink:'#20242a', border:7, gap:24, tilt:false,
    titleFont:'700 62px "Comic Sans MS", "Segoe Print", cursive', titleAlign:'center', titleColor:'#274156', titleBg:null,
    desc:'Franco-belga: línea clara y colores pastel suaves, marcos redondeados y título amable centrado.',
    palette:['#20242a','#ffffff','#f4a9a8','#f7c59f','#f9e29c','#a8d5a2','#9ac1e8','#c3a6d9','#f2b8d8','#9ad1c8','#ffe3b3','#b7b7b7','#e8a2c8','#a2c8e8','#b5e7a8','#f7d08a','#d9c7ec','#8fd0c2']
  },
  humor: {
    name:'Humor infantil', paper:'#ffffff', ink:'#161616', border:9, gap:26, tilt:true,
    titleFont:'900 64px "Arial Black", Impact, sans-serif', titleAlign:'center', titleColor:'#d62828', titleBg:null,
    desc:'Humor infantil: colores arcoíris, viñetas ligeramente torcidas y título grande y divertido.',
    palette:['#161616','#ffffff','#ff5964','#ff9f1c','#ffe74c','#35d461','#35a7ff','#c77dff','#ff6b9d','#4ecdc4','#95d46a','#ffd23f','#ff8fa3','#ffa62b','#7bd88f','#4cc9f0','#b388ff','#f15bb5']
  },
  clasico: {
    name:'Tira clásica', paper:'#f4f1e6', ink:'#1a1a1a', border:6, gap:16, tilt:false, irregular:true,
    titleFont:'700 60px Georgia, "Times New Roman", serif', titleAlign:'center', titleColor:'#1a1a1a', titleBg:null,
    desc:'Tira clásica de periódico: blanco y negro, papel amarillento y marcos irregulares de grosores variados, como las tiras viejas de diario.',
    palette:['#141414','#000000','#2e2e2e','#454545','#666666','#8c8c8c','#b0b0b0','#d3d3d3','#e3e0d3','#f4f1e6','#ffffff','#5b5344']
  },
  webtoon: {
    name:'Webtoon vertical', paper:'#ffffff', ink:'#161616', border:7, gap:10, tilt:false, cols:1,
    titleFont:'900 62px "Arial Black", Impact, sans-serif', titleAlign:'center', titleColor:'#ef476f', titleBg:null,
    desc:'Webtoon vertical: las viñetas van una debajo de otra para leer deslizando en el celular. Al exportar, una página larga y continua.',
    palette:['#161616','#ffffff','#ff5d8f','#ff9e2c','#ffd60a','#3ddc84','#2ec4b6','#4361ee','#8338ec','#ef476f','#00bbf9','#f15bb5','#ff8fab','#ffb703','#8ac926','#1982c4','#6a4c93','#00f5d4']
  }
};

function setComicStyle(style, quiet){
  if (!COMIC_STYLES[style]) style = 'americano';
  comicStyle = style;
  const cfg = COMIC_STYLES[style];
  document.querySelectorAll('.comic-style-btn').forEach(b =>
    b.classList.toggle('selected', b.dataset.comicstyle === style));
  document.getElementById('comicStyleDesc').textContent = cfg.desc;
  buildPalette(cfg.palette);
  if (!cfg.palette.some(c => c.toLowerCase() === currentColor.toLowerCase())) setColor(cfg.palette[0]);
  else setColor(currentColor);
  document.body.dataset.comicStyle = style;
  renderComicStrip();
  try { localStorage.setItem('dibujoFacilComicStyle', style); } catch(_){}
  scheduleComicSave();
  if (!quiet) toast('💥 Estilo ' + cfg.name + ': paleta de colores y marcos de viñetas actualizados.');
}
document.querySelectorAll('.comic-style-btn').forEach(b =>
  b.addEventListener('click', () => setComicStyle(b.dataset.comicstyle)));
let savedComicStyle = 'americano';
try { savedComicStyle = localStorage.getItem('dibujoFacilComicStyle') || 'americano'; } catch(_){}
setComicStyle(savedComicStyle, true);

/* ============================================================
   MODOS DE DIBUJO: MOUSE 🖱️ · LÁPIZ TÁCTIL ✏️ · DEDO 👆
   - Automático: usa el perfil según el dispositivo real
     (Pointer Events reporta pointerType: mouse / pen / touch).
   - Lápiz: presión sensible 🎚️, anillo guía al pasar sin
     tocar, botón lateral = borrador, rechazo de palma.
   - Dedo: el trazo se dibuja desplazado hacia arriba para
     poder ver la punta (ajustable 0–50 px).
   ============================================================ */
let inputMode = 'auto';       // auto | mouse | pen | touch
let fingerOffset = 24;        // px de pantalla
let activePointerId = null;
let activePointerType = null;
let lastWidth = null;

const brushCursorEl = document.getElementById('brushCursor');
const inputStatusEl = document.getElementById('inputStatus');
const chkPressureEl = document.getElementById('chkPressure');

function resolveProfile(pointerType){
  const kind = pointerType === 'pen' ? 'pen' : pointerType === 'touch' ? 'touch' : 'mouse';
  if (inputMode === 'mouse') return { pressure:false, offset:0, hover:true,  eraseButton:false, kind:'mouse' };
  if (inputMode === 'pen')   return { pressure:chkPressureEl.checked, offset:0, hover:true,  eraseButton:true,  kind:'pen' };
  if (inputMode === 'touch') return { pressure:false, offset:fingerOffset, hover:false, eraseButton:false, kind:'touch' };
  // Automático
  if (kind === 'pen')   return { pressure:chkPressureEl.checked, offset:0, hover:true,  eraseButton:true,  kind:'pen' };
  if (kind === 'touch') return { pressure:false, offset:fingerOffset, hover:false, eraseButton:false, kind:'touch' };
  return { pressure:false, offset:0, hover:true, eraseButton:false, kind:'mouse' };
}

/* Botón barril/lateral del lápiz (buttons & 32) = borrador momentáneo */
function effectiveTool(e){
  const prof = resolveProfile(e.pointerType);
  if (prof.eraseButton && e.pointerType === 'pen' && (e.buttons & 32)) return 'eraser';
  return tool;
}

/* Posición ajustada: con dedo, se dibuja por encima del contacto */
function adjustedPos(e, basePos){
  const prof = resolveProfile(e.pointerType);
  const pos = basePos || getPos(e);
  if (!prof.offset) return pos;
  const rect = drawCanvas.getBoundingClientRect();
  const scale = W / rect.width; // px de pantalla → px lógicos
  return { x: pos.x, y: Math.max(0, pos.y - prof.offset * scale) };
}

/* Ancho efectivo: con presión del lápiz varía suavizado (fuerte = grueso) */
function effWidth(e, effTool, dist, dye){
  let base = (effTool === 'eraser') ? Math.max(brushSize * 2, 14) : brushSize;
  const prof = resolveProfile(e.pointerType);
  if (effTool === 'brush'){
    if (brushType === 'mina') base *= 0.55;
    else if (brushType === 'plumon') base *= 1.7;
    else if (brushType === 'pincel'){
      const d = (typeof dist === 'number') ? dist : 0;
      const speedF = d > 0 ? Math.max(0.4, Math.min(1.9, 16 / Math.max(d, 1))) : 1.15;
      base *= speedF;
      if (!prof.pressure){
        const t = Math.max(1.2, base);
        return lastWidth ? (lastWidth * 0.5 + t * 0.5) : t;
      }
    } else if (brushType === 'tinta'){
      // Pluma: baja = grueso, sube = fino (según el desplazamiento vertical)
      const d = (typeof dist === 'number') ? dist : 0;
      let f = 1.15;
      if (d > 0 && typeof dye === 'number'){
        const dn = Math.max(-1, Math.min(1, dye / d));
        f = Math.max(0.35, 0.8 + 0.55 * dn);
      }
      base *= f;
      if (!prof.pressure){
        const t = Math.max(1.1, base);
        return lastWidth ? (lastWidth * 0.45 + t * 0.55) : t;
      }
    }
  }
  if (!prof.pressure) return base;
  const pr = (typeof e.pressure === 'number' && e.pressure > 0) ? e.pressure : 0.5;
  const target = Math.max(1.2, base * (0.25 + pr * 1.5));
  return lastWidth ? (lastWidth * 0.55 + target * 0.45) : target;
}

function drawInitialDot(pos, effTool, w){
  dctx.save();
  dctx.globalAlpha = effTool === 'eraser' ? 1
    : brushType === 'mina' ? 0.55 : brushType === 'plumon' ? 0.97
    : brushType === 'tinta' ? 0.96 : brushType === 'pincel' ? 0.92 : 0.85;
  dctx.fillStyle = (effTool === 'eraser') ? '#ffffff' : currentColor;
  dctx.beginPath(); dctx.arc(pos.x, pos.y, Math.max(0.6, w / 2), 0, Math.PI * 2); dctx.fill();
  dctx.restore();
}

/* Anillo guía del tamaño del trazo (mouse y lápiz, también sin tocar) */
function updateBrushCursor(e, rawPos, effToolOverride){
  if (!e || !e.clientX) return;
  const prof = resolveProfile(e.pointerType);
  if (!prof.hover || tool === 'fill' || tool === 'bubble'){ brushCursorEl.hidden = true; return; }
  const pos = rawPos || getPos(e);
  const rect = drawCanvas.getBoundingClientRect();
  const scale = rect.width / W;
  const t = effToolOverride || effectiveTool(e);
  const w = (t === 'eraser') ? Math.max(brushSize * 2, 14)
    : brushSize * (brushType === 'mina' ? 0.55 : brushType === 'plumon' ? 1.7 : brushType === 'tinta' ? 1.15 : 1);
  const d = Math.max(5, w * scale);
  brushCursorEl.hidden = false;
  brushCursorEl.className = (t === 'eraser') ? 'eraser' : '';
  brushCursorEl.style.width = d + 'px';
  brushCursorEl.style.height = d + 'px';
  brushCursorEl.style.left = (pos.x * scale) + 'px';
  brushCursorEl.style.top = (pos.y * scale) + 'px';
  brushCursorEl.style.borderColor = (t !== 'eraser' && currentColor !== '#ffffff')
    ? currentColor : 'rgba(35,41,70,.55)';
}
drawCanvas.addEventListener('pointerleave', () => { brushCursorEl.hidden = true; });
drawCanvas.addEventListener('contextmenu', e => e.preventDefault()); // menú largo táctil fuera del lienzo

/* Aviso del dispositivo en uso (solo cuando cambia) */
let lastStatusText = '';
function noteInputDevice(e){
  if (!e) return;
  const kind = e.pointerType === 'pen' ? 'pen' : e.pointerType === 'touch' ? 'touch' : 'mouse';
  const prof = resolveProfile(kind);
  const label = kind === 'pen' ? '✏️ Lápiz táctil' : kind === 'touch' ? '👆 Dedo' : '🖱️ Mouse';
  const extra = prof.pressure ? ' · presión 🎚️' : prof.offset ? ' · trazo ↑ desplazado' : '';
  const txt = label + extra + (inputMode === 'auto' ? ' (auto)' : '');
  if (txt !== lastStatusText){ lastStatusText = txt; inputStatusEl.textContent = txt; }
}

/* Selector de modo de dibujo */
document.querySelectorAll('#inputModeRow .tool-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    inputMode = btn.dataset.inputmode;
    document.querySelectorAll('#inputModeRow .tool-btn').forEach(b =>
      b.classList.toggle('selected', b === btn));
    lastStatusText = '';
    const names = { auto:'🤖 Automático: detecta mouse, lápiz o dedo al dibujar.',
                    mouse:'🖱️ Modo mouse activado.', pen:'✏️ Modo lápiz táctil: presión y botón borrador listos.',
                    touch:'👆 Modo dedo activado: el trazo se dibuja por encima de tu dedo.' };
    inputStatusEl.textContent = names[inputMode];
    if (inputMode !== 'auto') lastStatusText = names[inputMode];
  });
});
document.getElementById('fingerOffsetRange').addEventListener('input', e => {
  fingerOffset = +e.target.value;
  document.getElementById('fingerOffsetVal').textContent = fingerOffset + ' px';
});

/* ============================================================
   FACILIDAD DE USO: modos simples + bienvenida guiada
   Cada modo muestra solo lo necesario:
   🎓 Aprender (lecciones) · ✏️ Dibujar (solo lienzo)
   🎬 Animar · 💥 Cómic
   ============================================================ */
const btnUndoFloatEl = document.getElementById('btnUndoFloat');
btnUndoFloatEl.addEventListener('click', undo);

function flashEl(el){
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth; // reiniciar la animación
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1400);
}

function setMode(mode, opts){
  opts = opts || {};
  document.body.dataset.mode = mode;
  document.querySelectorAll('.mode-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.mode === mode));
  if (mode !== 'learn' && currentLesson) exitTutorial(true);
  try { localStorage.setItem('dibujoFacilModo', mode); } catch(_){}
  if (opts.scroll === false) return;
  const targets = {
    learn:  document.getElementById('lessonsPanel'),
    draw:   document.querySelector('.editor'),
    anim:   document.getElementById('animPanel'),
    comic:  document.getElementById('comicPanelSec')
  };
  const el = targets[mode];
  setTimeout(() => {
    if (el){ el.scrollIntoView({ behavior:'smooth', block:'start' }); flashEl(el); }
  }, 40);
}
document.querySelectorAll('.mode-tab').forEach(t =>
  t.addEventListener('click', () => setMode(t.dataset.mode)));

/* Acciones rápidas del cartel de bienvenida */
document.querySelectorAll('[data-banner]').forEach(btn => {
  btn.addEventListener('click', () => {
    const a = btn.dataset.banner;
    document.getElementById('welcomeBanner').hidden = true;
    if (a === 'learn'){ setMode('learn', { scroll:false }); startLesson('gato'); }
    else if (a === 'draw'){ setMode('draw'); toast('✏️ Lienzo libre: dibuja lo que quieras. Si te equivocas, ↩️ Deshacer.'); }
    else if (a === 'anim'){
      setMode('anim', { scroll:false });
      if (!frames.length) document.getElementById('btnDemoAnim').click();
      const el = document.getElementById('animPanel');
      el.scrollIntoView({ behavior:'smooth', block:'start' }); flashEl(el);
    }
    else if (a === 'comic'){
      setMode('comic', { scroll:false });
      if (!comicPanels.length) document.getElementById('btnDemoComic').click();
      const el = document.getElementById('comicPanelSec');
      el.scrollIntoView({ behavior:'smooth', block:'start' }); flashEl(el);
    }
  });
});

/* Pantalla de bienvenida (solo la primera vez) + botón ❓ Ayuda */
const welcomeModal = document.getElementById('welcomeModal');
let welcomeSeenBefore = false;
try { welcomeSeenBefore = !!localStorage.getItem('dibujoFacilVisto'); } catch(_){}
let savedMode = 'learn';
try { savedMode = localStorage.getItem('dibujoFacilModo') || 'learn'; } catch(_){}
if (!['learn','draw','anim','comic'].includes(savedMode)) savedMode = 'learn';
setMode(savedMode, { scroll:false });
if (!welcomeSeenBefore) welcomeModal.hidden = false;

document.getElementById('btnHelp').addEventListener('click', () => { welcomeModal.hidden = false; });
welcomeModal.addEventListener('click', e => { if (e.target === welcomeModal) welcomeModal.hidden = true; });

document.querySelectorAll('[data-welcome]').forEach(btn => {
  btn.addEventListener('click', () => {
    const m = btn.dataset.welcome;
    welcomeModal.hidden = true;
    try { localStorage.setItem('dibujoFacilVisto', '1'); } catch(_){}
    if (m === 'learn'){
      setMode('learn', { scroll:false });
      if (!welcomeSeenBefore) startLesson('gato');
      else { const el = document.getElementById('lessonsPanel'); el.scrollIntoView({ behavior:'smooth' }); flashEl(el); }
    } else if (m === 'draw'){
      setMode('draw');
    } else if (m === 'anim'){
      setMode('anim', { scroll:false });
      if (!frames.length) document.getElementById('btnDemoAnim').click();
      const el = document.getElementById('animPanel');
      el.scrollIntoView({ behavior:'smooth', block:'start' }); flashEl(el);
      if (!welcomeSeenBefore) setTimeout(() => openPlayer(), 700);
    } else if (m === 'comic'){
      setMode('comic', { scroll:false });
      if (!comicPanels.length) document.getElementById('btnDemoComic').click();
      const el = document.getElementById('comicPanelSec');
      el.scrollIntoView({ behavior:'smooth', block:'start' }); flashEl(el);
    }
  });
});

/* ============================================================
   ESCANEAR DIBUJOS A MANO 📷 → digitalizar en el navegador
   Foto/imagen → giro/encuadre → brillo/contraste →
   · color: tal cual ajustada
   · bw:    umbral blanco y negro (como escáner)
   · lines: fondo del papel transparente, solo las líneas
   Se puede usar en el lienzo (calcar, colorear con relleno,
   animar fotograma a fotograma, viñetas) o descargar.
   ============================================================ */
let scanSourceImg = null;
const scanModalEl   = document.getElementById('scanModal');
const scanFileInput = document.getElementById('scanFileInput');
const scanCanvas    = document.getElementById('scanPreviewCanvas');
scanCanvas.width = W * DPR; scanCanvas.height = H * DPR;
const sctx2 = scanCanvas.getContext('2d');
const scanTmp = document.createElement('canvas');
scanTmp.width = W * DPR; scanTmp.height = H * DPR;
const scanTmpCtx = scanTmp.getContext('2d', { willReadFrequently: true });

const scanEls = {
  mode:      document.getElementById('scanMode'),
  threshold: document.getElementById('scanThreshold'),
  rotate:    document.getElementById('scanRotate'),
  zoom:      document.getElementById('scanZoom'),
  bright:    document.getElementById('scanBright'),
  contrast:  document.getElementById('scanContrast'),
  thrLabel:  document.getElementById('scanThrLabel'),
  thrVal:    document.getElementById('scanThrVal'),
  rotVal:    document.getElementById('scanRotVal'),
  zoomVal:   document.getElementById('scanZoomVal'),
  briVal:    document.getElementById('scanBriVal'),
  conVal:    document.getElementById('scanConVal')
};
const clamp255 = v => Math.max(0, Math.min(255, v));

/* Procesa la foto y muestra el resultado en la vista previa */
function processAndShowScan(){
  if (!scanSourceImg) return;
  const mode = scanEls.mode.value;
  const rot  = +scanEls.rotate.value;
  const zoom = +scanEls.zoom.value;
  const bri  = +scanEls.bright.value;
  const conF = Math.max(0.05, 1 + (+scanEls.contrast.value) / 100);
  const thr  = +scanEls.threshold.value;

  scanEls.thrVal.textContent  = thr;
  scanEls.rotVal.textContent  = rot + '°';
  scanEls.zoomVal.textContent = zoom + '%';
  scanEls.briVal.textContent  = scanEls.bright.value;
  scanEls.conVal.textContent  = scanEls.contrast.value;
  scanEls.thrLabel.style.opacity = (mode === 'color') ? .35 : 1;
  scanEls.threshold.disabled = (mode === 'color');

  renderScanToTmp();
  const x = scanTmpCtx;

  const imgData = x.getImageData(0, 0, scanTmp.width, scanTmp.height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4){
    let r = (d[i]   - 128) * conF + 128 + bri;
    let g = (d[i+1] - 128) * conF + 128 + bri;
    let b = (d[i+2] - 128) * conF + 128 + bri;
    if (mode === 'color'){
      d[i] = clamp255(r); d[i+1] = clamp255(g); d[i+2] = clamp255(b); d[i+3] = 255;
    } else {
      const lum = 0.299 * clamp255(r) + 0.587 * clamp255(g) + 0.114 * clamp255(b);
      if (mode === 'bw'){
        const v = lum > thr ? 255 : 0;
        d[i] = v; d[i+1] = v; d[i+2] = v; d[i+3] = 255;
      } else { // lines: papel transparente, líneas con bordes suaves
        const a = Math.max(0, Math.min(1, (thr + 45 - lum) / 90));
        d[i] = 22; d[i+1] = 24; d[i+2] = 30; d[i+3] = Math.round(a * 255);
      }
    }
  }
  x.putImageData(imgData, 0, 0);

  sctx2.setTransform(1,0,0,1,0,0);
  sctx2.clearRect(0, 0, scanCanvas.width, scanCanvas.height);
  sctx2.drawImage(scanTmp, 0, 0);
}

/* Desplazamiento para centrar el dibujo (lo calcula la digitalización automática) */
let scanOffsetX = 0, scanOffsetY = 0;

/* Dibuja la foto (con giro/zoom/desplazamiento actuales) en el lienzo temporal */
function renderScanToTmp(){
  const x = scanTmpCtx;
  const rot = +scanEls.rotate.value, zoom = +scanEls.zoom.value;
  x.setTransform(DPR,0,0,DPR,0,0);
  x.fillStyle = '#ffffff'; x.fillRect(0,0,W,H);
  x.save();
  x.translate(W/2 + scanOffsetX, H/2 + scanOffsetY);
  x.rotate(rot * Math.PI / 180);
  const fit = Math.min(W / scanSourceImg.naturalWidth, H / scanSourceImg.naturalHeight) * (zoom / 100);
  const dw = scanSourceImg.naturalWidth * fit, dh = scanSourceImg.naturalHeight * fit;
  x.drawImage(scanSourceImg, -dw/2, -dh/2, dw, dh);
  x.restore();
}

/* Estima el giro de la foto: prueba ángulos y elige el que alinea mejor las líneas
   (máxima varianza de la suma de oscuridad por fila: método de perfil de proyección) */
function estimateSkewAngle(){
  const iw = scanSourceImg.naturalWidth, ih = scanSourceImg.naturalHeight;
  if (!iw || !ih) return 0;
  const sc = Math.min(1, 480 / iw);
  const ew = Math.max(160, Math.round(iw * sc)), eh = Math.max(120, Math.round(ih * sc));
  const base = document.createElement('canvas'); base.width = ew; base.height = eh;
  const bx = base.getContext('2d', { willReadFrequently: true });
  bx.fillStyle = '#ffffff'; bx.fillRect(0,0,ew,eh);
  bx.drawImage(scanSourceImg, 0, 0, ew, eh);
  const scoreFor = ang => {
    const t = document.createElement('canvas'); t.width = ew; t.height = eh;
    const tx = t.getContext('2d', { willReadFrequently: true });
    tx.fillStyle = '#ffffff'; tx.fillRect(0,0,ew,eh);
    tx.translate(ew/2, eh/2); tx.rotate(ang * Math.PI / 180);
    tx.drawImage(base, -ew/2, -eh/2);
    const d = tx.getImageData(0, 0, ew, eh).data;
    const rows = new Float64Array(eh);
    for (let yy = 0; yy < eh; yy++){
      let s = 0; const off = yy * ew * 4;
      for (let xx = 0; xx < ew; xx++){
        const i = off + xx * 4;
        const lum = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
        if (lum < 205) s += (205 - lum);
      }
      rows[yy] = s;
    }
    let m = 0; for (const v of rows) m += v; m /= eh;
    let s2 = 0; for (const v of rows) s2 += (v - m) * (v - m);
    return s2;
  };
  let best = 0, bestScore = -1;
  for (let a = -12; a <= 12; a += 1){ const s = scoreFor(a); if (s > bestScore){ bestScore = s; best = a; } }
  if (bestScore <= 0) return 0; // imagen vacía: sin giro
  for (let a = best - 1; a <= best + 1.001; a += 0.25){ const s = scoreFor(a); if (s > bestScore){ bestScore = s; best = a; } }
  return Math.round(best * 4) / 4;
}

/* Umbral óptimo de Otsu a partir del histograma de luminancia */
function otsuFromHist(hist, total){
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, maxVar = -1, thr = 140;
  for (let t = 0; t < 256; t++){
    wB += hist[t]; if (!wB) continue;
    const wF = total - wB; if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar){ maxVar = between; thr = t; }
  }
  return Math.max(60, Math.min(230, thr));
}
function histPercentile(hist, total, q){
  let need = q * total, acc = 0;
  for (let i = 0; i < 256; i++){ acc += hist[i]; if (acc >= need) return i; }
  return 255;
}

/* ✨ DIGITALIZACIÓN AUTOMÁTICA en un clic:
   1) endereza la foto, 2) ajusta brillo/contraste (niveles), 3) umbral de Otsu,
   4) recorta el papel sobrante centrando el dibujo (zoom + desplazamiento). */
function autoDigitize(){
  if (!scanSourceImg){ toast('📷 Primero elige la foto de tu dibujo.'); return; }
  const ang = estimateSkewAngle();

  scanEls.rotate.value = ang;
  scanEls.zoom.value = 100;
  scanOffsetX = 0; scanOffsetY = 0;
  renderScanToTmp();

  const idata = scanTmpCtx.getImageData(0, 0, scanTmp.width, scanTmp.height);
  const d = idata.data;
  const npix = scanTmp.width * scanTmp.height;
  const hist = new Float64Array(256);
  const lums = new Float32Array(npix);
  for (let i = 0, p = 0; i < d.length; i += 4, p++){
    const lum = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
    lums[p] = lum;
    hist[Math.max(0, Math.min(255, Math.round(lum)))]++;
  }
  // Niveles automáticos: estirar el rango p2..p98 hasta casi negro/blanco
  const pLow = histPercentile(hist, npix, 0.02), pHigh = histPercentile(hist, npix, 0.98);
  let conF = (pHigh - pLow) >= 20 ? (215 / (pHigh - pLow)) : 1;
  conF = Math.max(0.6, Math.min(2.2, conF));
  let bri = -98 - (pLow - 128) * conF;
  bri = Math.max(-80, Math.min(80, bri));
  scanEls.bright.value = Math.round(bri);
  scanEls.contrast.value = Math.round(Math.max(-80, Math.min(80, (conF - 1) * 100)));
  const conF2 = 1 + (+scanEls.contrast.value) / 100, bri2 = +scanEls.bright.value;

  // Umbral de Otsu sobre la imagen ya nivelada + caja del dibujo (recorte)
  const hist2 = new Float64Array(256);
  const pxW = scanTmp.width;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, ink = 0;
  const thr0 = otsuFromHist((() => {
    for (let p = 0; p < npix; p++){
      const lv = clamp255((lums[p] - 128) * conF2 + 128 + bri2);
      hist2[Math.round(lv)]++;
    }
    return hist2;
  })(), npix);
  scanEls.threshold.value = thr0;
  for (let p = 0; p < npix; p++){
    const lv = clamp255((lums[p] - 128) * conF2 + 128 + bri2);
    if (lv < thr0){
      ink++;
      const x = p % pxW, y = Math.floor(p / pxW);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (ink > npix * 0.0005 && isFinite(minX)){
    const bw = (maxX - minX) / DPR, bh = (maxY - minY) / DPR;
    const cx = ((minX + maxX) / 2) / DPR, cy = ((minY + maxY) / 2) / DPR;
    if (bw > 30 && bh > 30){
      const k = Math.max(1, Math.min(2.4, Math.min(W / bw, H / bh) * 0.92));
      scanEls.zoom.value = Math.round(Math.max(60, Math.min(240, 100 * k)));
      const kReal = (+scanEls.zoom.value) / 100;
      scanOffsetX = -(cx - W/2) * kReal;
      scanOffsetY = -(cy - H/2) * kReal;
    }
  }

  processAndShowScan();
  toast('✨ ¡Digitalizado automáticamente!' +
    (ang ? ` Giré la foto ${ang}° para enderezarla,` : '') +
    ' recorté el papel sobrante y ajusté las líneas. Si quieres, sigue retocando con los controles.');
}

function openScanImageFile(file){
  if (!file || !file.type || !file.type.startsWith('image/')){
    toast('📷 Elige una foto o imagen de tu dibujo en papel.');
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    scanSourceImg = img;
    scanEls.mode.value = 'lines';
    scanEls.threshold.value = 140;
    scanEls.rotate.value = 0;
    scanEls.zoom.value = 100;
    scanEls.bright.value = 0;
    scanEls.contrast.value = 0;
    scanOffsetX = 0; scanOffsetY = 0;
    scanModalEl.hidden = false;
    autoDigitize(); // ✨ al cargar la foto, digitalizarla sola
  };
  img.onerror = () => toast('😕 No se pudo leer esa imagen. Prueba con otra foto.');
  img.src = url;
}

document.getElementById('btnScan').addEventListener('click', () => scanFileInput.click());
document.getElementById('btnScanAgain').addEventListener('click', () => scanFileInput.click());
scanFileInput.addEventListener('change', () => {
  if (scanFileInput.files && scanFileInput.files[0]) openScanImageFile(scanFileInput.files[0]);
  scanFileInput.value = '';
});
['mode','threshold','rotate','zoom','bright','contrast'].forEach(k => {
  const handler = () => {
    if (k === 'rotate' || k === 'zoom'){ scanOffsetX = 0; scanOffsetY = 0; } // ajuste manual: recentrar
    processAndShowScan();
  };
  scanEls[k].addEventListener('input', handler);
  scanEls[k].addEventListener('change', handler);
});
document.getElementById('btnScanAuto').addEventListener('click', autoDigitize);

document.getElementById('btnScanCancel').addEventListener('click', () => { scanModalEl.hidden = true; });
scanModalEl.addEventListener('click', e => { if (e.target === scanModalEl) scanModalEl.hidden = true; });

document.getElementById('btnScanDownload').addEventListener('click', () => {
  if (!scanSourceImg) return;
  processAndShowScan();
  downloadAsset(scanTmp.toDataURL('image/png'), 'dibujo-escaneado.png');
  toast('💾 Escaneo guardado como imagen (PNG transparente si elegiste “Líneas”).');
});

document.getElementById('btnScanApply').addEventListener('click', () => {
  if (!scanSourceImg){ toast('📷 Primero elige la foto de tu dibujo.'); return; }
  processAndShowScan();
  pushHistory();
  dctx.save(); dctx.setTransform(1,0,0,1,0,0);
  dctx.drawImage(scanTmp, 0, 0);
  dctx.restore();
  syncActivePanel();
  scanModalEl.hidden = true;
  toast(scanEls.mode.value === 'lines'
    ? '✏️ ¡Digitalizado! Ahora puedes calcarlo con el lápiz o colorear cada parte con 🪣 Relleno.'
    : '📷 Foto aplicada al lienzo. Puedes dibujar sobre ella y mejorarla, o escanear otra versión cuando quieras.');
});

/* Arrastrar una imagen sobre el lienzo, o pegarla con Ctrl+V */
const canvasWrapEl = document.getElementById('canvasWrap');
['dragenter','dragover'].forEach(ev => canvasWrapEl.addEventListener(ev, e => {
  e.preventDefault();
  canvasWrapEl.classList.add('drag-over');
}));
canvasWrapEl.addEventListener('dragleave', () => canvasWrapEl.classList.remove('drag-over'));
canvasWrapEl.addEventListener('drop', e => {
  e.preventDefault();
  canvasWrapEl.classList.remove('drag-over');
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) openScanImageFile(f);
});
document.addEventListener('paste', e => {
  const items = e.clipboardData && e.clipboardData.items ? [...e.clipboardData.items] : [];
  const item = items.find(i => i.type.startsWith('image/'));
  if (item) openScanImageFile(item.getAsFile());
});

/* ============================================================
   TIPOS DE TRAZO 🖍️ para la herramienta lápiz:
   · mina:   fino, translúcido y con grano (grafito)
   · normal: lápiz habitual, leve textura
   · plumon: grueso, sólido y redondeado
   · pincel: ancho según velocidad (rápido = fino, lento = grueso)
   Todos se combinan con la presión del lápiz táctil si está activa.
   ============================================================ */
let brushType = 'normal';

function drawBrushSegment(from, to, w, color, effTool){
  dctx.save();
  dctx.strokeStyle = color;
  dctx.lineCap = 'round'; dctx.lineJoin = 'round';
  if (effTool === 'brush' && brushType === 'mina'){
    dctx.globalAlpha = 0.5;
    dctx.lineWidth = Math.max(1, w);
    for (let k = 0; k < 2; k++){
      const jx = (Math.random() - 0.5) * 1.7, jy = (Math.random() - 0.5) * 1.7;
      dctx.beginPath();
      dctx.moveTo(from.x + jx, from.y + jy);
      dctx.lineTo(to.x + jx, to.y + jy);
      dctx.stroke();
    }
  } else if (effTool === 'brush' && brushType === 'normal'){
    dctx.globalAlpha = 0.85;
    dctx.lineWidth = Math.max(1, w);
    dctx.beginPath(); dctx.moveTo(from.x, from.y); dctx.lineTo(to.x, to.y); dctx.stroke();
    dctx.globalAlpha = 0.28;
    dctx.lineWidth = Math.max(1, w * 0.7);
    const jx = (Math.random() - 0.5) * 1.2, jy = (Math.random() - 0.5) * 1.2;
    dctx.beginPath();
    dctx.moveTo(from.x + jx, from.y + jy);
    dctx.lineTo(to.x + jx, to.y + jy);
    dctx.stroke();
  } else if (effTool === 'brush' && brushType === 'tinta'){
    // Núcleo de tinta + halo húmedo alrededor
    dctx.strokeStyle = color;
    dctx.globalAlpha = 0.22;
    dctx.lineWidth = Math.max(1.2, w * 1.25);
    dctx.beginPath(); dctx.moveTo(from.x, from.y); dctx.lineTo(to.x, to.y); dctx.stroke();
    dctx.globalAlpha = 0.96;
    dctx.lineWidth = Math.max(1, w * 0.82);
    dctx.beginPath(); dctx.moveTo(from.x, from.y); dctx.lineTo(to.x, to.y); dctx.stroke();
  } else {
    dctx.globalAlpha = effTool === 'eraser' ? 1
      : brushType === 'plumon' ? 0.97 : brushType === 'pincel' ? 0.92 : 0.85;
    dctx.lineWidth = Math.max(1, w);
    dctx.beginPath(); dctx.moveTo(from.x, from.y); dctx.lineTo(to.x, to.y); dctx.stroke();
  }
  dctx.restore();
}

function refreshSizePreviewDot(){
  const mult = brushType === 'mina' ? 0.55 : brushType === 'plumon' ? 1.7 : brushType === 'tinta' ? 1.15 : 1;
  const d = Math.max(3, Math.min(32, brushSize * mult * 0.9));
  sizeDot.style.width = d + 'px'; sizeDot.style.height = d + 'px';
}
document.querySelectorAll('#brushTypeRow .tool-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    brushType = btn.dataset.brushtype;
    document.querySelectorAll('#brushTypeRow .tool-btn').forEach(b =>
      b.classList.toggle('selected', b === btn));
    refreshSizePreviewDot();
    const names = {
      mina:'✏️ Mina fina: trazo delgado y con grano, como lápiz de grafito.',
      normal:'🖍️ Lápiz normal: el de siempre, con leve textura.',
      plumon:'🖊️ Plumón: trazo grueso, sólido y redondeado. ¡Ideal para contornos!',
      pincel:'🖌️ Pincel: rápido = fino, despacio = grueso (y con presión, más aún).',
      tinta:'🖋️ Tinta: pluma que engrosa al bajar y afina al subir, con halo de tinta húmeda. ¡Ideal para letras y contornos entintados!'
    };
    toast(names[brushType]);
  });
});

/* ============================================================
   ZOOM DEL LIENZO 🔍 (50%–400%) para dibujar con detalle:
   botones ➖/％/➕, Ctrl+rueda sobre el lienzo y Ctrl + / − / 0.
   Al ampliar, el lienzo se desplaza con las barras del marco.
   ============================================================ */
const ZOOM_LEVELS = [50, 75, 100, 125, 150, 200, 250, 300, 400, 600, 800];
let zoomPct = 100; // continuo: la pinza táctil lo mueve entre 50 y 800
const canvasStageEl = document.getElementById('canvasStage');
const btnZoomResetEl = document.getElementById('btnZoomReset');

function applyZoom(){
  const z = Math.round(zoomPct);
  canvasStageEl.style.width = (z === 100) ? '' : z + '%'; // 100% = hoja completa ajustada a pantalla
  btnZoomResetEl.textContent = z + '%';
  document.getElementById('btnZoomOut').disabled = z <= 50;
  document.getElementById('btnZoomIn').disabled = z >= 800;
  if (typeof brushCursorEl !== 'undefined') brushCursorEl.hidden = true;
}
function stepZoom(dir){
  const target = dir > 0
    ? ZOOM_LEVELS.find(v => v > zoomPct + 0.01)
    : [...ZOOM_LEVELS].reverse().find(v => v < zoomPct - 0.01);
  zoomPct = (target === undefined) ? (dir > 0 ? 800 : 50) : target;
  applyZoom();
}
document.getElementById('btnZoomIn').addEventListener('click', () => stepZoom(1));
document.getElementById('btnZoomOut').addEventListener('click', () => stepZoom(-1));
btnZoomResetEl.addEventListener('click', () => { zoomPct = 100; applyZoom(); });
canvasWrapEl.addEventListener('wheel', e => {
  if (e.ctrlKey){ e.preventDefault(); stepZoom(e.deltaY < 0 ? 1 : -1); }
}, { passive: false });
window.addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key === '+' || e.key === '='){ e.preventDefault(); stepZoom(1); }
  else if (e.key === '-'){ e.preventDefault(); stepZoom(-1); }
  else if (e.key === '0'){ e.preventDefault(); zoomIdx = 2; applyZoom(); }
});
applyZoom();

/* ============================================================
   PROYECTOS POR PERSONA 📁 (funciona igual en web, PC y APK:
   todo vive en el localStorage del dispositivo, sin cuentas)
   - Perfiles: cada persona con sus proyectos y sus lecciones
     completadas guardadas por separado.
   - Proyectos: lienzos con nombre; se crean, se abren, se
     renombran y se borran. El activo se autoguardada al dibujar.
   ============================================================ */
const PROJECTS_KEY = 'dibujoFacilProyectosV1';
let profilesStore = null;
let currentProfile = 'Mi perfil';
const projectsModalEl = document.getElementById('projectsModal');
const btnProjectsEl = document.getElementById('btnProjects');

function defaultProfileData(){ return { completed: [], projects: [], activeProjectId: null }; }
function projUid(){ return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function currentProfileData(){
  if (!profilesStore) return null;
  if (!profilesStore.profiles[currentProfile]) profilesStore.profiles[currentProfile] = defaultProfileData();
  return profilesStore.profiles[currentProfile];
}
function persistProfiles(){
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(profilesStore)); return true; }
  catch(_){ return false; }
}
function saveProfileProgress(){
  const prof = currentProfileData();
  if (!prof) return;
  prof.completed = [...completedLessons];
  persistProfiles();
}
function activeProject(){
  const prof = currentProfileData();
  return prof ? prof.projects.find(p => p.id === prof.activeProjectId) || null : null;
}

function loadProfilesStore(){
  try { profilesStore = JSON.parse(localStorage.getItem(PROJECTS_KEY) || 'null'); } catch(_){ profilesStore = null; }
  if (!profilesStore || typeof profilesStore !== 'object' || !profilesStore.profiles){
    profilesStore = { currentProfile: 'Mi perfil', profiles: { 'Mi perfil': defaultProfileData() } };
    try {
      const old = localStorage.getItem('dibujoFacilLienzo');
      if (old){
        const prof = profilesStore.profiles['Mi perfil'];
        const pr = { id: projUid(), name: 'Mi dibujo', updated: Date.now(), canvas: old };
        prof.projects.push(pr); prof.activeProjectId = pr.id;
      }
    } catch(_){}
    persistProfiles();
  }
  currentProfile = profilesStore.profiles[profilesStore.currentProfile] ? profilesStore.currentProfile : 'Mi perfil';
  if (!profilesStore.profiles[currentProfile]) profilesStore.profiles[currentProfile] = defaultProfileData();
}

function saveCurrentProject(silent){
  const prof = currentProfileData();
  if (!prof) return;
  let pr = activeProject();
  if (!pr){
    pr = { id: projUid(), name: 'Mi dibujo', updated: Date.now(), canvas: null };
    prof.projects.unshift(pr); prof.activeProjectId = pr.id;
  }
  pr.canvas = projectCanvasDataUrl();
  pr.updated = Date.now();
  if (!persistProfiles()){
    // Cuota llena: reintentar con JPEG liviano a tamaño lógico
    try {
      const t = document.createElement('canvas'); t.width = W; t.height = H;
      t.getContext('2d').drawImage(drawCanvas, 0, 0, W, H);
      pr.canvas = t.toDataURL('image/jpeg', 0.85);
      if (!persistProfiles()){ toast('⚠️ Espacio lleno: borra algún proyecto viejo desde 📁 Proyectos.'); return; }
    } catch(_){ return; }
  }
  updateProjectsButton();
  if (!silent) toast('💾 Proyecto «' + pr.name + '» guardado');
}

function loadCanvasDataUrl(dataUrl){
  const img = new Image();
  img.onload = () => {
    pushHistory();
    dctx.save(); dctx.setTransform(1,0,0,1,0,0);
    dctx.clearRect(0,0,drawCanvas.width, drawCanvas.height);
    dctx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);
    dctx.restore();
    scheduleAutosave();
  };
  img.src = dataUrl;
}

function openProject(id){
  const prof = currentProfileData();
  const pr = prof.projects.find(p => p.id === id);
  if (!pr) return;
  saveCurrentProject(true);
  prof.activeProjectId = id;
  persistProfiles();
  if (pr.comic) applyComicState(pr.comic);
  else if (pr.canvas) loadCanvasDataUrl(pr.canvas);
  else { pushHistory(); clearWhite(dctx); scheduleAutosave(); }
  updateProjectsButton(); renderProjectList();
  projectsModalEl.hidden = true;
  toast('📂 Proyecto: «' + pr.name + '». ¡A seguir dibujando!');
}

function createProject(name){
  saveCurrentProject(true);
  const prof = currentProfileData();
  const clean = (name || '').trim();
  const pr = {
    id: projUid(),
    name: clean || ('Proyecto ' + (prof.projects.length + 1)),
    updated: Date.now(),
    canvas: null
  };
  prof.projects.unshift(pr); prof.activeProjectId = pr.id;
  pushHistory(); clearWhite(dctx);
  setPaperSize('carta-v', true); // proyecto nuevo: hoja en blanco tamaño Carta
  persistProfiles(); updateProjectsButton(); renderProjectList(); scheduleAutosave();
  toast('📁 Proyecto nuevo: «' + pr.name + '». ¡A dibujar!');
}

function switchProfile(name){
  if (!profilesStore.profiles[name] || name === currentProfile) return;
  saveCurrentProject(true);
  saveProfileProgress();
  profilesStore.currentProfile = name;
  currentProfile = name;
  persistProfiles();
  completedLessons = new Set(currentProfileData().completed || []);
  renderLessons();
  const pr = activeProject();
  if (pr && pr.canvas) loadCanvasDataUrl(pr.canvas);
  else { pushHistory(); clearWhite(dctx); }
  updateProjectsButton(); renderProjectList();
  toast('👤 Perfil: «' + name + '» — sus proyectos y lecciones, como los dejaste.');
}

function updateProjectsButton(){
  const pr = activeProject();
  let label = pr ? pr.name : 'Proyectos';
  if (label.length > 18) label = label.slice(0, 17) + '…';
  btnProjectsEl.textContent = '📁 ' + label;
}

function renderProjectList(){
  const listEl = document.getElementById('projectList');
  const nameEl = document.getElementById('projProfileName');
  const selectEl = document.getElementById('profileSelect');
  nameEl.textContent = currentProfile;
  selectEl.innerHTML = '';
  Object.keys(profilesStore.profiles).forEach(n => {
    const o = document.createElement('option');
    o.value = n; o.textContent = n; o.selected = n === currentProfile;
    selectEl.appendChild(o);
  });
  const prof = currentProfileData();
  const sorted = [...prof.projects].sort((a, b) => b.updated - a.updated);
  listEl.innerHTML = '';
  if (!sorted.length){
    listEl.innerHTML = '<div class="proj-empty">📁 Todavía no tienes proyectos en este perfil.<br>Crea el primero con el botón de arriba. 👆</div>';
    return;
  }
  sorted.forEach(pr => {
    const item = document.createElement('div');
    item.className = 'proj-item' + (pr.id === prof.activeProjectId ? ' active' : '');
    const im = document.createElement('img');
    im.className = 'proj-thumb';
    im.alt = 'Miniatura de ' + pr.name;
    im.src = pr.canvas || blankThumbDataUrl();
    const info = document.createElement('div');
    info.className = 'proj-info';
    const nm = document.createElement('div');
    nm.className = 'proj-name';
    nm.textContent = pr.name + (pr.id === prof.activeProjectId ? ' · actual' : '');
    const dt = document.createElement('div');
    dt.className = 'proj-date';
    dt.textContent = new Date(pr.updated).toLocaleString('es-ES', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' });
    info.appendChild(nm); info.appendChild(dt);
    const acts = document.createElement('div');
    acts.className = 'proj-actions';
    if (pr.id !== prof.activeProjectId){
      const bOpen = document.createElement('button');
      bOpen.type = 'button'; bOpen.className = 'abtn'; bOpen.textContent = 'Abrir';
      bOpen.addEventListener('click', () => openProject(pr.id));
      acts.appendChild(bOpen);
    }
    const bRen = document.createElement('button');
    bRen.type = 'button'; bRen.className = 'abtn'; bRen.textContent = 'Renombrar';
    bRen.addEventListener('click', async () => {
      const nuevo = await appPrompt('Nuevo nombre para el proyecto', pr.name);
      if (nuevo && nuevo.trim()){
        const viejo = pr.name;
        pr.name = nuevo.trim(); pr.updated = Date.now();
        if (!persistProfiles()){
          const act = activeProject();
          if (act && act.canvas) act.canvas = await downsizedJpegAsync(act.canvas);
          if (!persistProfiles()){
            pr.name = viejo;
            toast('⚠️ Sin espacio: borra un proyecto viejo e inténtalo de nuevo.');
            renderProjectList();
            return;
          }
        }
        updateProjectsButton(); renderProjectList();
        toast('✏️ Proyecto renombrado a «' + pr.name + '».');
      }
    });
    const bDel = document.createElement('button');
    bDel.type = 'button'; bDel.className = 'abtn danger'; bDel.textContent = 'Borrar';
    bDel.addEventListener('click', async () => {
      if (!await appConfirm('Borrar proyecto', '¿Borrar el proyecto «' + pr.name + '»? No se puede recuperar.', 'Sí, borrar')) return;
      const wasActive = pr.id === prof.activeProjectId;
      prof.projects = prof.projects.filter(p => p.id !== pr.id);
      if (wasActive){
        prof.activeProjectId = prof.projects[0] ? prof.projects[0].id : null;
        const nxt = activeProject();
        if (nxt && nxt.canvas) loadCanvasDataUrl(nxt.canvas);
        else { pushHistory(); clearWhite(dctx); }
      }
      persistProfiles(); updateProjectsButton(); renderProjectList();
      toast('🗑️ Proyecto borrado.');
    });
    acts.appendChild(bRen); acts.appendChild(bDel);
    item.appendChild(im); item.appendChild(info); item.appendChild(acts);
    listEl.appendChild(item);
  });
}
let _blankThumb = null;
function blankThumbDataUrl(){
  if (_blankThumb) return _blankThumb;
  const t = document.createElement('canvas'); t.width = 450; t.height = 300;
  const x = t.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0,0,450,300);
  x.fillStyle = '#b6bcc7'; x.font = '800 44px system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('✏️', 225, 150);
  _blankThumb = t.toDataURL('image/png');
  return _blankThumb;
}

btnProjectsEl.addEventListener('click', () => { renderProjectList(); projectsModalEl.hidden = false; });
document.getElementById('btnCloseProjects').addEventListener('click', () => { projectsModalEl.hidden = true; });
projectsModalEl.addEventListener('click', e => { if (e.target === projectsModalEl) projectsModalEl.hidden = true; });
document.getElementById('btnNewProject').addEventListener('click', () => {
  const inp = document.getElementById('newProjectName');
  createProject(inp.value);
  inp.value = '';
});
document.getElementById('newProjectName').addEventListener('keydown', e => {
  if (e.key === 'Enter'){ e.preventDefault(); document.getElementById('btnNewProject').click(); }
});
document.getElementById('profileSelect').addEventListener('change', e => switchProfile(e.target.value));
document.getElementById('btnNewProfile').addEventListener('click', async () => {
  const nombre = ((await appPrompt('Nombre del nuevo perfil', '')) || '').trim();
  if (!nombre) return;
  if (profilesStore.profiles[nombre]){ toast('👤 Ya existe un perfil con ese nombre.'); return; }
  profilesStore.profiles[nombre] = defaultProfileData();
  persistProfiles();
  switchProfile(nombre);
});

/* Cargar tienda de perfiles/proyectos y aplicar el progreso de esta persona */
loadProfilesStore();
completedLessons = new Set(currentProfileData().completed || []);
updateProjectsButton();

/* ============================================================
   VIÑETAS MEJORADAS 💥: formas (rectángulo, redondeada, óvalo,
   irregular), efectos (velocidad/semitono), navegación,
   copiar/vaciar, y el cómic completo guardado en el proyecto.
   ============================================================ */
function panelShapePath(x, px, py, w, h, shape){
  x.beginPath();
  if (shape === 'round'){
    if (x.roundRect) x.roundRect(px, py, w, h, 36); else x.rect(px, py, w, h);
  } else if (shape === 'oval'){
    x.ellipse(px + w/2, py + h/2, w/2, h/2, 0, 0, Math.PI * 2);
  } else if (shape === 'irregular'){
    const pts = [[0.05,0],[1,0.08],[0.95,1],[0,0.92]];
    pts.forEach((p, i) => i ? x.lineTo(px + p[0]*w, py + p[1]*h) : x.moveTo(px + p[0]*w, py + p[1]*h));
    x.closePath();
  } else {
    x.rect(px, py, w, h);
  }
}
function drawSpeedLines(x, w, h, seedIdx){
  let s = 987654321 + seedIdx * 9973;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  x.save();
  x.strokeStyle = 'rgba(20,20,20,0.22)';
  x.lineWidth = 3;
  const len = Math.max(w, h) * 0.72;
  for (let a = 0; a < Math.PI * 2; a += 0.105){
    if (rnd() < 0.22) continue;
    const ca = Math.cos(a), sa = Math.sin(a);
    x.beginPath();
    x.moveTo(ca * len * 0.16, sa * len * 0.16);
    x.lineTo(ca * len, sa * len);
    x.stroke();
  }
  x.restore();
}
function drawHalftone(x, w, h){
  x.save();
  x.fillStyle = 'rgba(20,20,20,0.20)';
  const step = 17;
  for (let yy = -h/2 + step/2; yy < h/2; yy += step){
    for (let xx = -w/2 + step/2; xx < w/2; xx += step){
      x.beginPath(); x.arc(xx, yy, 3.2, 0, Math.PI * 2); x.fill();
    }
  }
  x.restore();
}

function activePanelObj(){ return comicPanels[activePanel] || null; }
function syncPanelControls(){
  const p = activePanelObj();
  document.querySelectorAll('.panel-shape-btn').forEach(b =>
    b.classList.toggle('selected', !!p && b.dataset.shape === (p.shape || 'rect')));
  document.querySelectorAll('.panel-fx-btn').forEach(b =>
    b.classList.toggle('selected', !!p && b.dataset.fx === (p.fx || 'none')));
  const lbl = document.getElementById('panelPosLabel');
  if (lbl) lbl.textContent = comicPanels.length ? ('Viñeta ' + (activePanel + 1) + ' de ' + comicPanels.length) : 'Sin viñetas';
  const bp = document.getElementById('btnPrevPanel'), bn = document.getElementById('btnNextPanel');
  if (bp) bp.disabled = activePanel <= 0;
  if (bn) bn.disabled = activePanel < 0 || activePanel >= comicPanels.length - 1;
}
document.querySelectorAll('.panel-shape-btn').forEach(b => b.addEventListener('click', () => {
  const p = activePanelObj();
  if (!p){ toast('💥 Primero elige cuántas viñetas quieres (2, 3, 4, 6…).'); return; }
  p.shape = b.dataset.shape;
  renderComicStrip(); scheduleComicSave();
}));
document.querySelectorAll('.panel-fx-btn').forEach(b => b.addEventListener('click', () => {
  const p = activePanelObj();
  if (!p){ toast('💥 Primero elige cuántas viñetas quieres (2, 3, 4, 6…).'); return; }
  p.fx = b.dataset.fx;
  renderComicStrip(); scheduleComicSave();
}));
document.getElementById('btnPrevPanel').addEventListener('click', () => { if (activePanel > 0) loadPanel(activePanel - 1); });
document.getElementById('btnNextPanel').addEventListener('click', () => { if (activePanel < comicPanels.length - 1) loadPanel(activePanel + 1); });
document.getElementById('btnCopyPanel').addEventListener('click', () => {
  const srcP = activePanelObj();
  if (!srcP){ toast('💥 Primero elige cuántas viñetas quieres.'); return; }
  if (activePanel >= comicPanels.length - 1){ toast('💥 Esta es la última viñeta: no hay siguiente.'); return; }
  const copy = makeFrame(srcP.src);
  copy.shape = srcP.shape || 'rect'; copy.fx = srcP.fx || 'none';
  comicPanels[activePanel + 1] = copy;
  renderComicStrip(); scheduleComicSave();
  toast('⧉ Viñeta copiada a la siguiente.');
});
document.getElementById('btnClearPanel').addEventListener('click', async () => {
  const p = activePanelObj();
  if (!p){ toast('💥 Primero elige cuántas viñetas quieres.'); return; }
  if (!await appConfirm('Vaciar viñeta', 'Se borra su dibujo (puedes deshacer el lienzo con ↩️).', 'Sí, vaciar')) return;
  p.src = getBlankSrc();
  renderComicStrip();
  loadPanel(activePanel, true);
  scheduleComicSave();
  toast('🗑️ Viñeta vaciada.');
});
document.getElementById('comicTitle').addEventListener('input', scheduleComicSave);

/* Guardar el cómic completo (viñetas en JPEG liviano + forma/efecto de cada una)
   dentro del proyecto activo, para seguirlo después en cualquier formato. */
let comicSaveToken = 0;
function downsizedJpegAsync(dataUrl){
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      try {
        const t = document.createElement('canvas'); t.width = W; t.height = H;
        const x = t.getContext('2d');
        x.fillStyle = '#ffffff'; x.fillRect(0,0,W,H);
        x.drawImage(img, 0, 0, W, H);
        res(t.toDataURL('image/jpeg', 0.82));
      } catch(_){ res(dataUrl); }
    };
    img.onerror = () => res(dataUrl);
    img.src = dataUrl;
  });
}
function scheduleComicSave(){
  if (!comicInitialized || !profilesStore) return;
  const token = ++comicSaveToken;
  setTimeout(async () => {
    const prof = currentProfileData(); if (!prof) return;
    const pr = prof.projects.find(p => p.id === prof.activeProjectId); if (!pr) return;
    const panels = [];
    for (const p of comicPanels){
      panels.push({ src: await downsizedJpegAsync(p.src), shape: p.shape || 'rect', fx: p.fx || 'none' });
    }
    if (token !== comicSaveToken) return; // hay un guardado más nuevo en camino
    pr.comic = {
      layout: comicTemplate, style: comicStyle,
      title: document.getElementById('comicTitle').value,
      active: activePanel, panels
    };
    if (!persistProfiles()){ pr.canvas = null; persistProfiles(); }
  }, 700);
}

/* Restaurar un cómic guardado (proyecto abierto o arranque de la app) */
function applyComicState(state){
  if (!state || !Array.isArray(state.panels) || !state.panels.length) return;
  comicTemplate = PAGE_LAYOUTS[state.layout] ? state.layout
    : (state.layout === 6 ? 'manga' : state.layout === 3 ? 'doble' : state.layout === 1 ? 'splash' : 'clasico');
  comicInitialized = true;
  comicPanels = state.panels.map(p => {
    const f = makeFrame(p.src);
    f.shape = p.shape || 'rect'; f.fx = p.fx || 'none';
    return f;
  });
  comicLayout = comicPanels.length;
  activePanel = Math.min(Math.max(0, state.active || 0), comicPanels.length - 1);
  if (state.title) document.getElementById('comicTitle').value = state.title;
  if (state.style && COMIC_STYLES[state.style]) setComicStyle(state.style, true);
  renderComicStrip();
  if (comicPanels[activePanel]) loadPanel(activePanel, true);
  syncPanelControls();
}

/* Al arrancar: si el proyecto activo tenía cómic guardado, restaurarlo */
const _startupProject = activeProject();
if (_startupProject && _startupProject.comic) applyComicState(_startupProject.comic);

/* ============================================================
   DIÁLOGOS PROPIOS (prompt/confirm) + PUENTE NATIVO ROBUSTO
   En el WebView de Android, window.prompt/confirm no se muestran:
   renombrar proyectos/perfiles y confirmar borrados no funcionaba.
   Aquí todo pasa por un modal propio que funciona en web, PC y APK.
   ============================================================ */
const inputDialogModalEl = document.getElementById('inputDialogModal');
const inputDialogTitleEl = document.getElementById('inputDialogTitle');
const inputDialogMessageEl = document.getElementById('inputDialogMessage');
const inputDialogInputEl = document.getElementById('inputDialogInput');
const inputDialogOkEl = document.getElementById('inputDialogOk');
const inputDialogCancelEl = document.getElementById('inputDialogCancel');
let dialogResolve = null;
let dialogIsPrompt = false;

function openAppDialog(opts){
  return new Promise(resolve => {
    dialogResolve = resolve;
    dialogIsPrompt = !!opts.prompt;
    inputDialogTitleEl.textContent = opts.title || 'Confirmar';
    inputDialogMessageEl.textContent = opts.message || '';
    inputDialogMessageEl.style.display = opts.message ? '' : 'none';
    inputDialogInputEl.style.display = opts.prompt ? '' : 'none';
    inputDialogInputEl.value = opts.value || '';
    inputDialogInputEl.placeholder = opts.placeholder || '';
    inputDialogOkEl.textContent = opts.okText || 'Aceptar';
    inputDialogModalEl.hidden = false;
    if (opts.prompt){
      setTimeout(() => { try { inputDialogInputEl.focus(); inputDialogInputEl.select(); } catch(_){} }, 60);
    }
  });
}
function closeAppDialog(result){
  inputDialogModalEl.hidden = true;
  if (dialogResolve){ const r = dialogResolve; dialogResolve = null; r(result); }
}
inputDialogOkEl.addEventListener('click', () =>
  closeAppDialog(dialogIsPrompt ? inputDialogInputEl.value : true));
inputDialogCancelEl.addEventListener('click', () =>
  closeAppDialog(dialogIsPrompt ? null : false));
inputDialogInputEl.addEventListener('keydown', e => {
  if (e.key === 'Enter'){ e.preventDefault(); inputDialogOkEl.click(); }
});
inputDialogModalEl.addEventListener('click', e => {
  if (e.target === inputDialogModalEl) closeAppDialog(dialogIsPrompt ? null : false);
});
function appPrompt(title, initial){
  return openAppDialog({ title, prompt: true, value: initial || '', placeholder: 'Escribe aquí…', okText: 'Guardar' });
}
function appConfirm(title, message, okText){
  return openAppDialog({ title, message, okText: okText || 'Sí' }).then(v => !!v);
}

/* Llamada al puente nativo de Capacitor por cualquier vía disponible:
   nativePromise (directa), proxy en Plugins o nativeCallback. */
function capNativeCall(plugin, method, opts){
  const Cap = window.Capacitor;
  if (!Cap) return Promise.reject(new Error('Capacitor no disponible'));
  if (typeof Cap.nativePromise === 'function') return Cap.nativePromise(plugin, method, opts);
  const proxy = Cap.Plugins && Cap.Plugins[plugin];
  if (proxy && typeof proxy[method] === 'function') return proxy[method](opts);
  if (typeof Cap.nativeCallback === 'function'){
    return new Promise((resolve, reject) =>
      Cap.nativeCallback(plugin, method, opts, (err, res) => err ? reject(err) : resolve(res)));
  }
  return Promise.reject(new Error('Puente nativo no disponible para ' + plugin));
}

/* Si la imagen es muy grande, reducirla a 1600px antes de enviarla al
   puente nativo (mensajes gigantes pueden fallar en el WebView). */
async function optimizeNativeDataUrl(dataUrl){
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:') || dataUrl.length <= 1200000) return dataUrl;
  try {
    const img = await loadImageEl(dataUrl);
    const sc = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    if (sc >= 1) return dataUrl;
    const t = document.createElement('canvas');
    t.width = Math.round(img.naturalWidth * sc); t.height = Math.round(img.naturalHeight * sc);
    const x = t.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0,0,t.width,t.height);
    x.drawImage(img, 0, 0, t.width, t.height);
    return t.toDataURL('image/png');
  } catch(_){ return dataUrl; }
}

/* Lienzo del proyecto en tamaño liviano si el PNG es enorme (cuota de localStorage) */
function projectCanvasDataUrl(){
  const png = drawCanvas.toDataURL('image/png');
  if (png.length <= 900000) return png;
  try {
    const t = document.createElement('canvas'); t.width = W; t.height = H;
    t.getContext('2d').drawImage(drawCanvas, 0, 0, W, H);
    return t.toDataURL('image/jpeg', 0.88);
  } catch(_){ return png; }
}

/* ============================================================
   TAMAÑO DE HOJA 📄: Actual, Carta y Oficio con medidas exactas
   (pulgadas → píxeles a 150 dpi: 8.5″=1275px, 11″=1650px, 13″=1950px).
   Al cambiar, el dibujo actual se conserva ajustado a la nueva hoja.
   ============================================================ */
const PAPER_SIZES = {
  'actual':   { label: 'Actual (900×600)', w: 900, h: 600 },
  'carta-v':  { label: 'Carta vertical · 8.5×11″ (216×279 mm)', w: 1275, h: 1650 },
  'carta-h':  { label: 'Carta horizontal · 11×8.5″ (279×216 mm)', w: 1650, h: 1275 },
  'oficio-v': { label: 'Oficio vertical · 8.5×13″ (216×330 mm)', w: 1275, h: 1950 },
  'oficio-h': { label: 'Oficio horizontal · 13×8.5″ (330×216 mm)', w: 1950, h: 1275 }
};
let currentPaper = 'actual';

function updatePaperStage(){
  const stage = document.getElementById('canvasStage');
  const ratio = W + ' / ' + H;
  document.documentElement.style.setProperty('--paper-ratio', (W / H).toFixed(4));
  if (stage) stage.style.aspectRatio = ratio;
  [drawCanvas, guideCanvas, previewCanvas].forEach(cv => { cv.style.aspectRatio = ratio; });
  const info = document.getElementById('paperInfo');
  if (info) info.textContent = (PAPER_SIZES[currentPaper] ? PAPER_SIZES[currentPaper].label : currentPaper) + ' · ' + W + '×' + H + ' px';
  syncFloatInfo();
  if (typeof applyZoom === 'function') applyZoom(); // reaplica el ajuste 100% con la nueva proporción
}

function setPaperSize(key, silent){
  const preset = PAPER_SIZES[key] || PAPER_SIZES.actual;
  currentPaper = PAPER_SIZES[key] ? key : 'actual';
  const sel = document.getElementById('paperSizeSelect');
  if (sel) sel.value = currentPaper;
  try { localStorage.setItem('dibujoFacilHoja', currentPaper); } catch(_){}
  const nw = preset.w, nh = preset.h;
  if (nw === W && nh === H){ updatePaperStage(); return; }
  const snapshot = drawCanvas.toDataURL('image/png');
  const oldW = W, oldH = H;
  W = nw; H = nh;
  [drawCanvas, guideCanvas, previewCanvas].forEach(cv => { cv.width = W * DPR; cv.height = H * DPR; });
  [dctx, gctx, pctx].forEach(ctx => ctx.setTransform(DPR, 0, 0, DPR, 0, 0));
  clearWhite(dctx);
  updatePaperStage();
  const img = new Image();
  img.onload = () => {
    const s = Math.min(W / oldW, H / oldH);
    const dw = oldW * s, dh = oldH * s;
    dctx.save(); dctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    dctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    dctx.restore();
    renderGuideLayer();
    syncActivePanel();
    scheduleAutosave();
  };
  img.src = snapshot;
  if (!silent) toast('📄 Hoja: ' + preset.label + '. Tu dibujo se conservó en la nueva hoja.');
}
document.getElementById('paperSizeSelect').addEventListener('change', e => setPaperSize(e.target.value));

/* Al arrancar: hoja en blanco en Carta por defecto (primera vez o viniendo
   de la medida Actual anterior); luego se recuerda la última elección. */
let _savedPaper = 'carta-v';
try {
  _savedPaper = localStorage.getItem('dibujoFacilHoja') || 'carta-v';
  if (_savedPaper === 'actual' && !localStorage.getItem('dibujoFacilHojaCartaDefecto')){
    _savedPaper = 'carta-v';
    localStorage.setItem('dibujoFacilHojaCartaDefecto', '1');
  }
} catch(_){}
if (PAPER_SIZES[_savedPaper]) setPaperSize(_savedPaper, true);
else updatePaperStage();

/* Márgenes visibles de la hoja (se recuerdan entre sesiones) */
let showMargins = true;
try { showMargins = localStorage.getItem('dibujoFacilMargenes') !== '0'; } catch(_){}
const btnMarginsEl = document.getElementById('btnMargins');
function syncMarginsButton(){
  if (btnMarginsEl) btnMarginsEl.textContent = '📐 Márgenes: ' + (showMargins ? 'ON' : 'OFF');
}
btnMarginsEl.addEventListener('click', () => {
  showMargins = !showMargins;
  try { localStorage.setItem('dibujoFacilMargenes', showMargins ? '1' : '0'); } catch(_){}
  syncMarginsButton();
  renderGuideLayer();
});
syncMarginsButton();

/* ============================================================
   HOJA FLOTANTE 🪟: el lienzo sale de su hueco en una ventana
   flotante sobre la app (arrastrable, minimizable y a pantalla
   completa) para dibujar cómodo, sobre todo en el teléfono.
   ============================================================ */
let floatingSheetOn = false;
let floatHomeParent = null, floatHomeNext = null;
const floatingSheetEl = document.getElementById('floatingSheet');
const floatBodyEl = document.getElementById('floatBody');
const btnFloatToggleEl = document.getElementById('btnFloatToggle');

function syncFloatInfo(){
  const fi = document.getElementById('floatInfo');
  if (fi) fi.textContent = (PAPER_SIZES[currentPaper] ? PAPER_SIZES[currentPaper].label : currentPaper) + ' · ' + W + '×' + H + ' px';
}
function setFloating(on, silent){
  const wrap = canvasWrapEl;
  if (on && !floatingSheetOn){
    floatHomeParent = wrap.parentNode; floatHomeNext = wrap.nextSibling;
    floatBodyEl.appendChild(wrap);
    floatingSheetEl.hidden = false;
    floatingSheetEl.classList.remove('collapsed');
    floatingSheetEl.style.left = '50%';
    floatingSheetEl.style.top = '54%';
    floatingSheetEl.style.width = '';
    floatingSheetEl.style.transform = 'translate(-50%,-50%)';
    floatingSheetOn = true;
  } else if (!on && floatingSheetOn){
    if (floatHomeParent) floatHomeParent.insertBefore(wrap, floatHomeNext);
    floatingSheetEl.hidden = true;
    floatingSheetOn = false;
  } else return;
  document.body.classList.toggle('floating-open', floatingSheetOn);
  btnFloatToggleEl.classList.toggle('on', floatingSheetOn);
  btnFloatToggleEl.textContent = floatingSheetOn ? '🪟 Flotante: ON' : '🪟 Hoja flotante';
  try { localStorage.setItem('dibujoFacilFlotante', floatingSheetOn ? '1' : '0'); } catch(_){}
  syncFloatInfo();
  applyZoom();
  if (!silent) toast(floatingSheetOn
    ? '🪟 Hoja flotante: arrástrala desde la barra azul; doble clic para minimizarla.'
    : '🪟 La hoja volvió a su sitio.');
}
btnFloatToggleEl.addEventListener('click', () => setFloating(!floatingSheetOn));
document.getElementById('btnFloatClose').addEventListener('click', () => setFloating(false));
document.getElementById('btnFloatUndo').addEventListener('click', () => { undo(); scheduleAutosave(); });
document.getElementById('btnFloatFull').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (floatingSheetEl.requestFullscreen) await floatingSheetEl.requestFullscreen();
  } catch(_){ toast('⛶ Pantalla completa no disponible aquí.'); }
});
let floatDrag = null;
const floatHeadEl = document.getElementById('floatHead');
floatHeadEl.addEventListener('pointerdown', e => {
  if (!floatingSheetOn || e.target.closest('button')) return;
  const rect = floatingSheetEl.getBoundingClientRect();
  floatDrag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, moved: false };
  try { floatHeadEl.setPointerCapture(e.pointerId); } catch(_){}
  e.preventDefault();
});
floatHeadEl.addEventListener('pointermove', e => {
  if (!floatDrag) return;
  const pw = floatingSheetEl.offsetWidth, ph = floatingSheetEl.offsetHeight;
  if (!floatDrag.moved){ floatingSheetEl.style.transform = 'none'; floatDrag.moved = true; }
  floatingSheetEl.style.left = Math.max(4, Math.min(window.innerWidth - pw - 4, e.clientX - floatDrag.dx)) + 'px';
  floatingSheetEl.style.top = Math.max(4, Math.min(window.innerHeight - 48, e.clientY - floatDrag.dy)) + 'px';
});
const endFloatDrag = () => { floatDrag = null; };
floatHeadEl.addEventListener('pointerup', endFloatDrag);
floatHeadEl.addEventListener('pointercancel', endFloatDrag);
/* Pinza de dos dedos sobre la ventana flotante: agrandar/achicar la hoja */
let floatPinch = null;
function cancelActiveStrokeForPinch(){
  if (!isDrawing) return;
  isDrawing = false;
  pctx.save(); pctx.setTransform(DPR,0,0,DPR,0,0); pctx.clearRect(0,0,W,H); pctx.restore();
  lastPos = null; startPos = null; lastWidth = null;
  syncActivePanel(); scheduleAutosave();
}
floatingSheetEl.addEventListener('pointerdown', e => {
  if (!floatingSheetOn) return;
  if (!floatPinch) floatPinch = { pointers: new Map() };
  floatPinch.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (floatPinch.pointers.size === 2){
    cancelActiveStrokeForPinch();
    const pts = [...floatPinch.pointers.values()];
    floatPinch.dist0 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
    floatPinch.zoom0 = zoomPct;
  }
});
floatingSheetEl.addEventListener('pointermove', e => {
  if (!floatPinch || !floatPinch.pointers.has(e.pointerId)) return;
  floatPinch.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (floatPinch.pointers.size !== 2 || !floatPinch.dist0) return;
  const pts = [...floatPinch.pointers.values()];
  const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
  // Antes de aplicar: punto bajo los dedos como fracción del escenario
  const wrapEl = canvasWrapEl;
  const wr = wrapEl.getBoundingClientRect();
  const stageBefore = canvasStageEl.getBoundingClientRect();
  const fracX = stageBefore.width ? ((mid.x - wr.left + wrapEl.scrollLeft) / stageBefore.width) : 0.5;
  const fracY = stageBefore.height ? ((mid.y - wr.top + wrapEl.scrollTop) / stageBefore.height) : 0.5;
  zoomPct = Math.max(50, Math.min(800, floatPinch.zoom0 * (dist / floatPinch.dist0)));
  applyZoom();
  const stageAfter = canvasStageEl.getBoundingClientRect();
  wrapEl.scrollLeft = fracX * stageAfter.width - (mid.x - wr.left);
  wrapEl.scrollTop = fracY * stageAfter.height - (mid.y - wr.top);
  e.preventDefault();
});
const endFloatPinch = e => {
  if (!floatPinch) return;
  floatPinch.pointers.delete(e.pointerId);
  if (floatPinch.pointers.size < 2) floatPinch = null;
};
floatingSheetEl.addEventListener('pointerup', endFloatPinch);
floatingSheetEl.addEventListener('pointercancel', endFloatPinch);
floatHeadEl.addEventListener('dblclick', e => {
  if (e.target.closest('button')) return;
  floatingSheetEl.classList.toggle('collapsed');
});
try { if (localStorage.getItem('dibujoFacilFlotante') === '1') setFloating(true, true); } catch(_){}

/* ---------- Inicio ---------- */
setColor(currentColor);
renderGuideLayer();
updateHistoryButtons();
restoreAutosavedDrawing();
