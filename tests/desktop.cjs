const { execFileSync } = require('node:child_process');
const path = require('node:path');
for (const test of ['startup-desktop.cjs', 'easy-desktop.cjs', 'complete-desktop.cjs', 'editor-migration.cjs']) {
  execFileSync(process.execPath, [path.join(__dirname, test)], { stdio: 'inherit' });
}
