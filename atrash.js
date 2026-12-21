// مين الأطرش — الكل يجاوب سؤالاً واحداً، ولاعب واحد (الأطرش) يجيه سؤال مختلف بدون ما يدري
const U = require('../lib/util');
const G = { id: 'atrash', name: 'مين الأطرش', min: 3 };
G.free = ['cfg'];

// [السؤال الأساسي، سؤال الأطرش] — الاثنين يُجاب عليهما باسم لاعب، بس معناهم مختلف تماماً
const BANK = [
  ['مين أكثر واحد يتأخر عن مواعيده؟', 'مين أكثر واحد ياكل كثير؟'],
  ['مين أكثر واحد يصير يبكي في الأفلام؟', 'مين أكثر واحد يسوق بسرعة؟'],
  ['مين أكثر واحد بخيل بيننا؟', 'مين أكثر واحد يحب السفر؟'],
  ['مين أكثر واحد يسهر للفجر؟', 'مين أكثر واحد يحب القطط؟'],
  ['مين أكثر واحد يقدر يعيش في الصحراء؟', 'مين أكثر واحد يخاف من الصراصير؟'],
  ['مين أكثر واحد يطبخ حلو؟', 'مين أكثر واحد يكذب بدون ما يحس؟'],
  ['مين لو انسجن بيطلع أول واحد؟', 'مين أكثر واحد يحب الشاي؟'],
  ['مين أكثر واحد يحب يتصور؟', 'مين أكثر واحد صوته عالي؟'],
  ['مين أكثر واحد يضيّع أغراضه؟', 'مين أكثر واحد يصير غني قبل ٣٠؟'],
  ['مين أكثر واحد يقدر يغني في عرس؟', 'مين أكثر واحد ينام في السيارة؟'],
  ['مين أكثر واحد يخاف من المرتفعات؟', 'مين أكثر واحد يحب الشوكولاتة؟'],
  ['مين أكثر واحد يكتب رسايل طويلة؟', 'مين أكثر واحد يتحمّس للكورة؟'],
  ['مين بيصير مشهور في السوشل ميديا؟', 'مين أكثر واحد يطلع من بيته بدون جوال؟'],
  ['مين أكثر واحد يحب يتفلسف؟', 'مين أكثر واحد يتعب بسرعة؟'],
  ['مين لو جاب لك هدية بتكون أحسن هدية؟', 'مين أكثر واحد يحب البحر؟'],
  ['مين أكثر واحد يقدر يسكت عن سر؟', 'مين أكثر واحد يتزوج قبل الباقين؟'],
  ['مين أكثر واحد يلبس شيك؟', 'مين أكثر واحد يعاند؟'],
  ['مين أكثر واحد يعطي نصايح؟', 'مين أكثر واحد ينسى اسم الناس؟'],
  ['مين أكثر واحد يحب القهوة؟', 'مين أكثر واحد يفتح مشروع بالمستقبل؟'],
  ['مين أكثر واحد يضحك على أي شي؟', 'مين أكثر واحد يشتري أشياء ما يحتاجها؟'],
  ['مين لو ضعنا في جزيرة بيدبّرنا؟', 'مين أكثر واحد يحب الألعاب الإلكترونية؟'],
  ['مين أكثر واحد يتأثر بكلام الناس؟', 'مين أكثر واحد يتأخر في الرد على الرسايل؟'],
  ['مين أكثر واحد يغار؟', 'مين أكثر واحد يعرف أسماء الأفلام؟'],
  ['مين أكثر واحد يحب يتحدى؟', 'مين أكثر واحد ما يحب الزحمة؟'],
  ['مين أكثر واحد يحب الأكل الحار؟', 'مين أكثر واحد يصير زعلان على أتفه شي؟'],
  ['مين أكثر واحد يشخّص الناس من أول نظرة؟', 'مين أكثر واحد يسوي حمية ويخربها؟'],
  ['مين أكثر واحد يوقف مع صاحبه وقت الشدة؟', 'مين أكثر واحد يحب البر والكشتة؟'],
  ['مين أكثر واحد يصحى بدري؟', 'مين أكثر واحد يحب يلعب بلوت؟'],
  ['مين أكثر واحد يرتب بيته؟', 'مين أكثر واحد يمثّل أحسن؟'],
  ['مين أكثر واحد يسولف بدون توقف؟', 'مين أكثر واحد يبي يصير مسؤول كبير؟'],
  ['مين أكثر واحد يحب الأطفال؟', 'مين أكثر واحد يقدر يسبح مسافة طويلة؟'],
  ['مين أكثر واحد يفتح الثلاجة كل خمس دقايق؟', 'مين أكثر واحد يوصل مبكر للمطار؟'],
  ['مين أكثر واحد يخبّي مشاعره؟', 'مين أكثر واحد يحب الخيل؟'],
  ['مين أكثر واحد يتحمل الألم؟', 'مين أكثر واحد يحفظ شعر؟'],
  ['مين أكثر واحد يعتمد عليه الكل؟', 'مين أكثر واحد يحب الأكل الشعبي؟'],
  ['مين أكثر واحد يعلق في الزحمة بدري؟', 'مين أكثر واحد يعرف يصلّح السيارات؟'],
  ['مين أكثر واحد يحب يكون في المقدمة؟', 'مين أكثر واحد يحب الهدوء؟'],
  ['مين أكثر واحد يتكلم أثناء النوم؟', 'مين أكثر واحد يحب العطور؟'],
  ['مين أكثر واحد ينسى يشحن جواله؟', 'مين أكثر واحد يحب المطاعم الجديدة؟'],
].map((p, i) => ({ id: 'at:' + i, q: p[0], odd: p[1] }));
G.BANK_SIZE = BANK.length;

