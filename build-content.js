// يحوّل ملفات content/src/*.txt إلى content/*.json ويتحقق منها
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'content', 'src'), out = path.join(__dirname, '..', 'content');
const read = (n) => fs.readFileSync(path.join(src, n + '.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#!'));
const save = (n, o) => fs.writeFileSync(path.join(out, n + '.json'), JSON.stringify(o, null, 1));
const errs = [];
const arr = (s) => s.split(/[;؛]/).map((x) => x.trim()).filter(Boolean);

function sinjim() {
  const cats = [];
  for (const l of read('sinjim')) {
    if (l.startsWith('## ')) { const [id, name, icon] = l.slice(3).split('|'); cats.push({ id, name, icon, q: [] }); continue; }
    const p = l.split('|'); const c = cats[cats.length - 1];
    const [lv, t, q, a, ...r] = p; const o = { l: +lv, t, q, a };
    if (t === 't') o.w = r[0];
    else if (t === 'm') { o.o = [a, ...r]; if (r.length !== 3) errs.push('mcq options ' + q); }
    else if (t === 'n') { o.a = +a; o.tol = +r[0] || 0; if (r[1]) o.u = r[1]; if (isNaN(o.a)) errs.push('num ' + q); }
    else errs.push('type ' + l);
    c.q.push(o);
  }
  cats.forEach((c) => { const n = { 200: 0, 400: 0, 600: 0 }; c.q.forEach((q) => n[q.l]++); if (n[200] !== 6 || n[400] !== 6 || n[600] !== 6) errs.push('sinjim ' + c.id + ' ' + JSON.stringify(n)); });
  save('sinjim', { categories: cats }); return cats.length + ' فئة، ' + cats.reduce((s, c) => s + c.q.length, 0) + ' سؤال';
}
function top10() {
  const lists = read('top10').map((l) => { const [t, c, items] = l.split('|'); const it = items.split(/[;؛]/).map((x) => x.trim().replace(/\//g, '|')); if (it.length !== 10) errs.push('top10 ' + t + ' ' + it.length); return { t, c, items: it }; });
  save('top10', { lists }); return lists.length + ' قائمة';
}
function taboo() {
  const cards = read('taboo').map((l) => { const [w, x] = l.split('|'); const xs = x.split(/[،,]/).map((s) => s.trim()).filter(Boolean); if (xs.length !== 5) errs.push('taboo ' + w + ' ' + xs.length); return { w, x: xs }; });
  save('taboo', { cards }); return cards.length + ' كارت';
}
function groups(name, key) {
  const cats = [];
  for (const l of read(name)) {
    if (l.startsWith('## ')) { const [id, nm, icon] = l.slice(3).split('|'); cats.push({ id, name: nm, icon, words: [] }); continue; }
    cats[cats.length - 1].words.push(...l.split(/[،;]/).map((s) => s.trim()).filter(Boolean));
  }
  cats.forEach((c) => { if (new Set(c.words).size !== c.words.length) errs.push(name + ' dup in ' + c.id); });
  save(name, { categories: cats }); return cats.map((c) => c.words.length).join(',');
}
function fawazeer() {
  const o = { qa: [], mind: [], five: [], thirty: [], lwords: [], letters: [], images: [] }; let cur = null;
  for (const l of read('fawazeer')) {
    if (l.startsWith('## ')) { cur = l.slice(3).trim(); continue; }
    const p = l.split('|');
    if (cur === 'qa') o.qa.push({ q: p[0], a: p[1] });
    else if (cur === 'mind') { const op = arr(p[1]); if (op.length < 3) errs.push('mind ' + p[0]); o.mind.push({ q: p[0], o: op }); }
    else if (cur === 'five' || cur === 'thirty') o[cur].push({ q: p[0] });
    else if (cur === 'lwords') { const w = l.trim(); const cs = [...w]; if (cs.length !== 3 || new Set(cs).size !== 3) errs.push('lwords ' + w); o.lwords.push(w); }
    else if (cur === 'letters') {
      const L = p[0].trim(), a = (p[2] || '').trim();
      const nz = (x) => x.replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا');
      if (!p[1] || !a || [...L].length !== 1 || nz(a).replace(/^ال(?=.)/, '')[0] !== nz(L)) errs.push('letters ' + l);
      o.letters.push({ l: L, q: p[1], a });
    }
    else if (cur === 'images') o.images.push({ e: p[0].trim().split(/\s+/), p: p[1].split('+').map((s) => s.trim()), a: p[2] });
  }
  const cnt = {}; o.letters.forEach((x) => { cnt[x.l] = (cnt[x.l] || 0) + 1; });
  o.lwords.forEach((w) => [...w].forEach((c) => { if (!cnt[c] || cnt[c] < 6) errs.push('حرف ' + c + ' في كلمة ' + w + ' أسئلته أقل من ٦'); }));
  save('fawazeer', o); return Object.entries(o).map(([k, v]) => k + ':' + v.length).join(' ');
}
const which = process.argv.slice(2);
const jobs = { sinjim, top10, taboo, outsider: () => groups('outsider'), charades: () => groups('charades'), fawazeer };
for (const [k, f] of Object.entries(jobs)) {
  if (which.length && !which.includes(k)) continue;
  if (!fs.existsSync(path.join(src, k + '.txt'))) continue;
  console.log(k, '→', f());
}
if (errs.length) { console.log('أخطاء:'); errs.forEach((e) => console.log(' -', e)); process.exit(1); } else console.log('كل شيء سليم ✔');
