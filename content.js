// تحميل بنوك المحتوى من مجلد content وإعطاء كل عنصر معرّفاً ثابتاً
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'content');

function load(n) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, n + '.json'), 'utf8')); }
  catch (e) { console.warn('[content] ناقص أو تالف:', n + '.json'); return null; }
}

const C = {};
let cache = null;

function build() {
  const out = {};
  const o = load('outsider');
  out.outsider = ((o && o.categories) || []).map((c) => ({
    id: c.id, name: c.name, icon: c.icon,
    words: c.words.map((w, i) => ({ id: `o:${c.id}:${i}`, w, cat: c.id, catName: c.name })),
  }));

  const t = load('top10');
  out.top10 = ((t && t.lists) || []).map((l, i) => ({
    id: `t:${i}`, t: l.t, c: l.c || '',
    items: l.items.map((s) => {
      const v = String(s).split('|').map((x) => x.trim()).filter(Boolean);
      return { text: v[0], alts: v };
    }),
  }));

  const b = load('taboo');
  out.taboo = ((b && b.cards) || []).map((c, i) => ({ id: `b:${i}`, w: c.w, x: c.x }));

  const ch = load('charades');
  out.charades = ((ch && ch.categories) || []).map((c) => ({
    id: c.id, name: c.name, icon: c.icon,
    words: c.words.map((w, i) => ({ id: `c:${c.id}:${i}`, w, cat: c.id, catName: c.name })),
  }));

  const s = load('sinjim');
  out.sinjim = ((s && s.categories) || []).map((c) => ({
    id: c.id, name: c.name, icon: c.icon,
    q: c.q.map((q, i) => ({ ...q, id: `s:${c.id}:${i}`, cat: c.id })),
  }));

  const f = load('fawazeer') || {};
  const idx = (k, arr) => (arr || []).map((x, i) => ({ ...x, id: `f${k}:${i}` }));
  out.fawazeer = {
    qa: idx('qa', f.qa), mind: idx('mind', f.mind), five: idx('five', f.five),
    thirty: idx('thirty', f.thirty), letters: idx('letters', f.letters), lwords: (f.lwords || []).map((w, i) => ({ id: 'flw:' + i, w })), images: idx('images', f.images),
  };
  return out;
}

C.all = () => cache || (cache = build());
C.reload = () => { cache = build(); return cache; };
C.stats = () => {
  const a = C.all();
  return {
    outsider: a.outsider.reduce((n, c) => n + c.words.length, 0),
    top10: a.top10.length, taboo: a.taboo.length,
    charades: a.charades.reduce((n, c) => n + c.words.length, 0),
    sinjim: a.sinjim.reduce((n, c) => n + c.q.length, 0),
    fawazeer: Object.fromEntries(Object.entries(a.fawazeer).map(([k, v]) => [k, v.length])),
  };
};

module.exports = C;
