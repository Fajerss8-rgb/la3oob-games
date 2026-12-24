// أحلى كذبة — حقيقة ناقصة كلمة، كل لاعب يألف جواب كاذب مقنع، وبعدين الكل يحاول يكشف الجواب الصح
const U = require('../lib/util');
const G = { id: 'fibs', name: 'أحلى كذبة', min: 3 };
G.free = ['cfg'];

// [الجملة فيها ___ ، الجواب الصحيح]
const BANK = [
  ['الأخطبوط عنده ___ قلوب.', '٣'], ['لون دم الأخطبوط ___.', 'أزرق'], ['عدد عظام جسم الإنسان البالغ ___ عظمة.', '٢٠٦'],
  ['أكبر عضو في جسم الإنسان هو ___.', 'الجلد'], ['أصغر عظمة في جسم الإنسان توجد في ___.', 'الأذن'], ['أطول عظمة في جسم الإنسان هي عظمة ___.', 'الفخذ'],
  ['العسل لا ___ مهما طال تخزينه.', 'يفسد'], ['الموز من الناحية النباتية يُصنّف على أنه نوع من ___.', 'التوت'], ['الفلفل الحار يحصل على حرارته من مادة اسمها ___.', 'الكابسيسين'],
  ['الدلفين ينام بنصف ___ فقط.', 'دماغه'], ['الكوالا لديه بصمات أصابع تشبه بصمات ___.', 'الإنسان'], ['أسرع طائر في العالم (أثناء الانقضاض) هو ___.', 'الصقر الجوال'],
  ['الفيل هو الحيوان الثديي الوحيد الذي لا يستطيع ___.', 'القفز'], ['أسرع حيوان بري على الأرض هو ___.', 'الفهد'], ['بعض أنواع الحلزون تقدر تنام لمدة تصل إلى ___.', 'ثلاث سنوات'],
  ['على كوكب الزهرة اليوم الواحد أطول من ___.', 'سنته'], ['أقرب كوكب للشمس هو ___.', 'عطارد'], ['أكبر كوكب في المجموعة الشمسية هو ___.', 'المشتري'],
  ['سرعة الضوء تقريباً ___ ألف كيلومتر في الثانية.', '٣٠٠'], ['أكثر معدن وفرة في القشرة الأرضية هو ___.', 'الألومنيوم'], ['الرمز الكيميائي للذهب هو ___.', 'Au'],
  ['أصغر دولة في العالم مساحةً هي ___.', 'الفاتيكان'], ['العاصمة الإدارية لأستراليا هي ___.', 'كانبرا'], ['المدينة التي تقع في قارتين آسيا وأوروبا هي ___.', 'إسطنبول'],
  ['أعمق نقطة في المحيطات تقع في خندق ___.', 'ماريانا'], ['البحر الوحيد في العالم بدون أي سواحل هو بحر ___.', 'سرغاسو'], ['أكبر صحراء حارة في العالم هي ___.', 'الصحراء الكبرى'],
  ['الدولة الأكثر جزراً في العالم هي ___.', 'السويد'], ['أول دولة منحت المرأة حق التصويت (عام ١٨٩٣) هي ___.', 'نيوزيلندا'], ['أكثر لغة تُتحدث كلغة أم في العالم هي ___.', 'الصينية'],
  ['جامعة القرويين، أقدم جامعة ما زالت تعمل، تقع في مدينة ___.', 'فاس'], ['أول إنسان مشى على القمر هو نيل ___.', 'أرمسترونغ'], ['العملة الرسمية لليابان هي ___.', 'الين'],
  ['تأسست المملكة العربية السعودية عام ___.', '١٩٣٢'], ['اليوم الوطني السعودي يوافق ٢٣ من شهر ___.', 'سبتمبر'], ['أعلى قمة جبلية في السعودية هي جبل ___.', 'السودة'],
  ['عدد دول مجلس التعاون الخليجي ___ دول.', '٦'], ['عدد أسنان الإنسان البالغ ___ سنّاً.', '٣٢'], ['الحصان يقدر ينام وهو ___.', 'واقف'],
  ['أول كتاب طبعه غوتنبرغ بالمطبعة الحديثة كان ___.', 'الإنجيل'], ['أكبر قارة في العالم مساحةً هي ___.', 'آسيا'],
].map((p, i) => ({ id: 'fb:' + i, q: p[0], a: p[1] }));
G.BANK_SIZE = BANK.length;

const norm = (s) => String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\p{L}\p{N}]/gu, '').toLowerCase().replace(/^ال/, '');

G.init = () => ({ type: 'fibs', stamp: 0, phase: 'setup', round: 0, cfg: { rounds: 5 }, scores: [], card: null, parts: [], fakes: {}, rej: {}, opts: [], picks: {}, res: null });
G.locked = (room) => !!room.game && room.game.phase !== 'setup';

