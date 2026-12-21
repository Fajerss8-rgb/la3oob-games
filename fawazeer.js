// فوازير — الهوست يدخل أسماء المشاركين ويدير كل شيء
const U = require('../lib/util');
const C = require('../lib/content');
const G = { id: 'fawazeer', name: 'فوازير', min: 0 };
G.free = ['cfg', 'addPart', 'delPart', 'setPick', 'setBid'];
const ORDER = ['qa', 'mind', 'five', 'thirty', 'letters', 'images'];
const SEGNAME = { qa: 'أسئلة وأجوبة', mind: 'اللي ببالي ببالك', five: 'تحدي الخمس ثواني', thirty: 'تحدي الثلاثين', letters: 'تحدي الحروف', images: 'تحدي الصور' };

G.init = () => ({
  type: 'fawazeer', stamp: 0, phase: 'setup', seg: null, parts: [],
  cfg: {
    on: { qa: true, mind: true, five: true, thirty: true, letters: true, images: true },
    mindRounds: 3, thirtyRounds: 3, lettersRounds: 1, imagesRounds: 4, wordPts: 2,
    qaPts: 1, fivePts: 1, mindPts: 2, imgPts: 2, letterPts: 2, lead: 2,
  },
  scores: [], s: null, notice: null,
});
G.locked = () => false;

const N = (g) => g.parts.length;
function counts(g) {
  const n = N(g);
  return { qa: n, five: 2 * n, mind: g.cfg.mindRounds, thirty: g.cfg.thirtyRounds, letters: g.cfg.lettersRounds, images: g.cfg.imagesRounds };
}
function pool(seg) { return C.all().fawazeer[seg]; }
const pn = (g, id) => (g.parts.find((p) => p.id === id) || {}).name || '؟';

