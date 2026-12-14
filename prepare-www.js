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
console.log('Web preparada para Android (Capacitor).');
