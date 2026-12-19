// قول بس لا تقول
const U = require('../lib/util');
const C = require('../lib/content');
const G = { id: 'taboo', name: 'قول بس لا تقول', min: 2 };
G.free = ['cfg', 'pick'];

G.init = (room) => {
  const g = {
    type: 'taboo', stamp: 0, phase: 'setup', turn: 0, rot: [0, 0],
    cfg: { secs: 60, penalty: 'minus', skips: 2, pts: 1 },
    scores: U.teamEnts(room), card: null, last: null, tally: { ok: 0, bad: 0, skip: 0 }, skipsLeft: 0,
    team: 0, describer: null,
  };
  return g;
};
G.locked = () => false;

function members(room, team) {
  return U.online(room).filter((p) => p.team === team).map((p) => p.id);
}
function prepare(room, g) {
  const t = [members(room, 0), members(room, 1)];
  if (!t[0].length || !t[1].length) {
    room.alert = { section: null, msg: 'وزّع اللاعبين على الفريقين (كل فريق لاعب واحد على الأقل)' };
    return false;
  }
  g.team = g.turn % 2;
  const list = t[g.team];
  g.describer = list[g.rot[g.team] % list.length];
  g.phase = 'ready'; g.card = null; g.tally = { ok: 0, bad: 0, skip: 0 }; g.stamp++;
  return true;
}
function nextCard(room, g) {
  const c = U.draw(room, 'taboo', C.all().taboo, { label: 'قول بس لا تقول' });
  if (!c) { endTurn(room, g); return; }
  g.card = c;
}
function endTurn(room, g) {
  U.clearTimer(room);
  g.phase = 'turnEnd'; g.card = null; g.stamp++;
}
function resolve(room, g, res) {
  g.last = { w: g.card.w, res };
  nextCard(room, g);
  g.stamp++;
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role !== 'host') return;
  switch (m.a) {
    case 'cfg':
      if (g.phase === 'play') return;
      if (m.secs) g.cfg.secs = Math.max(15, Math.min(300, +m.secs));
      if (m.penalty === 'minus' || m.penalty === 'cancel') g.cfg.penalty = m.penalty;
      if (m.skips != null) g.cfg.skips = Math.max(0, Math.min(20, +m.skips));
      if (m.pts) g.cfg.pts = Math.max(1, Math.min(10, +m.pts));
      return;
    case 'start': // أول دور
      if (g.phase === 'setup') { U.syncTeamNames(room, g); prepare(room, g); }
      return;
    case 'pick': { // تغيير الواصف
      const p = room.players.get(m.pid);
      if (g.phase === 'ready' && p && p.team === g.team) g.describer = p.id;
      return;
    }
    case 'go':
      if (g.phase === 'ready') {
        g.phase = 'play'; g.skipsLeft = g.cfg.skips; g.last = null;
        nextCard(room, g);
        if (g.phase === 'play') U.setTimer(room, g.cfg.secs, (r, gg) => { if (gg.phase === 'play') endTurn(r, gg); });
        g.stamp++;
      }
      return;
    case 'ok':
      if (g.phase === 'play' && g.card) { U.addPts(g, 't' + g.team, g.cfg.pts); g.tally.ok++; resolve(room, g, 'ok'); }
      return;
    case 'bad':
      if (g.phase === 'play' && g.card) {
        if (g.cfg.penalty === 'minus') U.addPts(g, 't' + g.team, -1);
        g.tally.bad++; resolve(room, g, 'bad');
      }
      return;
    case 'skip':
      if (g.phase === 'play' && g.card && g.skipsLeft > 0) { g.skipsLeft--; g.tally.skip++; resolve(room, g, 'skip'); }
      return;
    case 'endTurn': if (g.phase === 'play') endTurn(room, g); return;
    case 'next':
      if (g.phase === 'turnEnd') { g.rot[g.team]++; g.turn++; prepare(room, g); }
      return;
    case 'toSetup': U.clearTimer(room); g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, cfg: g.cfg, turn: g.turn, team: g.team, tally: g.tally, skipsLeft: g.skipsLeft };
  v.teamName = room.teams[g.team].name;
  v.describer = g.describer ? U.pname(room, g.describer) : null;
  v.describerId = g.describer;
  v.last = g.last;
  v.left = host || g.phase === 'setup' ? U.remaining(room, 'taboo', C.all().taboo) : undefined;
  if (g.card && (host || (c.role === 'player' && c.pid === g.describer))) v.card = { w: g.card.w, x: g.card.x };
  if (host && g.phase === 'ready') {
    v.candidates = U.online(room).filter((p) => p.team === g.team).map((p) => ({ id: p.id, name: p.name }));
  }
  return v;
};

module.exports = G;
