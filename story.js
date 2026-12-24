// وش القصة؟ — سؤال أو موقف مفتوح، الكل يكتب إجابته سراً، تصويت على أضحك إجابة، ثم تخمين مين كتب أفضل إجابة
const U = require('../lib/util');
const G = { id: 'story', name: 'وش القصة؟', min: 3 };
G.free = ['cfg'];

const BANK = [
  'وش أسوأ عذر ممكن تقوله لو تأخرت على عزيمة؟', 'اكتب قانون غريب لو صرت مدير المدرسة ليوم واحد.', 'وش أغرب شي ممكن تلقاه في جيب أبوك؟',
  'وش اسم المطعم اللي ما راح يفلس أبداً؟', 'اكتب أسوأ نصيحة ممكن تعطيها لعريس جديد.', 'وش اللي تقوله لما تضبط نفسك تتكلم لوحدك؟',
  'وش أول شي تسويه لو صحيت وانت صرت غني فجأة؟', 'اكتب عنوان خبر عاجل مضحك عن حارتكم.', 'وش السبب الحقيقي اللي خلى الدجاجة تعبر الشارع؟',
  'اكتب اسم فيلم يوصف حياتك هالأسبوع.', 'وش أغرب عذر سمعته من واحد ما سوى الواجب؟', 'لو القطط تتكلم، وش أول جملة بتقولها لك؟',
  'وش اللي مكتوب بالورقة اللي لقيتها بالمصعد؟', 'اكتب إعلان لبيع شي ما أحد يبي يشتريه.', 'وش اللي يقوله المطوّع الجديد في أول خطبة يلقيها؟',
  'وش اسم الدواء اللي يعالج الزهق؟ وكيف تاخذه؟', 'اكتب أسوأ اسم تسمّي فيه مطعم شاورما.', 'وش اللي يقوله الجوال لما ينشحن مرة وحدة بالأسبوع؟',
  'وش الشي اللي تسويه أمك لما تقول «ثواني وأجهز»؟', 'اكتب أغرب شرط ممكن تحطه عشان توافق تروح رحلة.', 'وش أول جملة تقولها لو قابلت واحد من المستقبل؟',
  'اكتب الأسباب الثلاثة اللي تخلي الواحد ينام بالمجلس.', 'وش الشي المحرج اللي ممكن يطلع بالشاشة وانت تعرض للناس؟', 'اكتب وصية غريبة لو كنت بتسافر ٣ أيام بس.',
  'وش اللي يقوله الجمل لما يشوف سيارة جديدة؟', 'وش الاسم اللي تسميه لفرقة غنائية من أصحابك؟', 'اكتب أغرب شي ممكن يجي على قائمة طعام عرس.',
  'وش السر اللي ما أحد يعرفه عن صاحبك الأقرب (مضحك)؟', 'لو كنت ستيكر في الواتساب، وش بيكون شكلك؟', 'وش اللي بيصير لو كل يوم جمعة صار الاثنين؟',
  'اكتب أسوأ اعتذار ممكن تقوله لواحد داست على رجله.', 'وش الجملة اللي ما لازم تقولها لحارس الأمن؟', 'اكتب اسم شركة تبيع ملح وهي مدّعية إنها تقنية.',
  'وش اللي يقوله المنبّه لما تطفيه خامس مرة؟', 'اكتب ثلاث كلمات يوصفون فيها صاحبك لو كان فاكهة.', 'وش آخر شي تتوقع يفكر فيه الشخص اللي معك بالمصعد؟',
  'وش اسم الكتاب اللي ما أحد قرأه وكلهم يمدحونه؟', 'اكتب نكتة قصيرة بدون ما تقول ولا كلمة مضحكة.', 'وش أغرب تحدّي ممكن تحطه لصاحبك مقابل ١٠٠ ريال؟',
].map((q, i) => ({ id: 'st:' + i, q }));
G.BANK_SIZE = BANK.length;

G.init = () => ({ type: 'story', stamp: 0, phase: 'setup', round: 0, cfg: { rounds: 5 }, scores: [], card: null, parts: [], ans: {}, order: [], votes: {}, top: null, guesses: {}, res: null });
G.locked = (room) => !!room.game && room.game.phase !== 'setup';

const nm = (room, id) => U.pname(room, id);
const liveParts = (room, g) => g.parts.filter((id) => room.players.has(id));