function beginSeg(room, g, seg) {
  g.seg = seg; g.phase = 'seg'; g.notice = null; g.stamp++;
  const total = counts(g)[seg];
  g.s = { total, idx: -1, step: 'idle', item: null };
  if (seg === 'letters') {
    // تصفير الجميع وإعطاء المتصدر أفضلية
    const mx = Math.max(0, ...g.scores.map((s) => s.pts));
    const leaders = mx > 0 ? g.scores.filter((s) => s.pts === mx).map((s) => s.name) : [];
    g.archive = g.scores.map((s) => ({ name: s.name, pts: s.pts }));
    g.scores.forEach((s) => { s.pts = mx > 0 && s.pts === mx ? g.cfg.lead : 0; });
    g.notice = leaders.length ? 'تم تصفير النقاط — المتصدر (' + leaders.join('، ') + ') يبدأ بـ +' + g.cfg.lead : 'تم تصفير النقاط';
  }
  nextItem(room, g);
}
function nextEnabled(g) {
  const i = g.seg ? ORDER.indexOf(g.seg) : -1;
  return ORDER.slice(i + 1).find((s) => g.cfg.on[s]) || null;
}
// ===== تحدي الحروف: كلمة من ٣ حروف، أسئلة تدور على حروفها بالترتيب =====
const nz = (x) => String(x).replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/^ال(?=.)/, '');
function drawWord(room) {
  const C = require('../lib/content').all().fawazeer;
  const usedW = U.usedSet(room, 'fw_lwords');
  const av = C.lwords.filter((x) => !usedW.has(x.id));
  if (!av.length) { U.draw(room, 'fw_lwords', [], { label: 'فوازير — تحدي الحروف' }); return null; }
  const wd = U.pick(av); usedW.add(wd.id);
  return { id: wd.id, w: wd.w, ls: [...wd.w] };
}
function clearBell(room) { room.bell.order = []; }
function drawQ(room, g) { // سؤال جديد لحرف المؤشر الحالي
  const s = g.s, it = s.item;
  U.clearTimer(room); s.timeUp = false; clearBell(room);
  const C = require('../lib/content').all().fawazeer;
  const used = U.usedSet(room, 'fw_lwords');
  const l = it.ls[s.ptr];
  const av = C.letters.filter((q) => q.l === l && nz(q.a) !== nz(it.w) && !q.q.includes(it.w) && !used.has(q.id));
  if (!av.length) { U.draw(room, 'fw_lwords', [], { label: 'فوازير — أسئلة حرف ' + l }); s.step = 'empty'; return; }
  const q = U.pick(av); used.add(q.id); s.cur = q;
}
function nextPtr(s) {
  const n = s.item.ls.length;
  for (let k = 1; k <= n; k++) { const i = (s.ptr + k) % n; if (!s.rev[i]) return i; }
  return s.ptr;
}
function nextItem(room, g) {
  const s = g.s;
  U.clearTimer(room);
  s.idx++; g.stamp++;
  if (s.idx >= s.total) { s.step = 'done'; s.item = null; return; }
  const seg = g.seg;
  const it = seg === 'letters' ? drawWord(room) : U.draw(room, 'fw_' + seg, pool(seg), { label: 'فوازير — ' + SEGNAME[seg] });
  if (!it) { s.idx--; s.step = 'empty'; return; }
  s.item = it; s.who = null; s.res = null; s.award = null; s.bids = {}; s.picks = {}; s.bidder = null;
  s.resolved = false;
  if (seg === 'qa' || seg === 'five') { s.who = g.parts[s.idx % N(g)].id; s.step = 'ask'; }
  else if (seg === 'mind') { s.secret = Math.floor(Math.random() * it.o.length); s.step = 'pick'; }
  else if (seg === 'thirty') s.step = 'bid';
  else if (seg === 'images') s.step = 'play';
  else { s.step = 'play'; s.rev = [false, false, false]; s.ptr = 0; s.log = []; s.formed = null; s.bonus = 0; s.cur = null; drawQ(room, g); }
}
function award(g, pid, pts) { U.addPts(g, pid, pts); }

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role !== 'host') return;
  const s = g.s;
  switch (m.a) {
    case 'addPart': {
      if (g.phase !== 'setup') return;
      const name = String(m.name || '').trim().slice(0, 18);
      if (!name || g.parts.length >= 30 || g.parts.some((p) => p.name === name)) return;
      const id = 'f' + U.token().slice(0, 5);
      g.parts.push({ id, name }); g.scores.push({ id, name, pts: 0 });
      return;
    }
    case 'delPart':
      if (g.phase !== 'setup') return;
      g.parts = g.parts.filter((p) => p.id !== m.id); g.scores = g.scores.filter((p) => p.id !== m.id);
      return;
    case 'cfg': {
      if (g.phase !== 'setup') return;
      const c2 = g.cfg;
      if (m.seg && ORDER.includes(m.seg)) c2.on[m.seg] = !!m.on;
      const num = (k, lo, hi) => { if (m[k] != null) c2[k] = Math.max(lo, Math.min(hi, +m[k] || lo)); };
      num('mindRounds', 1, 15); num('thirtyRounds', 1, 15); num('lettersRounds', 1, 30); num('wordPts', 0, 10); num('imagesRounds', 1, 30);
      num('qaPts', 1, 10); num('fivePts', 1, 10); num('mindPts', 1, 10); num('imgPts', 1, 10); num('letterPts', 1, 10); num('lead', 0, 10);
      return;
    }
    case 'begin': {
      if (g.phase !== 'setup') return;
      if (N(g) < 2) { room.alert = { section: null, msg: 'أضف مشاركَين على الأقل' }; return; }
      const first = ORDER.find((x) => g.cfg.on[x]);
      if (!first) return;
      beginSeg(room, g, first);
      return;
    }
    case 'advance': {
      if (g.phase !== 'seg' && g.phase !== 'segBreak') return;
      if (g.phase === 'seg' && g.seg === 'letters' && g.s && g.s.step === 'play') return; // لازم أحد يكوّن الكلمة
      const nx = nextEnabled(g);
      if (!nx) { g.phase = 'final'; g.stamp++; g.s = null; U.clearTimer(room); return; }
      beginSeg(room, g, nx);
      return;
    }
    case 'finishNow': g.phase = 'final'; g.stamp++; U.clearTimer(room); return;
    case 'toSetup': U.clearTimer(room); g.phase = 'setup'; g.seg = null; g.stamp++; return;
    case 'restart': // لعبة جديدة بنفس المشاركين
      U.clearTimer(room);
      g.scores.forEach((x) => { x.pts = 0; });
      g.phase = 'setup'; g.seg = null; g.s = null; g.stamp++;
      return;
  }
  if (g.phase !== 'seg' || !s) return;
  const seg = g.seg;
  switch (m.a) {
    case 'next':
      if (s.step === 'reveal' || s.step === 'empty') nextItem(room, g);
      return;
    case 'ok': case 'bad': {
      if (seg === 'qa' && s.step === 'ask') {
        if (m.a === 'ok') award(g, s.who, g.cfg.qaPts);
        s.res = m.a; s.step = 'reveal'; g.stamp++;
      } else if (seg === 'five' && (s.step === 'ask' || s.step === 'timer' || s.step === 'timeup')) {
        U.clearTimer(room);
        if (m.a === 'ok') award(g, s.who, g.cfg.fivePts);
        s.res = m.a; s.step = 'reveal'; g.stamp++;
      }
      return;
    }
    case 'startFive':
      if (seg === 'five' && s.step === 'ask') {
        s.step = 'timer'; g.stamp++;
        U.setTimer(room, 5, (r, gg) => { if (gg.s.step === 'timer') gg.s.step = 'timeup'; });
      }
      return;
    case 'setPick':
      if (seg === 'mind' && s.step === 'pick' && g.parts.some((p) => p.id === m.pid)) {
        const i = +m.i;
        if (i >= 0 && i < s.item.o.length) s.picks[m.pid] = i;
      }
      return;
    case 'revealMind':
      if (seg === 'mind' && s.step === 'pick') {
        const missing = g.parts.some((p) => s.picks[p.id] == null);
        if (missing) { room.alert = { section: null, msg: 'سجّل اختيار كل المشاركين أولاً' }; return; }
        s.pts = {};
        g.parts.forEach((p) => {
          const same = s.picks[p.id] === s.secret;
          s.pts[p.id] = same ? 0 : g.cfg.mindPts;
          if (!same) award(g, p.id, g.cfg.mindPts);
        });
        s.step = 'reveal'; g.stamp++;
      }
      return;
    case 'setBid':
      if (seg === 'thirty' && s.step === 'bid' && g.parts.some((p) => p.id === m.pid)) {
        const n = Math.max(0, Math.min(200, Math.floor(+m.n || 0)));
        if (n) s.bids[m.pid] = n; else delete s.bids[m.pid];
      }
      return;
    case 'startThirty':
      if (seg === 'thirty' && s.step === 'bid') {
        const e = Object.entries(s.bids).sort((a, b) => b[1] - a[1]);
        if (!e.length) { room.alert = { section: null, msg: 'سجّل مزايدة مشارك واحد على الأقل' }; return; }
        s.bidder = e[0][0]; s.bid = e[0][1]; s.step = 'timer'; g.stamp++;
        U.setTimer(room, 30, (r, gg) => { if (gg.s.step === 'timer') gg.s.step = 'count'; });
      }
      return;
    case 'finishThirty':
      if (seg === 'thirty' && (s.step === 'timer' || s.step === 'count')) {
        U.clearTimer(room);
        const cnt = Math.max(0, Math.floor(+m.count || 0));
        s.count = cnt; s.ok = cnt >= s.bid;
        s.gain = s.ok ? Math.max(1, Math.ceil(s.bid / 10)) : 0;
        if (s.ok) award(g, s.bidder, s.gain);
        s.step = 'reveal'; g.stamp++;
      }
      return;
    case 'award': // letters / images
      if (seg === 'letters' && s.step === 'play' && g.parts.some((p) => p.id === m.pid)) {
        award(g, m.pid, g.cfg.letterPts);
        s.rev[s.ptr] = true;
        s.log.push({ l: s.cur.l, a: s.cur.a, who: pn(g, m.pid), gain: g.cfg.letterPts });
        if (s.rev.every(Boolean)) { // اكتملت الحروف: من أكملها يفوز مباشرة
          award(g, m.pid, g.cfg.wordPts); s.formed = m.pid; s.bonus = g.cfg.wordPts; s.step = 'reveal';
          U.clearTimer(room); clearBell(room);
        } else { s.ptr = nextPtr(s); drawQ(room, g); }
        g.stamp++;
      } else if (seg === 'images' && s.step === 'play' && g.parts.some((p) => p.id === m.pid)) {
        award(g, m.pid, g.cfg.imgPts);
        s.award = m.pid; s.gain = g.cfg.imgPts; s.step = 'reveal'; g.stamp++;
      }
      return;
    case 'noOne':
      if (seg === 'letters' && s.step === 'play') { drawQ(room, g); g.stamp++; } // تغيير السؤال لنفس الحرف
      else if (seg === 'images' && s.step === 'play') { s.step = 'reveal'; g.stamp++; }
      return;
    case 'formWord': // من قال الكلمة صح — تنتهي الجولة ويأخذ المكافأة
      if (seg === 'letters' && s.step === 'play' && g.parts.some((p) => p.id === m.pid)) {
        award(g, m.pid, g.cfg.wordPts);
        s.formed = m.pid; s.bonus = g.cfg.wordPts; s.step = 'reveal'; U.clearTimer(room); clearBell(room); g.stamp++;
      }
      return;
  }
};

