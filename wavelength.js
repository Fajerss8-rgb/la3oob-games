// على نفس الموجة — فريقان، والمرشد يوجّه فريقه لمنطقة مخفية على قوس بين طرفين متضادين
const U = require('../lib/util');
const G = { id: 'wavelength', name: 'على نفس الموجة', min: 3 };
G.free = ['cfg', 'pick'];

// بنك الأطراف المتضادة (نص فقط): [الطرف الأيسر، الطرف الأيمن]
const BANK = [
  ['أكلة شتوية', 'أكلة صيفية'], ['مشروب ساخن', 'مشروب بارد'], ['شي رخيص', 'شي غالي'], ['شي مو مهم', 'شي مهم جداً'],
  ['مضيعة وقت', 'استثمار للوقت'], ['شي يخوّف', 'شي يريّح'], ['وظيفة سهلة', 'وظيفة صعبة'], ['شي قديم', 'شي حديث'],
  ['حيوان لطيف', 'حيوان مخيف'], ['شي ممل', 'شي ممتع'], ['شي مبالغ فيه', 'شي مقلّل من قيمته'], ['عادة سيئة', 'عادة حسنة'],
  ['هدية سيئة', 'هدية ممتازة'], ['مكان هادي', 'مكان صاخب'], ['شي نادر', 'شي شائع'], ['شخص بخيل', 'شخص كريم'],
  ['شي مقرف', 'شي لذيذ'], ['شغلة سهلة التعلّم', 'شغلة صعبة التعلّم'], ['شي ضعيف', 'شي قوي'], ['بلد صغير', 'بلد كبير'],
  ['شي بطيء', 'شي سريع'], ['شي محرج', 'شي يفتخر فيه'], ['لعبة حظ', 'لعبة مهارة'], ['شي ثقيل', 'شي خفيف'],
  ['طبع هادي', 'طبع عصبي'], ['فيلم حزين', 'فيلم مضحك'], ['شي أنيق', 'شي عادي'], ['شي مستحيل', 'شي أكيد'],
  ['شي يتعب', 'شي يريّح الجسم'], ['رياضة خطرة', 'رياضة آمنة'], ['موضة قديمة', 'موضة جديدة'], ['شي لازم تدفع عليه', 'شي لازم يكون مجاني'],
  ['شي مرّ', 'شي حلو'], ['اسم مدلّع', 'اسم رسمي'], ['شي يُستخدم كل يوم', 'شي يُستخدم مرة بالسنة'], ['مهنة محترمة', 'مهنة مو محترمة'],
  ['طعم حار', 'طعم خفيف'], ['شي ينفع للأطفال', 'شي ينفع للكبار'], ['ريحة طيبة', 'ريحة كريهة'], ['صوت مزعج', 'صوت مريح'],
  ['سفر قصير', 'سفر طويل'], ['شي يُخبّى', 'شي يُعرض'], ['ضحكة خفيفة', 'ضحكة تنزل دموع'], ['طلب بسيط', 'طلب مبالغ فيه'],
  ['شي يخلّي الواحد ينام', 'شي يصحّيه'], ['مكان يبي له لبس رسمي', 'مكان تروحه بالبيجامة'], ['شخص مشهور', 'شخص مجهول'], ['شي جديد عليك', 'شي مألوف'],
  ['تصرّف ذكي', 'تصرّف غبي'], ['مغامرة', 'روتين'], ['قطة', 'كلب'], ['أكلة خفيفة', 'أكلة دسمة'],
  ['شي مرتّب', 'شي فوضى'], ['شي تتشارك فيه', 'شي ما تعيره أحد'], ['أمر يُسكت عنه', 'أمر يُقال بصوت عالي'], ['عمل فردي', 'عمل جماعي'],
  ['شي فوق التوقع', 'شي تحت التوقع'], ['جو بارد', 'جو حار'], ['بيت صغير', 'قصر'], ['معلومة تافهة', 'معلومة مهمة'],
  ['مقلب مقبول', 'مقلب مزعج'], ['شي يدوم لحظات', 'شي يدوم للأبد'], ['عيب صغير', 'عيب كبير'], ['صديق عادي', 'صديق عمر'],
  ['شي تعمله وحدك', 'شي تعمله مع ناس'], ['سيارة اقتصادية', 'سيارة فخمة'], ['شي يُنسى بسرعة', 'شي ما ينسى'], ['كلام جدّي', 'كلام مزح'],
  ['فاكهة حامضة', 'فاكهة سكّرية'], ['شي ينفع بالصباح', 'شي ينفع بالليل'], ['عمل تطوعي', 'عمل مدفوع'], ['خبر سيئ', 'خبر سار'],
  ['وجبة فطور', 'وجبة عشاء'], ['درس صعب', 'درس سهل'], ['تجربة تخوّف', 'تجربة تحمّس'], ['زحمة', 'هدوء'],
].map((p, i) => ({ id: 'wv:' + i, l: p[0], r: p[1] }));

