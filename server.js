// لعّوب — الخادم: مصدر الحقيقة الوحيد لحالة الغرف والألعاب
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const QRCode = require('qrcode');
const U = require('./lib/util');
const C = require('./lib/content');

const GAMES = {
  outsider: require('./games/outsider'),
  top10: require('./games/top10'),
  mafia: require('./games/mafia'),
  taboo: require('./games/taboo'),
  wavelength: require('./games/wavelength'),
  atrash: require('./games/atrash'),
  blacknight: require('./games/blacknight'),
  fibs: require('./games/fibs'),
  story: require('./games/story'),
  charades: require('./games/charades'),
  sinjim: require('./games/sinjim'),
  fawazeer: require('./games/fawazeer'),
};
const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const rooms = new Map();

// ---------- الغرف ----------
function newCode() {
  let c;
  do { c = String(Math.floor(1000 + Math.random() * 9000)); } while (rooms.has(c));
  return c;
}
const stats = { since: Date.now(), days: {}, games: {} };
function dayStat() {
  const d = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  return stats.days[d] || (stats.days[d] = { rooms: 0, players: 0, games: 0 });
}
function newRoom() {
  const room = {
    code: newCode(), hostToken: U.token(), created: Date.now(), touched: Date.now(),
    players: new Map(), clients: new Set(),
    game: null, gtype: null,
    used: {}, alert: null, hostPlay: {},
    bell: { on: false, order: [] },
    showScores: false,
    teams: [{ name: 'الفريق الأصفر' }, { name: 'الفريق الأخضر' }],
    _tid: 0, _to: null,
  };
  room.push = () => push(room);
  rooms.set(room.code, room);
  dayStat().rooms++;
  return room;
}

// ---------- العرض: كل جهاز يستلم ما يحق له فقط ----------
// الألعاب التي يقدر المضيف يلعب فيها، وما يُخفى عن شاشته إذا لعب
const HP_OK = new Set(['outsider', 'atrash', 'blacknight', 'fibs', 'story']);
const HIDE = {
  outsider(v) { if (v.phase !== 'result') { delete v.word; delete v.outsider; delete v.votesList; } },
  atrash(v) { delete v.odd; delete v.oddName; if (v.phase === 'answer') delete v.q; },
  blacknight(v) { if (v.phase !== 'over') delete v.roles; },
  fibs(v) { if (v.phase !== 'reveal') delete v.truth; },
  story(v) { delete v.topBy; },
};
const HP_PHASES = new Set(['setup', 'result', 'over']);
function syncHostPlayer(room, want) {
  const has = room.players.has('host');
  if (want && !has) {
    let name = 'المضيف';
    for (let k = 2; [...room.players.values()].some((x) => x.name === name); k++) name = 'المضيف ' + k;
    room.players.set('host', { id: 'host', name, token: null, team: null, on: 1, isHost: true });
  } else if (!want && has) {
    room.players.delete('host');
    if (room.game && room.game.scores) room.game.scores = room.game.scores.filter((x) => x.id !== 'host');
  }
}
function view(room, c) {
  const g = room.game;
  const host = c.role === 'host';
  const v = {
    t: 'state', now: Date.now(), code: room.code, role: c.role, gtype: room.gtype,
    players: [...room.players.values()].map((p) => ({ id: p.id, name: p.name, team: p.team, on: p.on > 0 })),
    teams: room.teams,
    bell: {
      on: room.bell.on,
      order: room.bell.order.map((o) => ({ name: o.name, team: o.team, at: o.at })),
      mine: c.pid ? room.bell.order.some((o) => o.pid === c.pid) : false,
    },
    showScores: room.showScores,
  };
  if (c.pid) {
    const p = room.players.get(c.pid);
    if (p) v.me = { id: p.id, name: p.name, team: p.team };
  }
  if (host) v.alert = room.alert;
  const hp = host && g && room.players.has('host');
  if (hp) { const p = room.players.get('host'); v.me = { id: 'host', name: p.name, team: p.team }; v.hostPlays = true; }
  if (g) {
    v.game = GAMES[room.gtype].view(room, c) || {};
    if (hp) {
      if (HIDE[room.gtype]) HIDE[room.gtype](v.game);
      v.mine = GAMES[room.gtype].view(room, { role: 'player', pid: 'host', room }) || {};
      v.mine.stamp = g.stamp; v.mine.timerEnd = g.timerEnd || null; v.mine.timerTotal = g.timerTotal || 0;
    }
    v.game.stamp = g.stamp;
    v.game.timerEnd = g.timerEnd || null;
    v.game.timerTotal = g.timerTotal || 0;
    if (host || room.showScores) v.scores = g.scores;
  }
  return v;
}
function push(room) {
  for (const ws of room.clients) send(ws, view(room, ws.meta));
}
function send(ws, obj) {
  if (ws.readyState === 1) ws.send(JSON.stringify(obj));
}
function err(ws, m, code) { send(ws, { t: 'err', m, code }); }

