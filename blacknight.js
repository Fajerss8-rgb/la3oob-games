// الليل الأسود — مسالمون وخونة: اغتيال بالليل، اتهامات وكشف أوراق محاكمة بالنهار، وتصويت للإقصاء
const U = require('../lib/util');
const G = { id: 'blacknight', name: 'الليل الأسود', min: 4 };
G.free = ['cfg'];

const RN = { traitor: 'خائن 🗡️', peace: 'مسالم 🕊️', guard: 'الحارس 🛡️', detective: 'المحقق 🔍' };
const sideOf = (r) => (r === 'traitor' ? 'T' : 'P');

G.init = () => ({
  type: 'blacknight', stamp: 0, phase: 'setup', night: 0, cfg: { reveal: 2 }, scores: [],
  order: [], roles: {}, alive: {}, acc: {}, accToday: {}, revealed: {}, nact: {}, votes: {}, last: null, flipped: [], vres: null, det: {}, lastProt: null, result: null,
});
G.locked = (room) => !!room.game && room.game.phase !== 'setup';

const live = (g) => g.order.filter((id) => g.alive[id]);
const nm = (room, id) => U.pname(room, id);

function begin(room, g) {
  const ids = U.online(room).map((p) => p.id);
  if (ids.length < 4) { room.alert = { section: null, msg: 'تحتاج ٤ لاعبين على الأقل' }; return false; }
  const n = ids.length;
  const nt = Math.max(1, Math.round(n / 4));
  const pool = U.shuffle(ids);
  g.order = ids; g.roles = {}; g.alive = {}; g.acc = {}; g.accToday = {}; g.revealed = {}; g.det = {}; g.lastProt = null; g.last = null; g.flipped = []; g.vres = null; g.result = null; g.night = 0;
  pool.forEach((id, i) => {
    g.roles[id] = i < nt ? 'traitor' : i === nt && n >= 5 ? 'guard' : i === nt + 1 && n >= 6 ? 'detective' : 'peace';
    g.alive[id] = true; g.acc[id] = 0;
  });
  g.phase = 'roles'; g.stamp++;
  return true;
}
function beginNight(g) { g.night++; g.nact = { traitor: {}, guard: null, detective: null }; g.phase = 'night'; g.stamp++; }

