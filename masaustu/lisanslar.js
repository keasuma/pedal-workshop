/* electron-builder: Electron'un lisans dosyalarını öbürleriyle birlikte Lisanslar klasörüne taşır */
const fs = require('fs'), path = require('path');
exports.default = c => { const d = path.join(c.appOutDir, 'Lisanslar'); fs.mkdirSync(d, { recursive: true }); for (const f of ['LICENSE.electron.txt', 'LICENSES.chromium.html']) fs.renameSync(path.join(c.appOutDir, f), path.join(d, f)); };