// ---------- الرسائل ----------
function onHello(ws, m) {
  const meta = (ws.meta = { role: m.role, room: null, pid: null });
  let room;
  if (m.role === 'host') {
    if (m.code) {
      room = rooms.get(String(m.code));
      if (!room || room.hostToken !== m.token) return err(ws, 'الغرفة غير موجودة أو انتهت', 'reset');
    } else room = newRoom();
    send(ws, { t: 'hostinfo', code: room.code, token: room.hostToken });
  } else {
    room = rooms.get(String(m.code || '').trim());
    if (!room) return err(ws, 'رمز الغرفة غير صحيح', 'nocode');
    if (m.role === 'player') {
      let p = m.token && [...room.players.values()].find((x) => x.token === m.token);
      if (!p) {
        const g = room.game && GAMES[room.gtype];
        if (g && g.locked && g.locked(room)) return err(ws, 'اللعبة بدأت، انتظر الجولة الجاية', 'locked');
        let name = String(m.name || '').trim().slice(0, 18);
        if (!name) return err(ws, 'اكتب اسمك', 'noname');
        if (room.players.size >= 40) return err(ws, 'الغرفة ممتلئة', 'full');
        const base = name;
        let k = 2;
        while ([...room.players.values()].some((x) => x.name === name)) name = base + ' ' + k++;
        p = { id: 'p' + U.token().slice(0, 6), name, token: U.token(), team: null, on: 0 };
        room.players.set(p.id, p);
        dayStat().players++;
      }
      p.on++;
      meta.pid = p.id;
      send(ws, { t: 'playerinfo', pid: p.id, token: p.token, code: room.code, name: p.name });
    }
  }
  meta.room = room;
  room.clients.add(ws);
  room.touched = Date.now();
  push(room);
}

