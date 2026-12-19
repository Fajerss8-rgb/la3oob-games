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
function newRoom() {
  const room = {
    code: newCode(), hostToken: U.token(), created: Date.now(), touched: Date.now(),
    players: new Map(), clients: new Set(),
    game: null, gtype: null,
    used: {}, alert: null,
    bell: { on: false, order: [] },
    showScores: false,
    teams: [{ name: 'الفريق الأصفر' }, { name: 'الفريق الأخضر' }],
    _tid: 0, _to: null,
  };
  room.push = () => push(room);
  rooms.set(room.code, room);
  return room;
}

// ---------- العرض: كل جهاز يستلم ما يحق له فقط ----------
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
  if (g) {
    v.game = GAMES[room.gtype].view(room, c) || {};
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
  const host = c.role === 'host';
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
      room.game = G.init(room, m.cfg || {});
      room.game.stamp = 0;
    },
    endGame() {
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
  try { G.act(room, c, m); } catch (e) { console.error('act error', room.gtype, m.a, e); }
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
  push(room);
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
