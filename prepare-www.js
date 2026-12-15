// Copia la web (index.html + style.css + script.js) a www/ para Capacitor (APK)
const fs = require('fs');
const path = require('path');
const root = __dirname;
const www = path.join(root, 'www');
fs.mkdirSync(www, { recursive: true });
['index.html', 'style.css', 'script.js', 'mp4-muxer.js'].forEach(f => {
  fs.copyFileSync(path.join(root, f), path.join(www, f));
  console.log('www/' + f);
});

// Alojados en la web: APK de Android e instalador de Windows (botones de descarga)
// Solo con --downloads (despliegue web/Netlify): la APK de Android NO debe
// incluirlos en sus assets (el .exe pesa 117 MB).
if (!process.argv.includes('--downloads')) {
  console.log('Web preparada para Android (Capacitor) — sin descargas.');
  process.exit(0);
}
const downloadsDir = path.join(www, 'downloads');
const rootDownloadsDir = path.join(root, 'downloads');
fs.mkdirSync(downloadsDir, { recursive: true });
fs.mkdirSync(rootDownloadsDir, { recursive: true });
const apkSrc = path.join(root, 'DibujoFacil-debug.apk');
if (fs.existsSync(apkSrc)) {
  fs.copyFileSync(apkSrc, path.join(downloadsDir, 'DibujoFacil-debug.apk'));
  fs.copyFileSync(apkSrc, path.join(rootDownloadsDir, 'DibujoFacil-debug.apk'));
  console.log('www/downloads/DibujoFacil-debug.apk (nombre estable)');
}
const distDir = path.join(root, 'dist');
if (fs.existsSync(distDir)) {
  const exe = fs.readdirSync(distDir).filter(f => /^Dibujo-Facil-Setup-.*\.exe$/.test(f)).sort().pop();
  if (exe) {
    // Nombre ESTABLE para que los botones de descarga nunca apunten a una versión vieja (404)
    fs.copyFileSync(path.join(distDir, exe), path.join(downloadsDir, 'Dibujo-Facil-Setup.exe'));
    fs.copyFileSync(path.join(distDir, exe), path.join(rootDownloadsDir, 'Dibujo-Facil-Setup.exe'));
    console.log('www/downloads/Dibujo-Facil-Setup.exe (' + exe + ', ' + Math.round(fs.statSync(path.join(downloadsDir, 'Dibujo-Facil-Setup.exe')).size / 1048576) + ' MB)');
  }
}
console.log('Web preparada para Android (Capacitor).');
