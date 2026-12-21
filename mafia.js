// المافيا
const U = require('../lib/util');
const G = { id: 'mafia', name: 'المافيا', min: 5 };
G.free = ['cfg', 'act', 'vote', 'bomb'];

const ROLE_NAME = { mafia: 'مافيا', citizen: 'مواطن', doctor: 'الطبيب', detective: 'المحقق', joker: 'الجوكر', bomber: 'الانتحاري' };

G.init = (room, cfg) => {
  const g = {
    type: 'mafia', stamp: 0, phase: 'setup', round: 0,
    cfg: { mafia: 0, joker: false, bomber: false, night: 60, discuss: 180 }, // mafia 0 = تلقائي
    scores: [], roles: {}, alive: {}, order: [], night: 0, day: 0,
    started: false,
  };
  return g;
};
G.locked = (room) => !!(room.game && room.game.started && room.game.phase !== 'over');

function autoMafia(n) { return Math.max(1, Math.floor(n / 4)); }
const alive = (g) => g.order.filter((id) => g.alive[id]);
const ofRole = (g, r) => alive(g).filter((id) => g.roles[id] === r);

function start(room, g) {
  const ps = U.online(room);
  const n = ps.length;
  if (n < G.min) { room.alert = { section: null, msg: 'المافيا تحتاج ' + G.min + ' لاعبين على الأقل متصلين (الحين ' + n + ')' }; return; }
  let joker = g.cfg.joker, bomber = g.cfg.bomber;
  if (joker && bomber && n <= 10) bomber = false; // الجمع بينهما فقط لأكثر من 10 لاعبين
  const m = g.cfg.mafia > 0 ? g.cfg.mafia : autoMafia(n);
  const special = 2 + (joker ? 1 : 0) + (bomber ? 1 : 0);
  if (m + special >= n || m * 2 >= n) {
    room.alert = { section: null, msg: 'عدد المافيا كبير بالنسبة لعدد اللاعبين، قلّله' }; return;
  }
  const ids = U.shuffle(ps.map((p) => p.id));
  g.order = ids; g.roles = {}; g.alive = {};
  let k = 0;
  for (let i = 0; i < m; i++) g.roles[ids[k++]] = 'mafia';
  g.roles[ids[k++]] = 'doctor';
  g.roles[ids[k++]] = 'detective';
  if (joker) g.roles[ids[k++]] = 'joker';
  if (bomber) g.roles[ids[k++]] = 'bomber';
  while (k < ids.length) g.roles[ids[k++]] = 'citizen';
  ids.forEach((id) => { g.alive[id] = true; });
  g.mafiaN = m; g.used = { joker, bomber };
  U.syncScores(room, g);
  g.night = 0; g.day = 0; g.started = true; g.log = []; g.det = {}; g.result = null;
  g.phase = 'roles'; g.stamp++;
}

function beginNight(room, g) {
  g.night++;
  g.nact = { mafia: {}, doctor: null, detective: null, bombed: null };
  g.nres = null; g.phase = 'night'; g.stamp++;
  if (g.cfg.night > 0) U.setTimer(room, g.cfg.night, (r, gg) => { if (gg.phase === 'night') resolveNight(r, gg); });
  else U.clearTimer(room);
}

function actorsDone(g) {
  const m = ofRole(g, 'mafia');
  const mafiaDone = m.length > 0 && m.every((id) => g.nact.mafia[id]);
  const doc = ofRole(g, 'doctor').length === 0 || g.nact.doctor;
  const det = ofRole(g, 'detective').length === 0 || g.nact.detective;
  return mafiaDone && doc && det;
}

function resolveNight(room, g) {
  if (g.phase !== 'night') return;
  U.clearTimer(room);
  const votes = Object.values(g.nact.mafia);
  let target = null;
  if (votes.length) {
    const cnt = {};
    votes.forEach((t) => { cnt[t] = (cnt[t] || 0) + 1; });
    const mx = Math.max(...Object.values(cnt));
    target = U.pick(Object.keys(cnt).filter((t) => cnt[t] === mx));
  }
  let out = null, saved = false;
  if (target && g.alive[target]) {
    if (g.nact.doctor === target) saved = true;
    else { g.alive[target] = false; out = target; }
  }
  g.nres = { out, saved, none: !out };
  g.phase = 'dawn'; g.stamp++;
  checkWin(room, g, true);
}

