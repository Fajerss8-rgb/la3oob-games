// يرتّب الملفات في مجلداتها إذا انرفعت كلها في مكان واحد (مثلاً من الجوال)
const fs = require('fs'), path = require('path');
const root = __dirname;
const games = ['charades', 'fawazeer', 'mafia', 'outsider', 'sinjim', 'taboo', 'top10', 'wavelength', 'atrash', 'blacknight', 'fibs', 'story'];
const dest = f => {
  const [n, e] = [path.basename(f, path.extname(f)), path.extname(f)];
  if (e === '.js' && games.includes(n)) return 'games';
  if (f === 'util.js' || f === 'content.js') return 'lib';
  if (f === 'build-content.js' || f === 'test.js' || f === 'ui-check.js') return 'tools';
  if (['core.js', 'games-host.js', 'games-host2.js', 'games-player.js', 'games-screen.js', 'icon.svg', 'index.html', 'style.css'].includes(f)) return 'public';
  if (e === '.txt' && games.includes(n)) return 'content/src';
  if (e === '.json' && games.includes(n)) return 'content';
  return null;
};
let moved = 0;
for (const f of fs.readdirSync(root)) {
  if (!fs.statSync(path.join(root, f)).isFile()) continue;
  const d = dest(f);
  if (!d) continue;
  fs.mkdirSync(path.join(root, d), { recursive: true });
  fs.renameSync(path.join(root, f), path.join(root, d, f));
  moved++;
}
console.log('setup: moved ' + moved + ' files');