function onAct(ws, m) {
  const c = ws.meta;
  if (!c || !c.room) return;
  const room = c.room;
  const asMe = c.role === 'host' && m.as === 'me' && room.players.has('host');
  const host = c.role === 'host' && !asMe;
  const cc = asMe ? { role: 'player', pid: 'host', room } : c;
  const g = room.game;
  room.touched = Date.now();

  // ---- أوامر عامة ----
  const common = {
    startGame() {
      const G = GAMES[m.game];
      if (!G) return;
      U.clearTimer(room);
      room.alert = null;
      room.showScores = false;
      room.bell.order = [];
      room.gtype = m.game;
      syncHostPlayer(room, HP_OK.has(m.game) && !!room.hostPlay[m.game]);
      dayStat().games++; stats.games[m.game] = (stats.games[m.game] || 0) + 1;
      room.game = G.init(room, m.cfg || {});
      room.game.stamp = 0;
    },
    hostPlay() {
      if (!g || !HP_OK.has(room.gtype) || !HP_PHASES.has(g.phase)) return;
      room.hostPlay[room.gtype] = !!m.on;
      syncHostPlayer(room, !!m.on);
      U.syncScores(room, g);
    },
    endGame() {
      syncHostPlayer(room, false);
      U.clearTimer(room);
      room.game = null; room.gtype = null; room.showScores = false; room.bell.order = [];
    },
    showScores() { room.showScores = !!m.on; },
    bellCtl() {
      if (m.op === 'on') room.bell = { on: true, order: [] };
      else if (m.op === 'off') room.bell = { on: false, order: [] };
      else if (m.op === 'reset') room.bell.order = [];
    },
    adj() {
      if (!g) return;
      const s = g.scores.find((x) => x.id === m.id);
      if (s) s.pts += Number(m.d) || 0;
    },
    resetUsed() { delete room.used[m.section]; room.alert = null; },
    dismiss() { room.alert = null; },
    setTeam() {
      const p = room.players.get(m.pid);
      if (p) p.team = m.team === 0 || m.team === 1 ? m.team : null;
    },
    autoTeams() {
      const ps = U.shuffle(U.online(room));
      room.players.forEach((p) => { if (!(p.on > 0)) p.team = null; });
      ps.forEach((p, i) => { p.team = i % 2; });
    },
    teamName() {
      const i = Number(m.i);
      const n = String(m.name || '').trim().slice(0, 20);
      if ((i === 0 || i === 1) && n) {
        room.teams[i].name = n;
        if (g) U.syncTeamNames(room, g);
      }
    },
    kick() { room.players.delete(m.pid); },
  };
  const hostOnly = new Set(['startGame', 'endGame', 'showScores', 'bellCtl', 'adj', 'resetUsed', 'dismiss', 'setTeam', 'autoTeams', 'teamName', 'kick']);
  if (common[m.a]) {
    if (!host && hostOnly.has(m.a)) return;
    common[m.a]();
    return push(room);
  }

  // ---- أوامر اللعبة ----
  if (!g) return;
  const G = GAMES[room.gtype];
  if (host && m.st !== undefined && m.st !== g.stamp && !(G.free || []).includes(m.a)) {
    return push(room); // ضغطة قديمة/مكررة: نتجاهلها ونعيد المزامنة
  }
  try { G.act(room, cc, m); } catch (e) { console.error('act error', room.gtype, m.a, e); }
  push(room);
}

function onClose(ws) {
  const c = ws.meta;
  if (!c || !c.room || c.role !== 'host') return;
  const room = c.room;
  U.clearTimer(room);
  rooms.delete(room.code);
  for (const cl of [...room.clients]) {
    if (cl === ws) continue;
    try { cl.send(JSON.stringify({ t: 'err', m: 'الهوست أنهى الغرفة', code: 'nocode' })); } catch (e) {}
  }
  ws.meta = null;
}

function onLeave(ws) {
  const c = ws.meta;
  if (!c || !c.room || c.role !== 'player' || !c.pid) return;
  const room = c.room;
  room.players.delete(c.pid);
  if (room.game && room.game.scores) room.game.scores = room.game.scores.filter((s) => s.id !== c.pid);
  room.clients.delete(ws);
  ws.meta = null;
  push(room);
}

function onBell(ws) {
  const c = ws.meta;
  if (!c || !c.room || c.role !== 'player') return;
  const room = c.room;
  if (!room.bell.on) return;
  const p = room.players.get(c.pid);
  if (!p || room.bell.order.some((o) => o.pid === p.id)) return;
  room.bell.order.push({ pid: p.id, name: p.name, team: p.team, at: Date.now() });
  const BG = GAMES[room.gtype];
  if (BG && BG.onBell) { try { BG.onBell(room, p); } catch (e) { console.error('bell hook', e); } }
  push(room);
}


