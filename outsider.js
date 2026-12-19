// برا السالفة
const U = require('../lib/util');
const C = require('../lib/content');
const G = { id: 'outsider', name: 'برا السالفة', min: 3 };
G.free = ['cfg', 'vote', 'guess'];

G.init = (room, cfg) => {
  const cats = C.all().outsider;
  const g = {
    type: 'outsider', stamp: 0, phase: 'setup', round: 0,
    cfg: { cats: cats.map((c) => c.id), discuss: 300 },
    scores: [], lastCat: null, parts: [], votes: {},
  };
  U.syncScores(room, g);
  return g;
};
G.locked = () => false;

function cats() { return C.all().outsider; }

function startRound(room, g) {
  const ps = U.online(room);
  if (ps.length < G.min) { room.alert = { section: null, msg: 'تحتاج ' + G.min + ' لاعبين على الأقل متصلين' }; return; }
  const sel = cats().filter((c) => g.cfg.cats.includes(c.id));
  if (!sel.length) { room.alert = { section: null, msg: 'اختر فئة واحدة على الأقل' }; return; }
  const pool = sel.flatMap((c) => c.words);
  const w = U.draw(room, 'outsider', pool, { label: 'برا السالفة', avoidKey: (x) => x.cat, last: g.lastCat });
  if (!w) return;
  U.syncScores(room, g);
  g.lastCat = w.cat; g.word = w.w; g.catName = w.catName;
  g.parts = ps.map((p) => p.id);
  g.outsider = U.pick(g.parts);
  g.votes = {}; g.caught = null; g.guess = null; g.guessPending = false; g.result = null; g.tally = null;
  g.round++; g.phase = 'discuss'; g.stamp++;
  U.setTimer(room, g.cfg.discuss, (r, gg) => { if (gg.phase === 'discuss') gg.phase = 'vote'; });
}

function closeVote(room, g) {
  U.clearTimer(room);
  const counts = {};
  Object.values(g.votes).forEach((t) => { counts[t] = (counts[t] || 0) + 1; });
  g.tally = Object.entries(counts).map(([id, n]) => ({ id, name: U.pname(room, id), n })).sort((a, b) => b.n - a.n);
  const top = g.tally[0];
  const tie = g.tally.length > 1 && g.tally[1].n === top.n;
  g.stamp++;
  if (!top || tie) { g.caught = null; return finish(room, g, 'نفد التصويت بدون إجماع'); }
  g.votedOut = top.id;
  if (top.id === g.outsider) { g.caught = true; g.phase = 'guess'; }
  else { g.caught = false; finish(room, g, 'صوّتوا على بريء'); }
}

function finish(room, g, why) {
  U.clearTimer(room);
  g.phase = 'result'; g.stamp++;
  const guessOk = g.guessOk === true;
  let winner;
  if (g.caught && !guessOk) {
    winner = 'players';
    g.parts.filter((id) => id !== g.outsider).forEach((id) => U.addPts(g, id, 1));
  } else {
    winner = 'outsider';
    U.addPts(g, g.outsider, 2);
  }
  g.result = { winner, why: g.caught && guessOk ? 'خمّن السالفة صح' : why || (g.caught ? 'انكشف ولم يخمّن' : '') };
}

G.act = (room, c, m) => {
  const g = room.game;
  const host = c.role === 'host';
  if (host) {
    switch (m.a) {
      case 'cfg':
        if (g.phase !== 'setup' && g.phase !== 'result') return;
        if (Array.isArray(m.cats)) g.cfg.cats = m.cats.filter((id) => cats().some((x) => x.id === id));
        if (m.discuss) g.cfg.discuss = Math.max(30, Math.min(1800, +m.discuss));
        return;
      case 'start': case 'next':
        if (g.phase === 'setup' || g.phase === 'result') return startRound(room, g);
        return;
      case 'openVote':
        if (g.phase === 'discuss') { U.clearTimer(room); g.phase = 'vote'; g.stamp++; }
        return;
      case 'closeVote':
        if (g.phase === 'vote' && Object.keys(g.votes).length) closeVote(room, g);
        return;
      case 'judge':
        if (g.phase === 'guess') { g.guessOk = !!m.ok; finish(room, g); }
        return;
      case 'toSetup':
        U.clearTimer(room); g.phase = 'setup'; g.stamp++; return;
    }
    return;
  }
  if (c.role !== 'player') return;
  if (m.a === 'vote' && g.phase === 'vote' && g.parts.includes(c.pid) && g.parts.includes(m.target) &&
      m.target !== c.pid && !g.votes[c.pid]) {
    g.votes[c.pid] = m.target;
    const need = g.parts.filter((id) => (room.players.get(id) || {}).on > 0).length;
    if (Object.keys(g.votes).length >= need) closeVote(room, g);
  } else if (m.a === 'guess' && g.phase === 'guess' && c.pid === g.outsider && g.guess == null) {
    g.guess = String(m.text || '').slice(0, 40);
    if (U.norm(g.guess) === U.norm(g.word)) { g.guessOk = true; finish(room, g); }
  }
};

G.view = (room, c) => {
  const g = room.game;
  const ph = g.phase;
  const host = c.role === 'host';
  const names = (ids) => ids.map((id) => ({ id, name: U.pname(room, id) }));
  const v = { phase: ph, round: g.round };
  const catList = cats().map((x) => ({ id: x.id, name: x.name, icon: x.icon, n: x.words.length, left: U.remaining(room, 'outsider', x.words) }));
  if (ph === 'setup' || host) { v.cats = catList; v.cfg = g.cfg; v.min = G.min; }
  if (ph !== 'setup') {
    v.catName = g.catName;
    v.voted = Object.keys(g.votes).length;
    v.total = g.parts.filter((id) => (room.players.get(id) || {}).on > 0).length;
    v.parts = names(g.parts);
    if (g.tally) v.tally = g.tally;
    if (ph === 'guess' || ph === 'result') v.votedOut = U.pname(room, g.votedOut || g.outsider);
    if (ph === 'guess' && (host || c.role === 'screen')) v.guessIn = g.guess;
    if (ph === 'result') {
      v.word = g.word; v.outsider = U.pname(room, g.outsider); v.guess = g.guess; v.res = g.result;
    }
  }
  if (host && ph !== 'setup') {
    v.word = g.word; v.outsider = U.pname(room, g.outsider); v.guess = g.guess;
    v.votesList = Object.entries(g.votes).map(([a, b]) => ({ from: U.pname(room, a), to: U.pname(room, b) }));
  }
  if (c.role === 'player' && ph !== 'setup') {
    const inRound = g.parts.includes(c.pid);
    v.inRound = inRound;
    if (inRound && (ph === 'discuss' || ph === 'vote' || ph === 'guess')) {
      v.secret = c.pid === g.outsider ? { out: true } : { word: g.word };
    }
    v.myVote = g.votes[c.pid] || null;
    v.canGuess = ph === 'guess' && c.pid === g.outsider && g.guess == null;
    v.iAmOutsider = ph === 'result' ? c.pid === g.outsider : undefined;
  }
  return v;
};

module.exports = G;
