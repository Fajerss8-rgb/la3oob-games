// ولا كلمة
const U = require('../lib/util');
const C = require('../lib/content');
const G = { id: 'charades', name: 'ولا كلمة', min: 2 };
G.free = ['cfg', 'pick'];

G.init = (room) => {
  const g = {
    type: 'charades', stamp: 0, phase: 'setup', turn: 0, rot: [0, 0, 0], solo: 0,
    cfg: { mode: 'teams', secs: 60, cats: C.all().charades.map((c) => c.id), pts: 1, actorBonus: false, speedBonus: false, skips: 1 },
    scores: U.teamEnts(room), word: null, last: null, actor: null, team: 0, skipsLeft: 0, lastC: null, res: null,
  };
  return g;
};
G.locked = () => false;

function resetScores(room, g) {
  if (g.cfg.mode === 'teams') g.scores = U.teamEnts(room);
  else g.scores = [];
  if (g.cfg.mode === 'solo') U.syncScores(room, g);
}
function prepare(room, g) {
  if (g.cfg.mode === 'teams') {
    const t = [0, 1].map((i) => U.online(room).filter((p) => p.team === i).map((p) => p.id));
    if (!t[0].length || !t[1].length) {
      room.alert = { section: null, msg: 'وزّع اللاعبين على الفريقين (كل فريق لاعب واحد على الأقل)' }; return false;
    }
    g.team = g.turn % 2;
    g.actor = t[g.team][g.rot[g.team] % t[g.team].length];
  } else {
    const ps = U.online(room).map((p) => p.id);
    if (ps.length < 2) { room.alert = { section: null, msg: 'تحتاج لاعبين اثنين على الأقل' }; return false; }
    U.syncScores(room, g);
    g.actor = ps[g.solo % ps.length];
  }
  g.phase = 'ready'; g.word = null; g.res = null; g.stamp++;
  return true;
}
function drawWord(room, g) {
  const pool = C.all().charades.filter((c) => g.cfg.cats.includes(c.id)).flatMap((c) => c.words);
  const w = U.draw(room, 'charades', pool, { label: 'ولا كلمة', avoidKey: (x) => x.cat, last: g.lastC });
  if (w) { g.word = w; g.lastC = w.cat; }
  return w;
}
function endTurn(room, g, res) {
  U.clearTimer(room);
  g.phase = 'turnEnd'; g.res = res; g.stamp++;
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role !== 'host') return;
  switch (m.a) {
    case 'cfg':
      if (g.phase === 'play') return;
      if (m.mode === 'teams' || m.mode === 'solo') { g.cfg.mode = m.mode; resetScores(room, g); }
      if (m.secs) g.cfg.secs = Math.max(15, Math.min(300, +m.secs));
      if (Array.isArray(m.cats)) g.cfg.cats = m.cats;
      if (m.pts) g.cfg.pts = Math.max(1, Math.min(10, +m.pts));
      if (m.actorBonus != null) g.cfg.actorBonus = !!m.actorBonus;
      if (m.speedBonus != null) g.cfg.speedBonus = !!m.speedBonus;
      if (m.skips != null) g.cfg.skips = Math.max(0, Math.min(5, +m.skips));
      return;
    case 'start':
      if (g.phase === 'setup') { resetScores(room, g); prepare(room, g); }
      return;
    case 'pick': {
      const p = room.players.get(m.pid);
      if (g.phase === 'ready' && p && (g.cfg.mode === 'solo' || p.team === g.team)) g.actor = p.id;
      return;
    }
    case 'go':
      if (g.phase === 'ready') {
        if (!drawWord(room, g)) return;
        g.phase = 'play'; g.skipsLeft = g.cfg.skips;
        U.setTimer(room, g.cfg.secs, (r, gg) => { if (gg.phase === 'play') endTurn(r, gg, 'timeup'); });
        g.stamp++;
      }
      return;
    case 'ok': {
      if (g.phase !== 'play') return;
      const fast = g.cfg.speedBonus && U.timeLeft(g) > g.cfg.secs / 2;
      if (g.cfg.mode === 'teams') {
        const id = 't' + g.team;
        U.addPts(g, id, g.cfg.pts + (g.cfg.actorBonus ? 1 : 0) + (fast ? 1 : 0));
      } else {
        const gu = room.players.get(m.guesser);
        if (!gu || gu.id === g.actor) return;
        U.addPts(g, gu.id, g.cfg.pts + (fast ? 1 : 0));
        if (g.cfg.actorBonus) U.addPts(g, g.actor, 1);
        g.guesser = gu.id;
      }
      endTurn(room, g, 'ok');
      return;
    }
    case 'bad': if (g.phase === 'play') endTurn(room, g, 'bad'); return;
    case 'skip':
      if (g.phase === 'play' && g.skipsLeft > 0) { g.skipsLeft--; drawWord(room, g); g.stamp++; }
      return;
    case 'next':
      if (g.phase === 'turnEnd') {
        if (g.cfg.mode === 'teams') g.rot[g.team]++; else g.solo++;
        g.turn++; prepare(room, g);
      }
      return;
    case 'toSetup': U.clearTimer(room); g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, cfg: g.cfg, turn: g.turn, team: g.team, skipsLeft: g.skipsLeft };
  v.teamName = g.cfg.mode === 'teams' ? room.teams[g.team].name : null;
  v.actor = g.actor ? U.pname(room, g.actor) : null;
  v.actorId = g.actor;
  v.cats = C.all().charades.map((x) => ({ id: x.id, name: x.name, icon: x.icon, left: U.remaining(room, 'charades', x.words) }));
  if (g.word) {
    v.catName = g.word.catName;
    if (host || (c.role === 'player' && c.pid === g.actor) || g.phase === 'turnEnd') v.word = g.word.w;
  }
  if (g.phase === 'turnEnd') { v.res = g.res; if (g.guesser && g.res === 'ok' && g.cfg.mode === 'solo') v.guesser = U.pname(room, g.guesser); }
  if (host && g.phase === 'ready') v.candidates = U.online(room).filter((p) => g.cfg.mode === 'solo' || p.team === g.team).map((p) => ({ id: p.id, name: p.name }));
  if (host && g.phase === 'play' && g.cfg.mode === 'solo') v.guessers = U.online(room).filter((p) => p.id !== g.actor).map((p) => ({ id: p.id, name: p.name }));
  return v;
};

module.exports = G;