// ---------- الاقتراحات ----------
const DATA_DIR = path.join(__dirname, 'data');
const SUG_FILE = path.join(DATA_DIR, 'suggestions.json');
let suggestions = [];
try { suggestions = JSON.parse(fs.readFileSync(SUG_FILE, 'utf8')); } catch (e) { suggestions = []; }
const saveSuggestions = () => { try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(SUG_FILE, JSON.stringify(suggestions)); } catch (e) { console.warn('تعذّر حفظ الاقتراحات:', e.message); } };
const sugHits = new Map();
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const escH = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function readBody(req, max = 4096) {
  return new Promise((resolve, reject) => {
    let b = '';
    req.on('data', (d) => { b += d; if (b.length > max) { reject(new Error('big')); req.destroy(); } });
    req.on('end', () => resolve(b));
    req.on('error', reject);
  });
}
const devKeyOk = (k) => !!process.env.DEV_KEY && typeof k === 'string' && k.length === process.env.DEV_KEY.length && require('crypto').timingSafeEqual(Buffer.from(k), Buffer.from(process.env.DEV_KEY));
function statsHtml() {
  let online = 0, live = 0;
  for (const r of rooms.values()) { const n = [...r.players.values()].filter((p) => p.on > 0).length; online += n; if (n) live++; }
  const days = Object.entries(stats.days).sort().reverse().slice(0, 14);
  const tot = days.reduce((a, [, v]) => ({ rooms: a.rooms + v.rooms, players: a.players + v.players, games: a.games + v.games }), { rooms: 0, players: 0, games: 0 });
  const names = { outsider: 'برا السالفة', top10: 'توب ١٠', mafia: 'المافيا', taboo: 'قول بس لا تقول', charades: 'ولا كلمة', sinjim: 'سين جيم', fawazeer: 'فوازير', wavelength: 'على نفس الموجة', atrash: 'مين الأطرش', blacknight: 'الليل الأسود', fibs: 'أحلى كذبة', story: 'وش القصة؟' };
  const gl = Object.entries(stats.games).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${escH(names[k] || k)}</td><td>${v}</td></tr>`).join('') || '<tr><td colspan=2>لا شيء بعد</td></tr>';
  const dl = days.map(([d, v]) => `<tr><td>${d}</td><td>${v.rooms}</td><td>${v.players}</td><td>${v.games}</td></tr>`).join('') || '<tr><td colspan=4>لا شيء بعد</td></tr>';
  return `<h1>الإحصائيات</h1><div class="s"><p>الحين: <b>${online}</b> لاعب متصل في <b>${live}</b> غرفة نشطة (${rooms.size} غرفة مفتوحة)</p>
<p>منذ آخر تشغيل (${escH(new Date(stats.since).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' }))}): <b>${tot.rooms}</b> غرفة · <b>${tot.players}</b> لاعب · <b>${tot.games}</b> لعبة</p>
<table><tr><th>اليوم</th><th>غرف</th><th>لاعبين</th><th>ألعاب</th></tr>${dl}</table><br><table><tr><th>اللعبة</th><th>مرات اللعب</th></tr>${gl}</table>
<p class="m">الأرقام تنمسح مع كل نشر أو إعادة تشغيل.</p></div>`;
}
function devPage(key) {
  const rows = suggestions.slice().reverse().map((x) => `<div class="s"><div class="m"><b>${escH(x.name || 'بدون اسم')}</b> · ${escH(new Date(x.at).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' }))}</div><p>${escH(x.text)}</p>
    <form method="post" action="/dev/del"><input type="hidden" name="key" value="${escH(key)}"><input type="hidden" name="id" value="${x.id}"><button>حذف</button></form></div>`).join('') || '<p class="e">ما فيه اقتراحات بعد.</p>';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>لوحة لعّوب</title>
<style>body{font-family:system-ui,sans-serif;background:#15111d;color:#f6ecda;margin:0;padding:20px;max-width:720px;margin-inline:auto}h1{color:#ffc43d}.s{background:#1d1829;border:2px solid #3a3150;border-radius:16px;padding:14px;margin:12px 0}.m{opacity:.7;font-size:.85rem}p{white-space:pre-wrap;margin:8px 0;font-size:1.05rem}button{background:#3a3150;color:#f6ecda;border:0;border-radius:10px;padding:6px 14px;font:inherit}.e{opacity:.6}table{border-collapse:collapse;width:100%}td,th{border:1px solid #3a3150;padding:6px 10px;text-align:center}</style></head><body>${statsHtml()}<h1>الاقتراحات (${suggestions.length})</h1>${rows}</body></html>`;
}

// ---------- HTTP ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  if (p === '/qr.svg') {
    try {
      const svg = await QRCode.toString(u.searchParams.get('u') || '', { type: 'svg', margin: 1, color: { dark: '#17131f', light: '#fff8ea' } });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'max-age=3600' });
      return res.end(svg);
    } catch (e) { res.writeHead(400); return res.end(); }
  }
  if (p === '/api/suggest' && req.method === 'POST') {
    try {
      const ip = clientIp(req), now = Date.now();
      const hits = (sugHits.get(ip) || []).filter((t) => now - t < 3600e3);
      if (hits.length >= 5) { res.writeHead(429); return res.end(); }
      const d = JSON.parse(await readBody(req));
      const text = String(d.text || '').trim().slice(0, 500), name = String(d.name || '').trim().slice(0, 30);
      if (text.length < 3) { res.writeHead(400); return res.end(); }
      hits.push(now); sugHits.set(ip, hits);
      suggestions.push({ id: now.toString(36) + Math.random().toString(36).slice(2, 6), at: now, name, text });
      if (suggestions.length > 1000) suggestions.shift();
      saveSuggestions();
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{"ok":true}');
    } catch (e) { res.writeHead(400); return res.end(); }
  }
  if (p === '/dev' && req.method === 'GET') {
    const key = u.searchParams.get('key') || '';
    if (!process.env.DEV_KEY) { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('ضع DEV_KEY في إعدادات الاستضافة (Environment) لتفعيل هذه الصفحة'); }
    if (!devKeyOk(key)) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(devPage(key));
  }
  if (p === '/dev/del' && req.method === 'POST') {
    try {
      const f = new URLSearchParams(await readBody(req));
      if (!devKeyOk(f.get('key') || '')) { res.writeHead(404); return res.end('404'); }
      suggestions = suggestions.filter((x) => x.id !== f.get('id')); saveSuggestions();
      res.writeHead(303, { Location: '/dev?key=' + encodeURIComponent(f.get('key')) }); return res.end();
    } catch (e) { res.writeHead(400); return res.end(); }
  }
  if (p === '/health') { res.writeHead(200); return res.end('ok'); }
  let file = null;
  if (p === '/' || p === '/host' || p === '/screen' || p.startsWith('/screen/')) file = path.join(PUB, 'index.html');
  else {
    const f = path.normalize(path.join(PUB, p));
    if (f.startsWith(PUB) && fs.existsSync(f) && fs.statSync(f).isFile()) file = f;
  }
  if (!file) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', (raw) => {
    if (raw.length > 4000) return;
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'hello') return onHello(ws, m);
    if (m.t === 'bell') return onBell(ws);
    if (m.t === 'act') return onAct(ws, m);
    if (m.t === 'leave') return onLeave(ws);
    if (m.t === 'closeRoom') return onClose(ws);
  });
  ws.on('close', () => {
    const c = ws.meta;
    if (!c || !c.room) return;
    c.room.clients.delete(ws);
    if (c.pid) {
      const p = c.room.players.get(c.pid);
      if (p) p.on = Math.max(0, p.on - 1);
    }
    push(c.room);
  });
});
setInterval(() => {
  wss.clients.forEach((ws) => {
    if (!ws.alive) return ws.terminate();
    ws.alive = false; ws.ping();
  });
  // تنظيف الغرف الخاملة (6 ساعات)
  for (const [k, r] of rooms) {
    if (r.clients.size === 0 && Date.now() - r.touched > 6 * 3600e3) { U.clearTimer(r); rooms.delete(k); }
  }
}, 25000);

module.exports = { server, rooms, GAMES };
if (require.main === module) {
  server.listen(PORT, () => {
    console.log('لعّوب يعمل على المنفذ ' + PORT);
    console.log('المحتوى:', JSON.stringify(C.stats()));
  });
}