// ضغط الجرس: يبدأ عدّاد ١٠ ثواني للإجابة في تحدي الحروف
G.onBell = (room) => {
  const g = room.game;
  if (!g || g.phase !== 'seg' || g.seg !== 'letters' || !g.s || g.s.step !== 'play' || g.timerEnd) return;
  g.s.timeUp = false; g.stamp++;
  U.setTimer(room, 10, (r, gg) => { if (gg.s && gg.s.step === 'play') { gg.s.timeUp = true; gg.stamp++; } });
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = {
    phase: g.phase, cfg: g.cfg, parts: g.parts, seg: g.seg, segName: g.seg ? SEGNAME[g.seg] : null,
    order: ORDER.map((k) => ({ k, name: SEGNAME[k], on: g.cfg.on[k] })),
    counts: counts(g), notice: g.notice,
  };
  if (g.phase === 'setup') {
    v.left = Object.fromEntries(ORDER.map((k) => [k, k === 'letters' ? U.remaining(room, 'fw_lwords', require('../lib/content').all().fawazeer.lwords) : U.remaining(room, 'fw_' + k, pool(k))]));
    v.have = Object.fromEntries(ORDER.map((k) => [k, k === 'letters' ? require('../lib/content').all().fawazeer.lwords.length : pool(k).length]));
  }
  if (g.phase === 'final') {
    const mx = Math.max(...g.scores.map((s) => s.pts));
    v.winners = g.scores.filter((s) => s.pts === mx).map((s) => s.name);
    v.final = [...g.scores].sort((a, b) => b.pts - a.pts);
  }
  const s = g.s;
  if (s && g.phase === 'seg') {
    const seg = g.seg;
    const it = s.item;
    const rev = s.step === 'reveal';
    v.s = { idx: s.idx, total: s.total, step: s.step, who: s.who ? pn(g, s.who) : null, whoId: s.who, res: s.res || null };
    if (it) {
      if (seg === 'qa') { v.s.q = it.q; if (rev || host) v.s.a = it.a; }
      if (seg === 'five') v.s.q = it.q;
      if (seg === 'mind') {
        v.s.q = it.q; v.s.o = it.o;
        if (rev) { v.s.secret = it.o[s.secret]; v.s.picks = g.parts.map((p) => ({ name: p.name, pick: it.o[s.picks[p.id]], pts: s.pts[p.id] })); }
        if (host) { v.s.picksIdx = s.picks; v.s.secret = it.o[s.secret]; }
      }
      if (seg === 'thirty') {
        v.s.q = it.q;
        v.s.bids = g.parts.filter((p) => s.bids[p.id]).map((p) => ({ id: p.id, name: p.name, n: s.bids[p.id] })).sort((a, b) => b.n - a.n);
        if (s.bidder) { v.s.bidder = pn(g, s.bidder); v.s.bid = s.bid; }
        if (rev) { v.s.count = s.count; v.s.ok = s.ok; v.s.gain = s.gain; }
      }
      if (seg === 'letters') {
        v.s.slots = it.ls.map((ch, i) => (s.rev[i] || rev ? ch : null)); v.s.ptr = s.ptr; v.s.log = s.log; v.s.timeUp = !!s.timeUp;
        if (s.step === 'play' && s.cur) { v.s.q = s.cur.q; v.s.hint = s.cur.l; if (host) v.s.a = s.cur.a; }
        if (rev || host) v.s.word = it.w;
        if (rev) { v.s.formedName = s.formed ? pn(g, s.formed) : null; v.s.bonus = s.bonus || 0; }
      }
      if (seg === 'images') {
        v.s.e = it.e;
        if (rev || host) { v.s.p = it.p; v.s.a = it.a; }
      }
      if (rev && seg === 'images') {
        v.s.awardName = s.award ? pn(g, s.award) : null; v.s.gain = s.gain || 0;
      }
    }
  }
  return v;
};

module.exports = G;
