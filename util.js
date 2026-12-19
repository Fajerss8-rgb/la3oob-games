const crypto = require('crypto');
const U = {};

U.token = () => crypto.randomBytes(12).toString('hex');
U.pick = (a) => a[Math.floor(Math.random() * a.length)];
U.shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// تطبيع النص العربي للمطابقة (تشكيل، ألف، ياء، تاء مربوطة، "ال")
U.norm = (s) => {
  s = String(s == null ? '' : s).toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return s.split(' ').map((w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w)).join(' ');
};

// ===== سحب عشوائي غير مكرر داخل الغرفة (used_ids_by_section) =====
function exhausted(room, section, label) {
  room.alert = {
    section, label: label || section,
    msg: 'تم استخدام جميع العناصر المتاحة في هذه الغرفة لهذه الفقرة',
  };
}
U.usedSet = (room, section) => room.used[section] || (room.used[section] = new Set());
U.remaining = (room, section, pool) => {
  const u = U.usedSet(room, section);
  return pool.filter((x) => !u.has(x.id)).length;
};
U.draw = (room, section, pool, o = {}) => {
  const used = U.usedSet(room, section);
  let av = pool.filter((x) => !used.has(x.id) && (!o.filter || o.filter(x)));
  if (!av.length) { exhausted(room, section, o.label); return null; }
  if (o.avoidKey && o.last != null) {
    const alt = av.filter((x) => o.avoidKey(x) !== o.last);
    if (alt.length) av = alt;
  }
  const it = U.pick(av);
  used.add(it.id);
  return it;
};
// سحب n عناصر دفعة واحدة (الكل أو لا شيء)
U.drawN = (room, section, pool, n, o = {}) => {
  const used = U.usedSet(room, section);
  const av = U.shuffle(pool.filter((x) => !used.has(x.id) && (!o.filter || o.filter(x))));
  if (av.length < n) { exhausted(room, section, o.label); return null; }
  const out = av.slice(0, n);
  out.forEach((x) => used.add(x.id));
  return out;
};

// ===== مؤقت مبني على وقت انتهاء من الخادم =====
U.setTimer = (room, secs, fn) => {
  U.clearTimer(room);
  const g = room.game;
  g.timerEnd = Date.now() + secs * 1000;
  g.timerTotal = secs;
  const tid = ++room._tid;
  room._to = setTimeout(() => {
    if (room._tid !== tid || room.game !== g) return;
    g.timerEnd = null;
    try { fn(room, g); } catch (e) { console.error(e); }
    g.stamp++;
    room.push();
  }, secs * 1000 + 30);
};
U.clearTimer = (room) => {
  if (room._to) clearTimeout(room._to);
  room._to = null;
  room._tid = (room._tid || 0) + 1;
  if (room.game) room.game.timerEnd = null;
};
U.timeLeft = (g) => (g.timerEnd ? Math.max(0, g.timerEnd - Date.now()) / 1000 : 0);

// ===== اللاعبون والنقاط =====
U.online = (room) => [...room.players.values()].filter((p) => p.on > 0);
U.syncScores = (room, g) => {
  for (const p of room.players.values()) {
    const s = g.scores.find((x) => x.id === p.id);
    if (s) s.name = p.name; else g.scores.push({ id: p.id, name: p.name, pts: 0 });
  }
};
U.addPts = (g, id, d) => {
  const s = g.scores.find((x) => x.id === id);
  if (s) s.pts += d;
  return s;
};
U.teamEnts = (room) => [
  { id: 't0', name: room.teams[0].name, pts: 0, team: 0 },
  { id: 't1', name: room.teams[1].name, pts: 0, team: 1 },
];
U.syncTeamNames = (room, g) => {
  g.scores.forEach((s) => { if (s.id === 't0') s.name = room.teams[0].name; if (s.id === 't1') s.name = room.teams[1].name; });
};
U.pname = (room, id) => (room.players.get(id) || {}).name || '؟';

module.exports = U;
