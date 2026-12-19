// توب ١٠
const U = require('../lib/util');
const C = require('../lib/content');
const G = { id: 'top10', name: 'توب ١٠', min: 2 };
G.free = ['cfg', 'accept', 'hostGuess', 'guess', 'lock'];
const PTS = [1, 1, 2, 2, 3, 3, 4, 4, 5, 6];

G.init = (room, cfg) => {
  const g = {
    type: 'top10', stamp: 0, phase: 'setup', round: 0,
    cfg: { mode: 'teams', secs: 150, maxWrong: 3, bonus: 2 },
    scores: [], wrong: {}, found: {}, misses: [], mc: 0, lastC: null, list: null,
  };
  setupScores(room, g);
  return g;
};
G.locked = () => false;

function ents(room, g) {
  if (g.cfg.mode === 'teams') return U.teamEnts(room);
  return [...room.players.values()].map((p) => ({ id: p.id, name: p.name, pts: 0 }));
}
function entOf(room, g, pid) {
  if (g.cfg.mode === 'teams') {
    const p = room.players.get(pid);
    return p && p.team != null ? 't' + p.team : null;
  }
  return room.players.has(pid) ? pid : null;
}
function setupScores(room, g) {
  const fresh = ents(room, g);
  fresh.forEach((e) => {
    const old = g.scores.find((s) => s.id === e.id);
    if (old) { old.name = e.name; } else g.scores.push(e);
  });
  g.scores = g.scores.filter((s) => fresh.some((e) => e.id === s.id));
}

function start(room, g) {
  setupScores(room, g);
  if (g.cfg.mode === 'teams') {
    const t = [0, 1].map((i) => U.online(room).filter((p) => p.team === i).length);
    if (!t[0] || !t[1]) { room.alert = { section: null, msg: 'وزّع اللاعبين على الفريقين (كل فريق لاعب واحد على الأقل)' }; return; }
  } else if (U.online(room).length < 1) { room.alert = { section: null, msg: 'ما فيه لاعبين' }; return; }
  const l = U.draw(room, 'top10', C.all().top10, { label: 'توب ١٠', avoidKey: (x) => x.c, last: g.lastC });
  if (!l) return;
  g.lastC = l.c;
  g.list = { t: l.t, c: l.c, items: l.items.map((it, i) => ({ text: it.text, alts: it.alts.map(U.norm), pts: PTS[i], by: null })) };
  g.wrong = {}; g.found = {}; g.misses = []; g.round++;
  g.phase = 'play'; g.stamp++;
  U.setTimer(room, g.cfg.secs, (r, gg) => finish(r, gg));
}

function finish(room, g) {
  if (g.phase !== 'play') return;
  U.clearTimer(room);
  g.phase = 'reveal'; g.stamp++;
  if (g.cfg.bonus > 0) {
    const e = Object.entries(g.found).sort((a, b) => b[1] - a[1]);
    if (e.length && (e.length === 1 || e[0][1] > e[1][1])) { U.addPts(g, e[0][0], g.cfg.bonus); g.bonusTo = e[0][0]; } else g.bonusTo = null;
  }
}

function reveal(room, g, i, ent) {
  const it = g.list.items[i];
  if (!it || it.by) return false;
  it.by = ent;
  U.addPts(g, ent, it.pts);
  g.found[ent] = (g.found[ent] || 0) + 1;
  if (g.list.items.every((x) => x.by)) finish(room, g);
  return true;
}

function guess(room, g, ent, text, who) {
  if (g.phase !== 'play' || !ent) return;
  const n = U.norm(text);
  if (!n) return;
  if (g.cfg.maxWrong > 0 && (g.wrong[ent] || 0) >= g.cfg.maxWrong) return;
  const hitDone = g.list.items.some((it) => it.by && it.alts.includes(n));
  if (hitDone) return;
  const i = g.list.items.findIndex((it) => !it.by && it.alts.includes(n));
  if (i >= 0) return void reveal(room, g, i, ent);
  g.wrong[ent] = (g.wrong[ent] || 0) + 1;
  g.misses.unshift({ id: ++g.mc, ent, text: String(text).slice(0, 40), who });
  g.misses = g.misses.slice(0, 12);
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'host') {
    switch (m.a) {
      case 'cfg':
        if (g.phase === 'play') return;
        if (m.mode === 'teams' || m.mode === 'solo') { g.cfg.mode = m.mode; g.scores = []; }
        if (m.secs) g.cfg.secs = Math.max(20, Math.min(900, +m.secs));
        if (m.maxWrong != null) g.cfg.maxWrong = Math.max(0, Math.min(20, +m.maxWrong));
        if (m.bonus != null) g.cfg.bonus = Math.max(0, Math.min(20, +m.bonus));
        setupScores(room, g);
        return;
      case 'start': case 'next':
        if (g.phase === 'setup' || g.phase === 'reveal') start(room, g);
        return;
      case 'end': finish(room, g); return;
      case 'toSetup': U.clearTimer(room); g.phase = 'setup'; g.stamp++; return;
      case 'hostGuess': guess(room, g, m.ent, m.text, 'الهوست'); return;
      case 'accept': {
        const k = g.misses.findIndex((x) => x.id === m.id);
        if (k < 0 || g.phase !== 'play') return;
        const miss = g.misses[k];
        if (reveal(room, g, +m.item, miss.ent)) {
          g.misses.splice(k, 1);
          g.wrong[miss.ent] = Math.max(0, (g.wrong[miss.ent] || 0) - 1);
        }
        return;
      }
    }
    return;
  }
  if (c.role === 'player' && m.a === 'guess') guess(room, g, entOf(room, g, c.pid), m.text, U.pname(room, c.pid));
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, round: g.round, cfg: g.cfg };
  if (g.list) {
    const show = g.phase === 'reveal' || host;
    v.title = g.list.t; v.cat = g.list.c;
    v.items = g.list.items.map((it, i) => ({
      i, pts: it.pts, by: it.by ? (g.scores.find((s) => s.id === it.by) || {}).name : null, byId: it.by,
      text: it.by || show ? it.text : null, late: !it.by && g.phase === 'reveal',
    }));
    v.wrong = g.wrong;
    v.misses = g.misses.map((x) => ({ id: x.id, ent: x.ent, text: x.text, who: x.who }));
    v.ents = g.scores.map((s) => ({ id: s.id, name: s.name, team: s.team }));
    if (g.phase === 'reveal') v.bonusTo = g.bonusTo;
  }
  if (c.role === 'player') {
    const e = entOf(room, g, c.pid);
    v.ent = e;
    v.locked = !!(e && g.cfg.maxWrong > 0 && (g.wrong[e] || 0) >= g.cfg.maxWrong);
  }
  if (g.phase === 'setup' || host) v.left = U.remaining(room, 'top10', C.all().top10);
  return v;
};

module.exports = G;
