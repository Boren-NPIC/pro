const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..', '..');
const sourceDist = path.join(rootDir, 'dist');
const targetDist = path.resolve(__dirname, '..', 'web-dist');

if (!fs.existsSync(sourceDist)) {
  console.error('Missing root dist/ directory. Run "npm run build" in the root project first.');
  process.exit(1);
}

fs.rmSync(targetDist, { recursive: true, force: true });
fs.cpSync(sourceDist, targetDist, { recursive: true });
console.log('Copied built web bundle into desktop/web-dist/');