function begin(room, g) {
  const ids = U.online(room).map((p) => p.id);
  if (ids.length < 3) { room.alert = { section: null, msg: 'تحتاج ٣ لاعبين على الأقل' }; return false; }
  const card = U.draw(room, 'story', BANK, { label: 'وش القصة؟' });
  if (!card) return false;
  U.syncScores(room, g);
  g.parts = ids; g.card = card; g.ans = {}; g.order = []; g.votes = {}; g.top = null; g.guesses = {}; g.res = null;
  g.round++; g.phase = 'write'; g.stamp++;
  return true;
}
function toVote(g) { g.order = U.shuffle(g.parts.filter((id) => g.ans[id])); g.phase = 'vote'; g.stamp++; }
function toGuess(room, g) {
  const cnt = {};
  Object.values(g.votes).forEach((a) => { cnt[a] = (cnt[a] || 0) + 1; });
  const best = Math.max(0, ...Object.values(cnt));
  g.top = best ? U.pick(Object.keys(cnt).filter((k) => cnt[k] === best)) : U.pick(g.order);
  g.phase = 'guess'; g.stamp++;
}
function reveal(room, g) {
  const gains = {};
  const add = (id, d) => { gains[id] = (gains[id] || 0) + d; };
  const cnt = {};
  Object.values(g.votes).forEach((a) => { cnt[a] = (cnt[a] || 0) + 1; });
  for (const [a, n] of Object.entries(cnt)) add(a, n);
  let any = false;
  for (const [pid, t] of Object.entries(g.guesses)) if (t === g.top) { add(pid, 1); any = true; }
  if (!any) add(g.top, 2);
  for (const [id, d] of Object.entries(gains)) U.addPts(g, id, d);
  g.res = {
    list: g.order.map((id) => ({ text: g.ans[id], by: nm(room, id), votes: cnt[id] || 0, top: id === g.top })),
    top: nm(room, g.top), caught: any, guessers: Object.entries(g.guesses).filter(([, t]) => t === g.top).map(([p]) => nm(room, p)),
    gains: Object.entries(gains).filter(([, d]) => d).map(([id, d]) => ({ name: nm(room, id), d })),
  };
  g.phase = 'reveal'; g.stamp++;
}

G.act = (room, c, m) => {
  const g = room.game;
  if (c.role === 'player') {
    const me = c.pid;
    if (!g.parts.includes(me)) return;
    if (g.phase === 'write' && m.a === 'ans') {
      const t = String(m.text || '').trim().slice(0, 120);
      if (!t) return;
      g.ans[me] = t;
      if (liveParts(room, g).every((id) => g.ans[id])) toVote(g);
      return;
    }
    if (g.phase === 'vote' && m.a === 'vote' && g.order.includes(m.target) && m.target !== me) {
      g.votes[me] = m.target;
      if (liveParts(room, g).every((id) => g.votes[id])) toGuess(room, g);
      return;
    }
    if (g.phase === 'guess' && m.a === 'guess' && g.parts.includes(m.target) && me !== g.top) {
      g.guesses[me] = m.target;
      if (liveParts(room, g).filter((id) => id !== g.top).every((id) => g.guesses[id])) reveal(room, g);
    }
    return;
  }
  if (c.role !== 'host') return;
  switch (m.a) {
    case 'cfg': if (m.rounds) g.cfg.rounds = Math.max(1, Math.min(20, +m.rounds)); return;
    case 'start': if (g.phase === 'setup') { g.round = 0; g.scores = []; begin(room, g); } return;
    case 'forceVote': if (g.phase === 'write' && Object.keys(g.ans).length >= 2) toVote(g); return;
    case 'forceGuess': if (g.phase === 'vote') toGuess(room, g); return;
    case 'forceReveal': if (g.phase === 'guess') reveal(room, g); return;
    case 'next': if (g.phase === 'reveal') { if (g.round >= g.cfg.rounds) { g.phase = 'over'; g.stamp++; } else begin(room, g); } return;
    case 'again': g.phase = 'setup'; g.round = 0; g.scores.forEach((s) => { s.pts = 0; }); g.stamp++; return;
    case 'toSetup': g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const v = { phase: g.phase, round: g.round, rounds: g.cfg.rounds, cfg: g.cfg, n: g.parts.length };
  if (g.phase === 'setup') v.left = U.remaining(room, 'story', BANK);
  if (g.card && g.phase !== 'setup' && g.phase !== 'over') v.q = g.card.q;
  if (g.phase === 'write') v.written = Object.keys(g.ans).length;
  if (g.phase === 'vote' || g.phase === 'guess') {
    v.voted = Object.keys(g.votes).length; v.guessed = Object.keys(g.guesses).length;
    // الإجابات بدون أسماء وبترتيب عشوائي
    if (g.phase === 'vote') v.answers = g.order.map((id) => ({ id, text: g.ans[id] }));
    if (g.phase === 'guess') v.topText = g.ans[g.top];
  }
  if (g.phase === 'reveal') v.res = g.res;
  if (c.role === 'player') {
    const me = c.pid;
    v.inGame = g.parts.includes(me);
    if (v.inGame && g.phase === 'write') v.mine = g.ans[me] || null;
    if (v.inGame && g.phase === 'vote') { v.answers = g.order.filter((id) => id !== me).map((id) => ({ id, text: g.ans[id] })); v.myVote = g.votes[me] || null; }
    if (v.inGame && g.phase === 'guess') {
      v.isAuthor = me === g.top; v.myGuess = g.guesses[me] || null;
      v.options = g.parts.filter((id) => id !== me).map((id) => ({ id, name: nm(room, id) }));
    }
  } else if (c.role === 'host' && g.phase === 'guess') v.topBy = nm(room, g.top);
  return v;
};

module.exports = G;