G.BANK_SIZE = BANK.length;

G.init = (room) => ({
  type: 'wavelength', stamp: 0, phase: 'setup', turn: 0, rot: [0, 0],
  cfg: { target: 10 },
  scores: U.teamEnts(room), card: null, team: 0, hinter: null, pos: 50, goal: 50, guess: null, res: null, winner: null, clue: '',
});
G.locked = () => false;

const members = (room, t) => U.online(room).filter((p) => p.team === t).map((p) => p.id);

function prepare(room, g) {
  const t = [members(room, 0), members(room, 1)];
  if (!t[0].length || !t[1].length) {
    room.alert = { section: null, msg: 'وزّع اللاعبين على الفريقين (كل فريق لاعب واحد على الأقل، والأفضل ٢ أو أكثر ليحرّك أحد المؤشر)' };
    return false;
  }
  const card = U.draw(room, 'wavelength', BANK, { label: 'على نفس الموجة' });
  if (!card) return false;
  g.team = g.turn % 2;
  const list = t[g.team];
  g.hinter = list[g.rot[g.team] % list.length];
  g.card = card; g.pos = 50; g.goal = 8 + Math.floor(Math.random() * 85); // 8..92
  g.guess = null; g.res = null; g.clue = ''; g.phase = 'clue'; g.stamp++;
  return true;
}
function score(d) { return d <= 4 ? 4 : d <= 9 ? 3 : d <= 14 ? 2 : 0; }