function begin(room, g) {
  const ids = U.online(room).map((p) => p.id);
  if (ids.length < 3) { room.alert = { section: null, msg: 'تحتاج ٣ لاعبين على الأقل' }; return false; }
  const card = U.draw(room, 'fibs', BANK, { label: 'أحلى كذبة' });
  if (!card) return false;
  U.syncScores(room, g);
  g.parts = ids; g.card = card; g.fakes = {}; g.rej = {}; g.opts = []; g.picks = {}; g.res = null;
  g.round++; g.phase = 'write'; g.stamp++;
  return true;
}
const liveParts = (room, g) => g.parts.filter((id) => room.players.has(id));
function toPick(room, g) {
  const map = new Map();
  for (const id of g.parts) {
    const t = g.fakes[id]; if (!t) continue;
    const k = norm(t);
    if (!map.has(k)) map.set(k, { text: t, by: [] });
    map.get(k).by.push(id);
  }
  const list = [...map.values()].map((o, i) => ({ id: 'o' + i, text: o.text, by: o.by, truth: false }));
  list.push({ id: 'ot', text: g.card.a, by: [], truth: true });
  g.opts = U.shuffle(list);
  g.phase = 'pick'; g.stamp++;
}
function reveal(room, g) {
  const gains = {};
  const add = (id, d) => { gains[id] = (gains[id] || 0) + d; };
  g.res = g.opts.map((o) => {
    const voters = Object.entries(g.picks).filter(([, oid]) => oid === o.id).map(([pid]) => pid);
    if (o.truth) voters.forEach((p) => add(p, 2)); else o.by.forEach((a) => add(a, voters.length));
    return { text: o.text, truth: o.truth, by: o.by.map((id) => U.pname(room, id)), voters: voters.map((id) => U.pname(room, id)) };
  });
  for (const [id, d] of Object.entries(gains)) if (d) U.addPts(g, id, d);
  g.gains = Object.entries(gains).filter(([, d]) => d).map(([id, d]) => ({ name: U.pname(room, id), d }));
  g.phase = 'reveal'; g.stamp++;
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'player') {
    const me = c.pid;
    if (!g.parts.includes(me)) return;
    if (g.phase === 'write' && m.a === 'fake') {
      const t = String(m.text || '').trim().slice(0, 40);
      if (!t) return;
      if (norm(t) === norm(g.card.a)) { g.rej[me] = true; delete g.fakes[me]; return; }
      delete g.rej[me]; g.fakes[me] = t;
      if (liveParts(room, g).every((id) => g.fakes[id])) toPick(room, g);
      return;
    }
    if (g.phase === 'pick' && m.a === 'pick') {
      const o = g.opts.find((x) => x.id === m.opt);
      if (!o || o.by.includes(me)) return;
      g.picks[me] = o.id;
      if (liveParts(room, g).every((id) => g.picks[id])) reveal(room, g);
    }
    return;
  }
  if (c.role !== 'host') return;
  switch (m.a) {
    case 'cfg': if (m.rounds) g.cfg.rounds = Math.max(1, Math.min(20, +m.rounds)); return;
    case 'start': if (g.phase === 'setup') { g.round = 0; g.scores = []; begin(room, g); } return;
    case 'forcePick': if (g.phase === 'write' && Object.keys(g.fakes).length) toPick(room, g); return;
    case 'forceReveal': if (g.phase === 'pick') reveal(room, g); return;
    case 'next': if (g.phase === 'reveal') { if (g.round >= g.cfg.rounds) { g.phase = 'over'; g.stamp++; } else begin(room, g); } return;
    case 'again': g.phase = 'setup'; g.round = 0; g.scores.forEach((s) => { s.pts = 0; }); g.stamp++; return;
    case 'toSetup': g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, round: g.round, rounds: g.cfg.rounds, cfg: g.cfg, n: g.parts.length };
  if (g.phase === 'setup') v.left = U.remaining(room, 'fibs', BANK);
  if (g.card && g.phase !== 'setup' && g.phase !== 'over') v.q = g.card.q;
  if (host && g.card && g.phase !== 'setup') v.truth = g.card.a;
  if (g.phase === 'write') v.written = Object.keys(g.fakes).length;
  if (g.phase === 'pick') { v.picked = Object.keys(g.picks).length; v.optsN = g.opts.length; }
  if (g.phase === 'reveal') { v.res = g.res; v.gains = g.gains; v.truth = g.card.a; }
  if (c.role === 'player') {
    const me = c.pid;
    v.inGame = g.parts.includes(me);
    if (v.inGame && g.phase === 'write') { v.mine = g.fakes[me] || null; v.rejected = !!g.rej[me]; }
    if (v.inGame && g.phase === 'pick') { v.opts = g.opts.filter((o) => !o.by.includes(me)).map((o) => ({ id: o.id, text: o.text })); v.myPick = g.picks[me] || null; }
  }
  return v;
};

module.exports = G;
