// سين جيم
const U = require('../lib/util');
const C = require('../lib/content');
const G = { id: 'sinjim', name: 'سين جيم', min: 0 };
G.free = ['cfg', 'setTurn'];
const LEVELS = [200, 400, 600];
const LIFE = ['fifty', 'double', 'call', 'pass', 'twice'];

G.init = (room) => {
  const all = C.all().sinjim;
  return {
    type: 'sinjim', stamp: 0, phase: 'setup', round: 0, turn: 0,
    cfg: { t0: 'فريق ١', t1: 'فريق ٢', cats: U.shuffle(all.map((c) => c.id)).slice(0, 6), qsecs: 45, perLevel: 2 },
    scores: [{ id: 't0', name: 'فريق ١', pts: 0, team: 0 }, { id: 't1', name: 'فريق ٢', pts: 0, team: 1 }],
    life: [{}, {}], board: [], cur: null,
  };
};
G.locked = () => false;

function names(g) {
  g.scores[0].name = g.cfg.t0; g.scores[1].name = g.cfg.t1;
}
function buildBoard(room, g) {
  const all = C.all().sinjim;
  const sel = g.cfg.cats.map((id) => all.find((c) => c.id === id)).filter(Boolean);
  if (sel.length < 2) { room.alert = { section: null, msg: 'اختر فئتين على الأقل' }; return false; }
  const drawn = [];
  for (const cat of sel) {
    for (const l of LEVELS) {
      const qs = U.drawN(room, 'sinjim:' + cat.id, cat.q, g.cfg.perLevel, { filter: (x) => x.l === l, label: 'سين جيم — ' + cat.name });
      if (!qs) { // تراجع عن كل ما سُحب
        drawn.forEach((q) => { const s = room.used['sinjim:' + q.cat]; if (s) s.delete(q.id); });
        return false;
      }
      drawn.push(...qs);
    }
  }
  g.board = drawn.map((q, i) => ({ ...q, k: i, done: false, res: null, catName: (sel.find((c) => c.id === q.cat) || {}).name }));
  g.cols = sel.map((c) => ({ id: c.id, name: c.name, icon: c.icon }));
  return true;
}
function mkOpts(q) {
  if (q.t === 'm') return U.shuffle(q.o);
  return null;
}
function wrongNum(a, tol) {
  const step = Math.max(2, Math.round(Math.abs(a) * 0.1), (tol || 0) * 3);
  return a + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * step));
}
function fiftyOpts(q) {
  let w;
  if (q.t === 'm') w = U.pick(q.o.filter((x) => x !== q.a));
  else if (q.t === 'n') w = wrongNum(q.a, q.tol);
  else w = q.w || '—';
  return U.shuffle([String(q.a), String(w)]);
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role !== 'host') return;
  const cur = g.cur;
  switch (m.a) {
    case 'cfg':
      if (g.phase !== 'setup' && g.phase !== 'over') return;
      if (m.t0) g.cfg.t0 = String(m.t0).slice(0, 20);
      if (m.t1) g.cfg.t1 = String(m.t1).slice(0, 20);
      if (Array.isArray(m.cats)) g.cfg.cats = m.cats.slice(0, 8);
      if (m.qsecs) g.cfg.qsecs = Math.max(10, Math.min(180, +m.qsecs));
      if (m.perLevel) g.cfg.perLevel = Math.max(1, Math.min(3, +m.perLevel));
      names(g);
      return;
    case 'start':
      if (g.phase === 'setup' || g.phase === 'over') {
        names(g);
        if (buildBoard(room, g)) { g.round++; g.phase = 'board'; g.stamp++; g.cur = null; }
      }
      return;
    case 'setTurn': if (m.team === 0 || m.team === 1) g.turn = m.team; return;
    case 'open': {
      if (g.phase !== 'board') return;
      const cell = g.board[+m.k];
      if (!cell || cell.done) return;
      g.cur = { k: cell.k, team: g.turn, picker: g.turn, revealed: false, double: false, tries: 1, opts: mkOpts(cell), fifty: false, callEnd: null, used: [] };
      g.phase = 'question'; g.stamp++;
      U.setTimer(room, g.cfg.qsecs, () => {});
      return;
    }
    case 'life': {
      if (g.phase !== 'question' || !cur || cur.revealed) return;
      const k = m.k;
      if (!LIFE.includes(k) || g.life[cur.team][k]) return;
      const cell = g.board[cur.k];
      g.life[cur.team][k] = true;
      cur.used.push({ team: cur.team, k });
      if (k === 'fifty') { cur.fifty = true; cur.opts = fiftyOpts(cell); }
      else if (k === 'double') cur.double = true;
      else if (k === 'twice') cur.tries = 2;
      else if (k === 'pass') cur.team = 1 - cur.team;
      else if (k === 'call') cur.callEnd = Date.now() + 45000;
      g.stamp++;
      return;
    }
    case 'endCall': if (cur) { cur.callEnd = null; g.stamp++; } return;
    case 'reveal': if (g.phase === 'question' && cur) { cur.revealed = true; cur.callEnd = null; U.clearTimer(room); g.stamp++; } return;
    case 'right': case 'wrong': {
      if (g.phase !== 'question' || !cur) return;
      const cell = g.board[cur.k];
      if (m.a === 'wrong' && cur.tries > 1) { cur.tries--; cur.wrongOnce = true; g.stamp++; return; }
      let gain = 0;
      if (m.a === 'right') { gain = cell.l * (cur.double ? 2 : 1); U.addPts(g, 't' + cur.team, gain); }
      cell.done = true; cell.res = m.a === 'right' ? 't' + cur.team : 'x';
      cur.revealed = true; cur.gain = gain; cur.result = m.a; cur.callEnd = null;
      U.clearTimer(room);
      g.turn = 1 - cur.picker;
      g.phase = 'result'; g.stamp++;
      return;
    }
    case 'back':
      if (g.phase === 'result') {
        g.cur = null;
        g.phase = g.board.every((x) => x.done) ? 'over' : 'board';
        g.stamp++;
      }
      return;
    case 'toSetup': U.clearTimer(room); g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, round: g.round, turn: g.turn, cfg: g.cfg, life: g.life, teams: [g.cfg.t0, g.cfg.t1], pts: [g.scores[0].pts, g.scores[1].pts] };
  if (g.phase === 'setup' || host) {
    v.cats = C.all().sinjim.map((x) => ({ id: x.id, name: x.name, icon: x.icon, n: x.q.length, left: U.remaining(room, 'sinjim:' + x.id, x.q) }));
  }
  if (g.phase !== 'setup') {
    v.cols = g.cols;
    v.board = g.board.map((x) => ({ k: x.k, cat: x.cat, l: x.l, done: x.done, res: x.res }));
  }
  const cur = g.cur;
  if (cur) {
    const cell = g.board[cur.k];
    const show = cur.revealed;
    v.cur = {
      k: cur.k, team: cur.team, l: cell.l, cat: cell.catName, t: cell.t, q: cell.q,
      opts: cur.opts, fifty: cur.fifty, double: cur.double, tries: cur.tries, wrongOnce: !!cur.wrongOnce,
      callEnd: cur.callEnd, revealed: show, used: cur.used, result: cur.result || null, gain: cur.gain || 0,
    };
    if (cell.t === 'n' && cell.u) v.cur.u = cell.u;
    if (show || host) {
      v.cur.a = cell.a;
      if (cell.t === 'n') v.cur.tol = cell.tol;
    }
  }
  if (g.phase === 'over') {
    const [a, b] = g.scores;
    v.winner = a.pts === b.pts ? null : a.pts > b.pts ? a.name : b.name;
  }
  return v;
};

module.exports = G;