G.act = (room, c, m) => {
  const g = room.game;
  const host = c.role === 'host';
  const me = c.role === 'player' ? room.players.get(c.pid) : null;
  // ---- أوامر اللاعبين ----
  if (me) {
    if ((g.phase === 'clue' || g.phase === 'guess') && me.id === g.hinter && m.a === 'clue') { g.clue = String(m.text || '').trim().slice(0, 60); return; }
    if (g.phase === 'clue' && me.team === g.team && me.id !== g.hinter) {
      if (m.a === 'setpos') { g.pos = Math.max(0, Math.min(100, Math.round(+m.p) || 0)); return; }
      if (m.a === 'move') { const d = Math.max(-20, Math.min(20, Math.round(+m.d) || 0)); g.pos = Math.max(0, Math.min(100, g.pos + d)); return; }
      if (m.a === 'lock') { g.phase = 'guess'; g.stamp++; return; }
    }
    if (g.phase === 'guess' && me.team != null && me.team !== g.team && (m.side === 'L' || m.side === 'R') && m.a === 'guess') { g.guess = m.side; return; }
    return;
  }
  if (!host) return;
  switch (m.a) {
    case 'cfg': if (m.target) g.cfg.target = Math.max(3, Math.min(50, +m.target)); return;
    case 'start': if (g.phase === 'setup') { U.syncTeamNames(room, g); prepare(room, g); } return;
    case 'pick': { const p = room.players.get(m.pid); if (g.phase === 'clue' && p && p.team === g.team) g.hinter = p.id; return; }
    case 'clue': if (g.phase === 'clue' || g.phase === 'guess') g.clue = String(m.text || '').trim().slice(0, 60); return;
    case 'setpos': if (g.phase === 'clue') g.pos = Math.max(0, Math.min(100, Math.round(+m.p) || 0)); return;
    case 'move': if (g.phase === 'clue') g.pos = Math.max(0, Math.min(100, g.pos + Math.max(-20, Math.min(20, Math.round(+m.d) || 0)))); return;
    case 'lock': if (g.phase === 'clue') { g.phase = 'guess'; g.stamp++; } return;
    case 'unlock': if (g.phase === 'guess') { g.phase = 'clue'; g.guess = null; g.stamp++; } return;
    case 'guess': if (g.phase === 'guess' && (m.side === 'L' || m.side === 'R')) g.guess = m.side; return;
    case 'reveal': {
      if (g.phase !== 'guess') return;
      const d = Math.abs(g.pos - g.goal);
      const pts = score(d);
      const side = d === 0 ? null : g.goal > g.pos ? 'R' : 'L';
      const bonus = side && g.guess === side ? 1 : 0;
      if (pts) U.addPts(g, 't' + g.team, pts);
      if (bonus) U.addPts(g, 't' + (1 - g.team), 1);
      g.res = { pts, bonus, side, d };
      g.phase = 'reveal'; g.stamp++;
      return;
    }
    case 'next': {
      if (g.phase !== 'reveal') return;
      const a = g.scores[0].pts, b = g.scores[1].pts, T = g.cfg.target;
      if ((a >= T || b >= T) && a !== b) { g.winner = a > b ? 0 : 1; g.phase = 'over'; g.stamp++; return; }
      g.rot[g.team]++; g.turn++;
      prepare(room, g);
      return;
    }
    case 'again': // لعبة جديدة بنفس الفرق
      g.scores.forEach((s) => { s.pts = 0; });
      g.turn = 0; g.rot = [0, 0]; g.winner = null; g.phase = 'setup'; g.stamp++; return;
    case 'toSetup': g.phase = 'setup'; g.stamp++; return;
  }
};

G.view = (room, c) => {
  const g = room.game;
  const host = c.role === 'host';
  const v = { phase: g.phase, cfg: g.cfg, turn: g.turn, team: g.team, teamName: room.teams[g.team].name, pos: g.pos, clue: g.clue, guess: g.guess, winner: g.winner, res: g.res };
  v.hinterId = g.hinter; v.hinter = g.hinter ? U.pname(room, g.hinter) : null;
  v.pts = [g.scores[0].pts, g.scores[1].pts]; v.teams = [room.teams[0].name, room.teams[1].name];
  if (g.card && g.phase !== 'setup') v.ends = [g.card.l, g.card.r];
  const isHinter = c.role === 'player' && c.pid === g.hinter;
  // الموقع المخفي: للمرشد والهوست أثناء الجولة، وللجميع عند الكشف فقط. لا يُرسل للشاشة أو غيرهم قبل الكشف
  if (g.phase === 'reveal' || g.phase === 'over' || ((host || isHinter) && (g.phase === 'clue' || g.phase === 'guess'))) v.goal = g.goal;
  if (c.role === 'player') {
    const me = room.players.get(c.pid);
    v.myTeam = me ? me.team : null;
    v.canMove = g.phase === 'clue' && !!me && me.team === g.team && !isHinter;
    v.isHinter = isHinter;
    v.canGuess = g.phase === 'guess' && !!me && me.team != null && me.team !== g.team;
  }
  if (host && g.phase === 'clue') v.candidates = U.online(room).filter((p) => p.team === g.team).map((p) => ({ id: p.id, name: p.name }));
  if (host && g.phase === 'setup') v.left = U.remaining(room, 'wavelength', BANK);
  return v;
};

module.exports = G;