G.init = (room) => ({
  type: 'atrash', stamp: 0, phase: 'setup', round: 0, cfg: { rounds: 5 },
  scores: [], card: null, odd: null, ans: {}, votes: {}, order: [], res: null, parts: [],
});
G.locked = (room) => !!room.game && room.game.phase !== 'setup';

const online = (room) => U.online(room).map((p) => p.id);
function begin(room, g) {
  const ids = online(room);
  if (ids.length < 3) { room.alert = { section: null, msg: 'تحتاج ٣ لاعبين على الأقل' }; return false; }
  const card = U.draw(room, 'atrash', BANK, { label: 'مين الأطرش' });
  if (!card) return false;
  U.syncScores(room, g);
  g.parts = ids;
  g.card = card; g.odd = U.pick(ids); g.ans = {}; g.votes = {}; g.order = []; g.res = null;
  g.round++; g.phase = 'answer'; g.stamp++;
  return true;
}
function maybeAllAnswered(room, g) {
  if (g.phase !== 'answer') return;
  if (g.parts.filter((id) => room.players.has(id)).every((id) => g.ans[id])) toReveal(g);
}
function toReveal(g) {
  g.order = U.shuffle(g.parts.filter((id) => g.ans[id]));
  g.phase = 'reveal'; g.stamp++;
}
function finishVote(room, g) {
  const tally = {};
  for (const v of Object.values(g.votes)) tally[v] = (tally[v] || 0) + 1;
  const arr = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  const top = arr[0], second = arr[1];
  const caught = !!top && top[0] === g.odd && (!second || top[1] > second[1]);
  const gains = {};
  if (caught) g.parts.forEach((id) => { if (id !== g.odd && g.votes[id] === g.odd) gains[id] = 1; });
  else gains[g.odd] = 2;
  for (const [id, d] of Object.entries(gains)) U.addPts(g, id, d);
  g.res = { caught, odd: g.odd, oddName: U.pname(room, g.odd), tally: arr.map(([id, n]) => ({ name: U.pname(room, id), n })), gains: Object.entries(gains).map(([id, d]) => ({ name: U.pname(room, id), d })) };
  g.phase = 'result'; g.stamp++;
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'player') {
    const pid = c.pid;
    if (!g.parts.includes(pid)) return;
    if (g.phase === 'answer' && m.a === 'answer' && room.players.has(m.target)) {
      g.ans[pid] = m.target;
      maybeAllAnswered(room, g);
    }
    if (g.phase === 'vote' && m.a === 'vote' && room.players.has(m.target) && m.target !== pid && g.parts.includes(m.target)) {
      g.votes[pid] = m.target;
      if (g.parts.filter((id) => room.players.has(id)).every((id) => g.votes[id])) finishVote(room, g);
    }
    return;
  }
  if (c.role !== 'host') return;
  switch (m.a) {
    case 'cfg': if (m.rounds) g.cfg.rounds = Math.max(1, Math.min(20, +m.rounds)); return;
    case 'start': if (g.phase === 'setup') { g.round = 0; g.scores = []; U.syncScores(room, g); begin(room, g); } return;
    case 'forceReveal': if (g.phase === 'answer') toReveal(g); return;
    case 'toVote': if (g.phase === 'reveal') { g.phase = 'vote'; g.stamp++; } return;
    case 'forceVote': if (g.phase === 'vote') finishVote(room, g); return;
    case 'next':
      if (g.phase === 'result') {
        if (g.round >= g.cfg.rounds) { g.phase = 'over'; g.stamp++; } else begin(room, g);
      }
      return;
    case 'finishNow': if (g.phase !== 'setup') { g.phase = 'over'; g.stamp++; } return;
    case 'again': g.phase = 'setup'; g.round = 0; g.scores.forEach((s) => { s.pts = 0; }); g.stamp++; return;
    case 'toSetup': g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const nm = (id) => U.pname(room, id);
  const v = { phase: g.phase, cfg: g.cfg, round: g.round, rounds: g.cfg.rounds };
  v.n = g.parts.length; v.answered = Object.keys(g.ans).length; v.voted = Object.keys(g.votes).length;
  if (g.phase === 'setup') v.left = U.remaining(room, 'atrash', BANK);
  // السؤال الأساسي يظهر للهوست دائماً، وللجميع بعد مرحلة الإجابات. سؤال الأطرش وهويته يظهران للهوست، وللجميع في النتيجة فقط
  if (g.card && (host || ['reveal', 'vote', 'result'].includes(g.phase))) v.q = g.card.q;
  if (host && g.card) { v.odd = g.card.odd; v.oddName = nm(g.odd); }
  if (['reveal', 'vote', 'result'].includes(g.phase)) v.answers = g.order.map((id) => nm(g.ans[id]));
  if (g.phase === 'result') { v.res = g.res; v.oddQ = g.card.odd; }
  if (c.role === 'player') {
    const me = c.pid;
    v.inGame = g.parts.includes(me);
    v.options = g.parts.map((id) => ({ id, name: nm(id) }));
    if (v.inGame && g.phase === 'answer') { v.myQ = me === g.odd ? g.card.odd : g.card.q; v.myAns = g.ans[me] ? nm(g.ans[me]) : null; }
    if (v.inGame && g.phase === 'vote') { v.myVote = g.votes[me] ? nm(g.votes[me]) : null; v.options = v.options.filter((o) => o.id !== me); }
    if (g.phase === 'result') v.wasMe = me === g.odd;
  }
  return v;
};

module.exports = G;
