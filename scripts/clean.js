const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

for (const directory of ['screenshots', 'reports']) {
  fs.rmSync(path.join(root, directory), { recursive: true, force: true });
  console.log('Cleaned ' + directory);
}