function checkWin(room, g) {
  const alive = live(g);
  const t = alive.filter((id) => g.roles[id] === 'traitor').length;
  const p = alive.length - t;
  let w = null;
  if (t === 0) w = 'peace'; else if (t >= p) w = 'traitors';
  if (!w) return false;
  g.result = { winner: w }; g.phase = 'over'; g.stamp++;
  return true;
}
function nightDone(g) {
  const al = live(g);
  const tr = al.filter((id) => g.roles[id] === 'traitor');
  if (!tr.every((id) => g.nact.traitor[id])) return false;
  const gd = al.find((id) => g.roles[id] === 'guard'); if (gd && !g.nact.guard) return false;
  const dt = al.find((id) => g.roles[id] === 'detective'); if (dt && !g.nact.detective) return false;
  return true;
}
function resolveNight(room, g) {
  const tally = {};
  Object.values(g.nact.traitor).forEach((t) => { tally[t] = (tally[t] || 0) + 1; });
  const top = Math.max(0, ...Object.values(tally));
  const target = top ? U.pick(Object.keys(tally).filter((k) => tally[k] === top)) : null;
  const prot = g.nact.guard;
  g.lastProt = prot;
  g.last = { killed: null, saved: false };
  if (target && g.alive[target]) {
    if (target === prot) g.last.saved = true;
    else { g.alive[target] = false; g.last.killed = nm(room, target); g.revealed[target] = sideOf(g.roles[target]); }
  }
  g.flipped = []; g.vres = null; g.accToday = {};
  if (!checkWin(room, g)) { g.phase = 'day'; g.stamp++; }
}
function openVote(g) {
  g.flipped = [];
  const cnt = {};
  Object.values(g.accToday).forEach((t) => { cnt[t] = (cnt[t] || 0) + 1; });
  for (const [t, c] of Object.entries(cnt)) {
    g.acc[t] = (g.acc[t] || 0) + c;
    if (g.alive[t] && !g.revealed[t] && g.acc[t] >= g.cfg.reveal) { g.revealed[t] = sideOf(g.roles[t]); g.flipped.push(t); }
  }
  g.accToday = {}; g.votes = {}; g.phase = 'vote'; g.stamp++;
}
function closeVote(room, g) {
  const tally = {};
  Object.values(g.votes).forEach((t) => { tally[t] = (tally[t] || 0) + 1; });
  const arr = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  let out = null;
  if (arr.length && (!arr[1] || arr[0][1] > arr[1][1])) out = arr[0][0];
  g.vres = { out: out ? nm(room, out) : null, side: out ? sideOf(g.roles[out]) : null, tally: arr.map(([id, n]) => ({ name: nm(room, id), n })) };
  if (out) { g.alive[out] = false; g.revealed[out] = sideOf(g.roles[out]); }
  if (!checkWin(room, g)) { g.phase = 'voteRes'; g.stamp++; }
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'player') {
    const me = c.pid;
    if (!g.alive[me]) return;
    const r = g.roles[me];
    const tgt = m.target;
    const ok = tgt && g.alive[tgt];
    if (g.phase === 'night' && ok) {
      if (m.a === 'night') {
        if (r === 'traitor' && g.roles[tgt] !== 'traitor') g.nact.traitor[me] = tgt;
        else if (r === 'guard' && tgt !== g.lastProt) g.nact.guard = tgt;
        else if (r === 'detective' && tgt !== me && !g.nact.detective) {
          g.nact.detective = tgt;
          (g.det[me] = g.det[me] || []).push({ night: g.night, name: nm(room, tgt), side: sideOf(g.roles[tgt]) });
        } else return;
        if (nightDone(g)) resolveNight(room, g);
      }
      return;
    }
    if (g.phase === 'day' && m.a === 'accuse' && ok && tgt !== me) { g.accToday[me] = tgt; return; }
    if (g.phase === 'vote' && m.a === 'vote' && ok && tgt !== me) {
      g.votes[me] = tgt;
      if (live(g).every((id) => g.votes[id])) closeVote(room, g);
    }
    return;
  }
  if (c.role !== 'host') return;
  switch (m.a) {
    case 'cfg': if (m.reveal) g.cfg.reveal = Math.max(1, Math.min(6, +m.reveal)); return;
    case 'start': if (g.phase === 'setup') begin(room, g); return;
    case 'toNight': if (g.phase === 'roles') beginNight(g); return;
    case 'endNight': if (g.phase === 'night') resolveNight(room, g); return;
    case 'openVote': if (g.phase === 'day') openVote(g); return;
    case 'closeVote': if (g.phase === 'vote') closeVote(room, g); return;
    case 'next': if (g.phase === 'voteRes') beginNight(g); return;
    case 'again': g.phase = 'setup'; g.stamp++; return;
    case 'toSetup': g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, night: g.night, cfg: g.cfg, last: g.last, flipped: g.flipped.map((id) => nm(room, id)), vres: g.vres, result: g.result };
  v.players = g.order.map((id) => ({ id, name: nm(room, id), alive: !!g.alive[id], rev: g.revealed[id] || null, acc: g.acc[id] || 0 }));
  v.aliveN = live(g).length;
  if (g.phase === 'day') v.accN = Object.keys(g.accToday).length;
  if (g.phase === 'vote') v.voted = Object.keys(g.votes).length;
  if (g.phase === 'over') v.roles = g.order.map((id) => ({ name: nm(room, id), role: RN[g.roles[id]], alive: !!g.alive[id] }));
  if (host && g.phase !== 'setup') {
    v.roles = g.order.map((id) => ({ name: nm(room, id), role: RN[g.roles[id]], alive: !!g.alive[id] }));
    if (g.phase === 'night') v.nightN = { traitor: Object.keys(g.nact.traitor).length, guard: !!g.nact.guard, detective: !!g.nact.detective };
  }
  if (c.role === 'player') {
    const me = c.pid;
    v.inGame = g.order.includes(me);
    if (v.inGame && g.phase !== 'setup') {
      const role = g.roles[me];
      v.me = { role, roleName: RN[role], alive: !!g.alive[me] };
      if (role === 'traitor') v.me.mates = g.order.filter((id) => g.roles[id] === 'traitor' && id !== me).map((id) => ({ name: nm(room, id), alive: !!g.alive[id] }));
      if (role === 'detective') v.me.log = g.det[me] || [];
      const als = live(g);
      if (g.alive[me]) {
        if (g.phase === 'night') {
          if (role === 'traitor') v.act = { kind: 'traitor', targets: als.filter((id) => g.roles[id] !== 'traitor').map((id) => ({ id, name: nm(room, id) })), chosen: g.nact.traitor[me] ? nm(room, g.nact.traitor[me]) : null };
          if (role === 'guard') v.act = { kind: 'guard', targets: als.filter((id) => id !== g.lastProt).map((id) => ({ id, name: nm(room, id) })), chosen: g.nact.guard ? nm(room, g.nact.guard) : null };
          if (role === 'detective') v.act = { kind: 'detective', targets: als.filter((id) => id !== me).map((id) => ({ id, name: nm(room, id) })), chosen: g.nact.detective ? nm(room, g.nact.detective) : null };
        }
        if (g.phase === 'day') { v.opts = als.filter((id) => id !== me).map((id) => ({ id, name: nm(room, id) })); v.myAcc = g.accToday[me] ? nm(room, g.accToday[me]) : null; }
        if (g.phase === 'vote') { v.opts = als.filter((id) => id !== me).map((id) => ({ id, name: nm(room, id) })); v.myVote = g.votes[me] ? nm(room, g.votes[me]) : null; }
      }
    }
  }
  return v;
};

module.exports = G;