function counts(g) {
  const a = alive(g);
  const mafia = a.filter((id) => g.roles[id] === 'mafia').length;
  return { mafia, other: a.length - mafia };
}
function checkWin(room, g, silentIfNone) {
  const c = counts(g);
  if (c.mafia === 0) return end(room, g, 'citizens');
  if (c.mafia >= c.other) return end(room, g, 'mafia');
  return false;
}
function end(room, g, winner, extra) {
  U.clearTimer(room);
  g.phase = 'over'; g.stamp++; g.result = { winner, extra: extra || null };
  g.order.forEach((id) => {
    const r = g.roles[id];
    const mafiaTeam = r === 'mafia';
    if (winner === 'mafia' && mafiaTeam) U.addPts(g, id, 2);
    else if (winner === 'citizens' && !mafiaTeam && r !== 'joker') U.addPts(g, id, 1);
    else if (winner === 'joker' && r === 'joker') U.addPts(g, id, 3);
  });
  return true;
}

function closeVote(room, g) {
  U.clearTimer(room);
  const cnt = {};
  Object.values(g.dv).forEach((t) => { cnt[t] = (cnt[t] || 0) + 1; });
  g.tally = Object.entries(cnt).map(([id, n]) => ({ id, name: U.pname(room, id), n })).sort((a, b) => b.n - a.n);
  g.stamp++;
  const top = g.tally[0];
  if (!top || (g.tally[1] && g.tally[1].n === top.n)) { g.vres = { out: null }; g.phase = 'voteResult'; return; }
  g.alive[top.id] = false;
  g.vres = { out: top.id };
  const role = g.roles[top.id];
  if (role === 'joker' && g.cfg.joker) { g.phase = 'voteResult'; g.jokerWon = true; return; }
  if (role === 'bomber') { g.phase = 'bomb'; return; }
  g.phase = 'voteResult';
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'host') {
    switch (m.a) {
      case 'cfg':
        if (g.phase !== 'setup' && g.phase !== 'over') return;
        if (m.mafia != null) g.cfg.mafia = Math.max(0, Math.min(8, +m.mafia));
        if (m.joker != null) g.cfg.joker = !!m.joker;
        if (m.bomber != null) g.cfg.bomber = !!m.bomber;
        if (m.night != null) g.cfg.night = +m.night === 0 ? 0 : Math.max(15, Math.min(300, +m.night));
        if (m.discuss != null) g.cfg.discuss = +m.discuss === 0 ? 0 : Math.max(30, Math.min(900, +m.discuss));
        return;
      case 'start':
        if (g.phase === 'setup' || g.phase === 'over') start(room, g);
        return;
      case 'night':
        if (g.phase === 'roles' || g.phase === 'voteResult' || g.phase === 'daySkip') {
          if (g.phase === 'voteResult' && g.jokerWon) return end(room, g, 'joker');
          if (g.phase === 'voteResult' && checkWin(room, g)) return;
          beginNight(room, g);
        }
        return;
      case 'endNight': resolveNight(room, g); return;
      case 'toDay':
        if (g.phase === 'dawn') { g.day++; g.phase = 'day'; g.stamp++; if (g.cfg.discuss > 0) U.setTimer(room, g.cfg.discuss, () => {}); else U.clearTimer(room); }
        return;
      case 'openVote':
        if (g.phase === 'day') { U.clearTimer(room); g.dv = {}; g.tally = null; g.phase = 'vote'; g.stamp++; }
        return;
      case 'skipVote':
        if (g.phase === 'day' && g.day <= 2) { U.clearTimer(room); g.vres = { out: null, skipped: true }; g.phase = 'voteResult'; g.stamp++; g.tally = null; }
        return;
      case 'closeVote':
        if (g.phase === 'vote' && Object.keys(g.dv).length) closeVote(room, g);
        return;
      case 'toSetup': U.clearTimer(room); g.phase = 'setup'; g.started = false; g.stamp++; return;
      case 'forceEnd': end(room, g, m.winner === 'mafia' ? 'mafia' : 'citizens'); return;
    }
    return;
  }
  if (c.role !== 'player') return;
  const me = c.pid;
  if (!g.alive[me]) return;
  const role = g.roles[me];
  if (g.phase === 'night' && m.a === 'act') {
    const t = m.target;
    if (!g.alive[t]) return;
    if (role === 'mafia') g.nact.mafia[me] = t;
    else if (role === 'doctor') g.nact.doctor = t;
    else if (role === 'detective' && !g.nact.detective) {
      g.nact.detective = t;
      (g.det[me] = g.det[me] || []).push({ night: g.night, name: U.pname(room, t), mafia: g.roles[t] === 'mafia' });
    } else return;
    if (actorsDone(g)) resolveNight(room, g);
  } else if (g.phase === 'vote' && m.a === 'vote' && !g.dv[me] && g.alive[m.target] && m.target !== me) {
    g.dv[me] = m.target;
    if (Object.keys(g.dv).length >= alive(g).filter((id) => (room.players.get(id) || {}).on > 0).length) closeVote(room, g);
  }
};
// الانتحاري المُقصى لا يزال "حياً" في الأدوار لكن خارج اللعبة: نعالجه بشكل خاص
const baseAct = G.act;
G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'player' && m.a === 'bomb' && g.phase === 'bomb' && g.vres && c.pid === g.vres.out) {
    const t = m.target;
    if (g.alive[t] && t !== c.pid) {
      g.alive[t] = false; g.vres.bombed = t; g.phase = 'voteResult'; g.stamp++;
    }
    return;
  }
  return baseAct(room, c, m);
};

