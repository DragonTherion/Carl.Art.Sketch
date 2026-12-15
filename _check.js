const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = 'd:\\Descargas\\Carl.Art.Sketch';
const jsDir = path.join(root, 'js');
const jsFiles = fs.readdirSync(jsDir).filter(f => f.endsWith('.js'));

const results = [];
for (const f of jsFiles) {
  try {
    execSync(`node --check "${path.join(jsDir, f)}"`, { stdio: 'pipe' });
    results.push(`OK: js/${f}`);
  } catch (e) {
    results.push(`ERROR en js/${f}: ` + (e.stderr ? e.stderr.toString() : e.message));
  }
}

try {
  execSync(`node --check "${path.join(root, 'server.js')}"`, { stdio: 'pipe' });
  results.push('OK: server.js');
} catch (e) {
  results.push('ERROR en server.js: ' + (e.stderr ? e.stderr.toString() : e.message));
}

const dataDir = path.join(root, 'data');
if (fs.existsSync(dataDir)) {
  for (const f of fs.readdirSync(dataDir).filter(f => f.endsWith('.json'))) {
    try {
      JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'));
      results.push(`OK: data/${f}`);
    } catch (e) {
      results.push(`ERROR en data/${f}: ` + e.message);
    }
  }
}

fs.writeFileSync(path.join(root, '_check_out.txt'), results.join('\n'));

