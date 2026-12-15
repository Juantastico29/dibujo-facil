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
fs.mkdirSync(downloadsDir, { recursive: true });
const apkSrc = path.join(root, 'DibujoFacil-debug.apk');
if (fs.existsSync(apkSrc)) {
  fs.copyFileSync(apkSrc, path.join(downloadsDir, 'DibujoFacil-debug.apk'));
  console.log('www/downloads/DibujoFacil-debug.apk');
}
const distDir = path.join(root, 'dist');
if (fs.existsSync(distDir)) {
  const exe = fs.readdirSync(distDir).filter(f => /^Dibujo-Facil-Setup-.*\.exe$/.test(f)).sort().pop();
  if (exe) {
    fs.copyFileSync(path.join(distDir, exe), path.join(downloadsDir, exe));
    console.log('www/downloads/' + exe + ' (' + Math.round(fs.statSync(path.join(downloadsDir, exe)).size / 1048576) + ' MB)');
  }
}
console.log('Web preparada para Android (Capacitor).');