G.view = (room, c) => {
  const g = room.game;
  const ph = g.phase;
  const host = c.role === 'host';
  const nm = (id) => U.pname(room, id);
  const v = { phase: ph, round: g.round, night: g.night, day: g.day, cfg: g.cfg, min: G.min };
  if (ph === 'setup') { v.autoMafia = autoMafia(U.online(room).length); return v; }
  v.board = g.order.map((id) => ({ id, name: nm(id), alive: !!g.alive[id], on: (room.players.get(id) || {}).on > 0 }));
  v.aliveN = alive(g).length;
  v.mafiaN = g.mafiaN;
  v.canSkipVote = g.day <= 2;
  if (ph === 'dawn' || ph === 'day' || ph === 'vote' || ph === 'voteResult' || ph === 'bomb' || ph === 'over' || ph === 'night') {
    if (g.nres && ph !== 'night') v.nres = { out: g.nres.out ? nm(g.nres.out) : null, saved: g.nres.saved && !g.nres.out };
  }
  if (ph === 'vote') { v.voted = Object.keys(g.dv).length; v.need = alive(g).length; }
  if (ph === 'voteResult' || ph === 'bomb') {
    v.tally = g.tally; v.vres = g.vres ? { out: g.vres.out ? nm(g.vres.out) : null, skipped: g.vres.skipped, bombed: g.vres.bombed ? nm(g.vres.bombed) : null } : null;
    v.jokerWon = !!g.jokerWon;
  }
  if (ph === 'over') {
    v.result = g.result;
    v.roles = g.order.map((id) => ({ id, name: nm(id), role: ROLE_NAME[g.roles[id]], r: g.roles[id], alive: !!g.alive[id] }));
  }
  if (host) {
    v.roles = g.order.map((id) => ({ id, name: nm(id), role: ROLE_NAME[g.roles[id]], r: g.roles[id], alive: !!g.alive[id] }));
    if (g.nact && ph === 'night') {
      v.act = {
        mafia: Object.fromEntries(Object.entries(g.nact.mafia).map(([a, b]) => [nm(a), nm(b)])),
        doctor: g.nact.doctor ? nm(g.nact.doctor) : null,
        detective: g.nact.detective ? nm(g.nact.detective) : null,
      };
    }
    if (ph === 'vote') v.votesList = Object.entries(g.dv).map(([a, b]) => ({ from: nm(a), to: nm(b) }));
  }
  if (c.role === 'player') {
    const me = c.pid;
    const role = g.roles[me];
    v.inGame = !!role;
    if (role) {
      v.me = { role, roleName: ROLE_NAME[role], alive: !!g.alive[me] };
      if (role === 'mafia') v.me.mates = g.order.filter((id) => g.roles[id] === 'mafia' && id !== me).map((id) => ({ id, name: nm(id), alive: !!g.alive[id] }));
      if (role === 'detective') v.me.log = g.det[me] || [];
      const targets = g.order.filter((id) => g.alive[id] && !(role === 'mafia' && g.roles[id] === 'mafia')).map((id) => ({ id, name: nm(id) }));
      if (ph === 'night' && g.alive[me] && (role === 'mafia' || role === 'doctor' || role === 'detective')) {
        v.act = { kind: role, targets: role === 'detective' ? targets.filter((t) => t.id !== me) : targets };
        v.act.chosen = role === 'mafia' ? (g.nact.mafia[me] || null) : role === 'doctor' ? g.nact.doctor : g.nact.detective;
        v.act.chosenName = v.act.chosen ? nm(v.act.chosen) : null;
        if (role === 'detective' && g.nact.detective) {
          const last = (g.det[me] || []).slice(-1)[0];
          if (last && last.night === g.night) v.act.result = last;
        }
      }
      if (ph === 'vote' && g.alive[me]) {
        v.voteTargets = g.order.filter((id) => g.alive[id] && id !== me).map((id) => ({ id, name: nm(id) }));
        v.myVote = g.dv[me] || null;
      }
      if (ph === 'bomb' && g.vres && g.vres.out === me) {
        v.bombTargets = g.order.filter((id) => g.alive[id]).map((id) => ({ id, name: nm(id) }));
      }
    }
  }
  return v;
};

module.exports = G;
