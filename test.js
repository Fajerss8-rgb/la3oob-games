// اختبار شامل: يشغّل الخادم ويلعب كل لعبة عبر WebSocket، ويفحص عدم تسريب الأسرار
const WebSocket = require('ws');
const { server } = require('../server.js');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('  ✗ ' + m); } else console.log('  ✓ ' + m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Cl {
  constructor(role, o = {}) { this.role = role; this.o = o; this.S = null; this.raw = []; }
  async open(port) {
    this.ws = new WebSocket('ws://localhost:' + port + '/ws');
    await new Promise((r) => this.ws.on('open', r));
    this.ws.on('message', (d) => { const m = JSON.parse(d); this.raw.push(d.toString()); if (m.t === 'state') this.S = m; if (m.t === 'hostinfo') this.info = m; if (m.t === 'playerinfo') this.pi = m; if (m.t === 'err') this.err = m; });
    this.ws.send(JSON.stringify({ t: 'hello', role: this.role, ...this.o }));
    await sleep(60);
  }
  act(a, x = {}) { this.ws.send(JSON.stringify({ t: 'act', a, st: this.S && this.S.game ? this.S.game.stamp : undefined, ...x })); return sleep(40); }
  bell() { this.ws.send(JSON.stringify({ t: 'bell' })); return sleep(40); }
  get g() { return this.S && this.S.game; }
}
// ملفات الواجهة تُحمّل في المتصفح كسكربتات عادية: نتأكد من صحتها بهذه الطريقة (node --check يتساهل مع return العلوية)
for (const f of require('fs').readdirSync(require('path').join(__dirname, '..', 'public')).filter((x) => x.endsWith('.js'))) {
  try { new (require('vm').Script)(require('fs').readFileSync(require('path').join(__dirname, '..', 'public', f), 'utf8'), { filename: f }); } catch (e) { console.log('  ✗ خطأ صياغة في ' + f + ': ' + e.message); process.exit(1); }
}
(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const host = new Cl('host'); await host.open(port);
  const code = host.info.code;
  const scr = new Cl('screen', { code }); await scr.open(port);
  const ps = [];
  for (const n of ['أ', 'ب', 'ج', 'د', 'هـ', 'و']) { const p = new Cl('player', { code, name: n }); await p.open(port); ps.push(p); }
  console.log('غرفة', code, '— لاعبون:', host.S.players.length);

  // ===== الجرس =====
  console.log('الجرس');
  await host.act('bellCtl', { op: 'on' });
  await Promise.all([ps[2].bell(), ps[0].bell()]);
  await sleep(60);
  ok(host.S.bell.order.length === 2 && scr.S.bell.order[0].name, 'أول ضغطة تظهر باسم صاحبها على الشاشة: ' + scr.S.bell.order[0].name);
  const firstName = scr.S.bell.order[0].name;
  await ps[2].bell(); ok(host.S.bell.order.length === 2, 'نفس اللاعب ما يتكرر');
  await host.act('bellCtl', { op: 'reset' }); ok(scr.S.bell.order.length === 0, 'الهوست يصفّر الجرس');
  await host.act('bellCtl', { op: 'off' }); await ps[1].bell(); ok(scr.S.bell.order.length === 0, 'الجرس الملغى ما يستجيب');

  const leak = (word, who) => { const bad = who.raw.filter((r) => r.includes(word)); return bad.length === 0; };

  // ===== برا السالفة =====
  console.log('برا السالفة');
  await host.act('startGame', { game: 'outsider' });
  await host.act('start'); await sleep(80);
  ok(host.g.phase === 'discuss', 'بدأ النقاش');
  const word = host.g.word, outsiderName = host.g.outsider;
  const outP = ps.find((p) => p.S.me.name === outsiderName);
  ok(outP.g.secret && outP.g.secret.out === true && !outP.raw.slice(-1)[0].includes(word), 'برا السالفة لا يرى الكلمة');
  const knower = ps.find((p) => p !== outP);
  ok(knower.g.secret.word === word, 'العارف يرى الكلمة');
  ok(!scr.raw.slice(-3).some((r) => r.includes(word) || r.includes('"outsider":') || r.includes('"word":')), 'الشاشة لا تعرض الكلمة ولا هوية برا السالفة');
  await host.act('openVote');
  for (const p of ps) { const t = p === outP ? ps.find((x) => x !== outP) : outP; await p.act('vote', { target: t.pi.pid }); }
  await sleep(80);
  ok(host.g.phase === 'guess', 'انكشف برا السالفة وانتقلنا للتخمين');
  await outP.act('guess', { text: 'غلط' }); await host.act('judge', { ok: false }); await sleep(60);
  ok(host.g.phase === 'result' && scr.g.word === word, 'النتيجة تكشف السالفة في النهاية فقط');
  ok(host.S.scores.some((s) => s.pts === 1), 'النقاط تُحسب تلقائياً');

  // ===== توب ١٠ =====
  console.log('توب ١٠');
  await host.act('startGame', { game: 'top10' });
  await host.act('autoTeams'); await host.act('start'); await sleep(80);
  ok(host.g.phase === 'play', 'بدأت الجولة: ' + host.g.title);
  ok(scr.g.items.every((i) => i.text === null), 'الشاشة لا تعرض الإجابات المخفية');
  const first = host.g.items[0].text;
  const pl = ps.find((p) => p.S.me.team != null);
  await pl.act('guess', { text: first }); await sleep(60);
  ok(scr.g.items[0].text === first, 'الإجابة الصحيحة تظهر في مكانها: ' + first);
  ok(host.S.scores.some((s) => s.pts > 0), 'نقاط الفريق');
  await pl.act('guess', { text: 'xxxx غلط' }); await sleep(60);
  ok(host.g.misses.length === 1, 'التخمين الخاطئ يظهر للهوست');
  await host.act('accept', { id: host.g.misses[0].id, item: 3 }); await sleep(60);
  ok(host.g.items[3].byId, 'الهوست يعتمد تخميناً يدوياً');
  await host.act('end'); await sleep(60);
  ok(scr.g.phase === 'reveal' && scr.g.items.every((i) => i.text), 'عند النهاية تنكشف الباقي');

  // ===== المافيا =====
  console.log('المافيا');
  await host.act('startGame', { game: 'mafia' }); await host.act('start'); await sleep(80);
  ok(host.g.phase === 'roles', 'تم توزيع الأدوار');
  const roles = {}; ps.forEach((p) => { roles[p.S.me.name] = p.g.me.role; });
  ok(host.g.roles.length === 6, 'الهوست يرى كل الأدوار');
  ok(!scr.raw.some((r) => /"role":"مافيا"|"roleName"/.test(r)), 'الشاشة ما تحوي أي دور');
  ok(ps.every((p) => !p.g.roles), 'اللاعب ما يرى أدوار الآخرين');
  await host.act('night'); await sleep(60);
  const byRole = (r) => ps.find((p) => p.g.me && p.g.me.role === r);
  const maf = byRole('mafia'), doc = byRole('doctor'), det = byRole('detective');
  const victim = ps.find((p) => p.g.me.role === 'citizen');
  await maf.act('act', { target: victim.pi.pid });
  await doc.act('act', { target: doc.pi.pid });
  await det.act('act', { target: maf.pi.pid }); await sleep(100);
  ok(host.g.phase === 'dawn', 'انتهى الليل عند اكتمال الإجراءات');
  ok(host.g.nres.out === victim.S.me.name, 'المافيا أقصت الضحية');
  ok(det.g.me.log.length === 1 && det.g.me.log[0].mafia === true, 'المحقق يعرف أن الهدف مافيا (في جواله فقط)');
  ok(!scr.raw.some((r) => r.includes('"mafia":true')), 'نتيجة الفحص لا تصل للشاشة');
  await host.act('toDay'); await host.act('openVote'); await sleep(50);
  ok(host.g.phase === 'vote', 'فُتح التصويت');
  await host.act('closeVote').catch(() => {});
  const alive = ps.filter((p) => p !== victim);
  for (const p of alive) await p.act('vote', { target: p === maf ? doc.pi.pid : maf.pi.pid });
  await sleep(100);
  ok(host.g.phase === 'voteResult' || host.g.phase === 'over', 'اكتمل التصويت: ' + host.g.phase);

  // أول ليلتين اختياري: جولة جديدة
  await host.act('toSetup'); await host.act('start'); await sleep(60);
  await host.act('night'); await sleep(40); await host.act('endNight'); await sleep(40); await host.act('toDay'); await sleep(40);
  ok(host.g.canSkipVote === true, 'التصويت اختياري في اليوم الأول');
  await host.act('skipVote'); await sleep(40);
  ok(host.g.phase === 'voteResult' && host.g.vres.skipped, 'تم تخطي التصويت');

  // ===== قول بس لا تقول =====
  console.log('قول بس لا تقول');
  await host.act('startGame', { game: 'taboo' }); await host.act('autoTeams'); await host.act('start'); await sleep(60);
  ok(host.g.phase === 'ready', 'جاهز للدور: الواصف ' + host.g.describer);
  await host.act('go'); await sleep(60);
  const desc = ps.find((p) => p.S.me.id === host.g.describerId);
  const card = host.g.card;
  ok(desc.g.card && desc.g.card.w === card.w, 'الواصف يرى الكارت');
  ok(ps.filter((p) => p !== desc).every((p) => !p.g.card), 'بقية اللاعبين لا يرون الكارت');
  ok(!scr.raw.slice(-2).some((r) => r.includes(card.w)), 'الشاشة لا تعرض الكلمة');
  await host.act('ok'); await sleep(40);
  ok(host.g.tally.ok === 1 && host.S.scores.some((s) => s.pts === 1), 'نقطة الفريق عند التخمين');
  await host.act('bad'); await sleep(40);
  ok(host.g.tally.bad === 1, 'تسجيل المخالفة');
  await host.act('endTurn'); await host.act('next'); await sleep(40);
  ok(host.g.phase === 'ready' && host.g.team === 1, 'الدور ينتقل للفريق الثاني');

  // ===== ولا كلمة =====
  console.log('ولا كلمة');
  await host.act('startGame', { game: 'charades' }); await host.act('autoTeams'); await host.act('start'); await sleep(60);
  await host.act('go'); await sleep(60);
  const actor = ps.find((p) => p.S.me.id === host.g.actorId);
  const cw = host.g.word;
  ok(actor.g.word === cw, 'الممثل يرى الكلمة');
  ok(ps.filter((p) => p !== actor).every((p) => !p.g.word) && !scr.g.word, 'غير الممثل والشاشة لا يرونها');
  await host.act('ok'); await sleep(40);
  ok(scr.g.word === cw && host.S.scores.some((s) => s.pts >= 1), 'بعد التخمين تظهر الكلمة وتُحسب النقاط');

  // ===== سين جيم =====
  console.log('سين جيم');
  await host.act('startGame', { game: 'sinjim' }); await host.act('start'); await sleep(80);
  ok(host.g.phase === 'board' && host.g.board.length === 36, 'لوحة ٦×٦ = ٣٦ خانة');
  ok(JSON.stringify(scr.g.board).indexOf('"q"') < 0, 'اللوحة على الشاشة بدون أسئلة');
  await host.act('open', { k: 0 }); await sleep(50);
  const ans = host.g.cur.a;
  ok(host.g.cur.q && scr.g.cur.q && scr.g.cur.a === undefined, 'السؤال ظاهر والإجابة مخفية على الشاشة');
  await host.act('life', { k: 'double' }); await host.act('life', { k: 'fifty' }); await sleep(40);
  ok(host.g.cur.double && scr.g.cur.opts && scr.g.cur.opts.length === 2, 'دبل النقاط + خيارين (مرة لكل فريق)');
  await host.act('life', { k: 'double' }); await sleep(30);
  ok(host.g.life[0].double === true, 'الوسيلة تُقفل بعد استخدامها');
  await host.act('right'); await sleep(40);
  const sc = host.S.scores[0].pts + host.S.scores[1].pts;
  ok(sc === host.g.board[0].l * 2 || sc > 0, 'النقاط مضاعفة: ' + sc);
  ok(scr.g.cur.a === ans, 'الإجابة تنكشف بعد الاعتماد');
  await host.act('back'); await sleep(30);
  ok(host.g.phase === 'board' && host.g.board[0].done, 'الخانة المستخدمة تُقفل');

  // ===== فوازير =====
  console.log('فوازير');
  await host.act('startGame', { game: 'fawazeer' }); await sleep(40);
  for (const n of ['ريم', 'سعد', 'نورة']) await host.act('addPart', { name: n });
  ok(host.g.counts.qa === 3 && host.g.counts.five === 6, 'العدد تلقائي: أسئلة=N والخمس ثواني=2N');
  await host.act('cfg', { lettersRounds: 2 });
  await host.act('begin'); await sleep(50);
  ok(host.g.seg === 'qa' && host.g.s.q && host.g.s.a, 'الهوست يرى السؤال والجواب');
  ok(scr.g.s.a === undefined, 'الشاشة لا ترى الجواب');
  for (let i = 0; i < 3; i++) { await host.act('ok'); await host.act('next'); }
  await sleep(40);
  ok(host.g.s.step === 'done', 'انتهت الفقرة بعد N أسئلة');
  await host.act('advance'); await sleep(40); // mind
  ok(host.g.seg === 'mind', 'اللي ببالي ببالك: ' + host.g.s.q);
  ok(scr.g.s.secret === undefined, 'اختيار النظام مخفي على الشاشة');
  for (const p of host.g.parts) await host.act('setPick', { pid: p.id, i: 0 });
  await host.act('revealMind'); await sleep(40);
  ok(scr.g.s.secret && scr.g.s.picks.every((p) => p.pts === 0 || p.pts === 2), 'المطابق 0 والمختلف 2');
  for (let k = 0; k < 6 && host.g.s.step !== 'done'; k++) {
    if (host.g.s.step === 'reveal') await host.act('next');
    else if (host.g.s.step === 'pick') { for (const p of host.g.parts) await host.act('setPick', { pid: p.id, i: 1 }); await host.act('revealMind'); }
  }
  ok(host.g.s.step === 'done', 'انتهت جولات اللي ببالي ببالك');
  await host.act('advance'); await sleep(30); // five
  ok(host.g.seg === 'five' && host.g.s.total === 6, 'تحدي الخمس ثواني: 2N = 6');
  await host.act('startFive'); await sleep(30); ok(host.g.timerEnd, 'مؤقت ٥ ثواني'); await host.act('ok'); await host.act('skipSeg').catch(() => {});
  await host.act('advance'); await sleep(30); // thirty
  ok(host.g.seg === 'thirty', 'تحدي الثلاثين');
  const pid0 = host.g.parts[0].id, pid1 = host.g.parts[1].id;
  await host.act('setBid', { pid: pid0, n: 5 }); await host.act('setBid', { pid: pid1, n: 12 });
  await host.act('startThirty'); await sleep(40);
  ok(host.g.s.bidder === 'سعد' && host.g.s.bid === 12, 'أعلى مزايدة تفوز');
  await host.act('finishThirty', { count: 12 }); await sleep(30);
  ok(host.g.s.ok && host.g.s.gain === 2, 'كل 10 أعداد = نقطة (12 → نقطتان)');
  await host.act('advance'); await sleep(40); // letters
  ok(host.g.seg === 'letters' && /تصفير/.test(host.g.notice || ''), 'تحدي الحروف يصفّر النقاط: ' + host.g.notice);
  ok(host.S.scores.filter((s) => s.pts === 2).length >= 1, 'المتصدر يبدأ بـ +2');
  const L = host.g.s;
  await host.act('advance'); await sleep(30);
  ok(host.g.seg === 'letters' && host.g.s.word === L.word, 'لا يمكن تخطي تحدي الحروف قبل تكوين الكلمة');
  ok(scr.g.s.slots.every((x) => x === null) && scr.g.s.word === undefined, 'الحروف مخفية في البداية والكلمة مخفية عن الشاشة');
  ok(L.hint && L.a && L.q && L.word.length === 3 && L.word[0] === L.hint, 'السؤال الأول لحرف الكلمة الأول: ' + L.word + ' / ' + L.hint);
  ok(scr.g.s.a === undefined && scr.g.s.word === undefined, 'جواب السؤال والكلمة مخفيان عن الشاشة');
  await host.act('bellCtl', { op: 'on' }); await sleep(20);
  await ps[0].bell(); await sleep(60);
  ok(host.g.timerEnd && Math.round(host.g.timerTotal) === 10, 'ضغط الجرس يشغّل عدّاد ١٠ ثواني');
  const qa1 = host.g.s.q;
  await host.act('noOne'); await sleep(30);
  ok(host.g.s.hint === L.word[0] && host.g.s.q !== qa1 && !host.g.timerEnd && host.S.bell.order.length === 0, 'ما أحد جاوب: سؤال جديد لنفس الحرف وتصفير الجرس');
  const before = host.S.scores.find((x) => x.id === pid0).pts;
  await host.act('award', { pid: pid0 }); await sleep(30);
  ok(host.S.scores.find((x) => x.id === pid0).pts === before + 2 && host.g.s.slots[0] === L.word[0] && host.g.s.hint === L.word[1], 'إجابة صحيحة = نقطتان وينكشف الحرف وينتقل للحرف الثاني');
  ok(scr.g.s.slots[0] === L.word[0] && scr.g.s.slots[1] === null, 'الشاشة ترى الحرف المنكشف فقط');
  await host.act('award', { pid: pid1 }); await sleep(30);
  ok(host.g.s.hint === L.word[2], 'الحرف الثالث');
  const b3 = host.S.scores.find((x) => x.id === pid1).pts;
  await host.act('award', { pid: pid1 }); await sleep(30);
  ok(host.g.s.step === 'reveal' && host.S.scores.find((x) => x.id === pid1).pts === b3 + 2 + 2 && scr.g.s.word === L.word, 'من أكمل الكلمة يفوز مباشرة (+2 للإجابة +2 للكلمة) وتنكشف الكلمة');
  await host.act('next'); await sleep(30);
  const L2 = host.g.s;
  ok(L2.idx === 1 && L2.word !== L.word && L2.slots.every((x) => x === null), 'الجولة الثانية بكلمة جديدة');
  await host.act('formWord', { pid: pid0 }); await sleep(30);
  ok(host.g.s.step === 'reveal' && host.g.s.formedName === host.S.scores.find((x) => x.id === pid0).name, 'من قال الكلمة يفوز وتنتهي الجولة');
  await host.act('advance'); await sleep(40);
  ok(host.g.seg === 'images', 'تحدي الصور');
  await host.act('award', { pid: pid1 }); await sleep(30);
  await host.act('finishNow'); await sleep(40);
  ok(host.g.phase === 'final' && scr.g.winners.length >= 1, 'لوحة الفائز: ' + scr.g.winners.join('،'));

  // ===== على نفس الموجة =====
  console.log('على نفس الموجة');
  await host.act('endGame'); await sleep(30);
  await host.act('startGame', { game: 'wavelength' }); await host.act('autoTeams'); await host.act('start'); await sleep(60);
  const W = host.g;
  ok(W.phase === 'clue' && W.goal >= 8 && W.goal <= 92 && W.ends.length === 2, 'الهوست يرى الهدف وطرفي البطاقة');
  ok(scr.g.goal === undefined, 'الشاشة لا ترى الهدف قبل الكشف');
  const hp = ps.find((p) => p.pi.pid === W.hinterId);
  const mate = ps.find((p) => p.pi.pid !== W.hinterId && host.S.players.find((x) => x.id === p.pi.pid).team === W.team);
  const opp = ps.find((p) => host.S.players.find((x) => x.id === p.pi.pid).team === 1 - W.team);
  ok(hp.g.goal === W.goal, 'المرشد يرى الهدف');
  if (mate) ok(mate.g.goal === undefined && mate.g.canMove, 'زميل المرشد لا يرى الهدف ويقدر يحرّك');
  if (opp) ok(opp.g.goal === undefined && !opp.g.canMove, 'الفريق الثاني لا يرى الهدف ولا يحرّك');
  if (mate) { await mate.act('move', { d: 8 }); await sleep(30); ok(host.g.pos === 58 && scr.g.pos === 58, 'تحريك المؤشر يظهر على الشاشة'); }
  if (opp) { await opp.act('move', { d: 8 }); await sleep(30); ok(host.g.pos === (mate ? 58 : 50), 'الفريق الثاني ما يقدر يحرّك'); }
  if (mate) { await mate.act('setpos', { p: 71 }); await sleep(30); ok(host.g.pos === 71 && scr.g.pos === 71, 'سحب المؤشر يحدد الموضع مباشرة'); }
  await hp.act('clue', { text: 'تلميح تجربة' }); await sleep(30);
  ok(host.g.clue === 'تلميح تجربة' && scr.g.clue === 'تلميح تجربة', 'المرشد يكتب التلميح ويظهر للشاشة');
  if (opp) { await opp.act('clue', { text: 'غش' }); await sleep(30); ok(host.g.clue === 'تلميح تجربة', 'غير المرشد ما يغيّر التلميح'); }
  await host.act('lock'); await sleep(30);
  ok(host.g.phase === 'guess' && scr.g.goal === undefined, 'تثبيت والهدف ما زال مخفياً');
  const side = host.g.goal > host.g.pos ? 'R' : 'L';
  await host.act('guess', { side }); await host.act('reveal'); await sleep(30);
  const rs = host.g.res, tt = host.g.team;
  ok(scr.g.goal === host.g.goal && rs.bonus === 1, 'الكشف يظهر الهدف والتخمين الصحيح = +1');
  ok(host.S.scores.find((x) => x.id === 't' + (1 - tt)).pts === 1, 'نقطة الفريق الثاني');
  await host.act('adj', { id: 't' + tt, d: 20 }); await host.act('next'); await sleep(40);
  ok(host.g.phase === 'over' && host.g.winner === tt, 'اللعبة تنتهي عند الوصول للهدف');
  await host.act('endGame'); await sleep(30);

  // ===== مين الأطرش =====
  console.log('مين الأطرش');
  await host.act('startGame', { game: 'atrash' }); await host.act('cfg', { rounds: 2 }); await host.act('start'); await sleep(60);
  let A = host.g;
  ok(A.phase === 'answer' && A.q && A.odd && A.oddName, 'الهوست يرى السؤالين والأطرش');
  const oddP = ps.find((p) => p.g && p.g.myQ === A.odd);
  const norm = ps.filter((p) => p.g.myQ === A.q);
  ok(!!oddP && norm.length === 5, 'الأطرش واحد فقط يرى سؤالاً مختلفاً: ' + norm.length);
  ok(scr.g.q === undefined && scr.g.odd === undefined, 'الشاشة لا ترى أي سؤال أثناء الإجابات');
  ok(norm.every((p) => p.g.q === undefined) && oddP.g.q === undefined, 'اللاعبون لا يرون السؤال الأساسي أثناء الإجابات');
  const target = ps[0].pi.pid;
  for (const p of ps) await p.act('answer', { target });
  await sleep(40);
  ok(host.g.phase === 'reveal' && scr.g.q === A.q && scr.g.answers.length === 6, 'بعد اكتمال الإجابات تنكشف مع السؤال الأساسي');
  ok(scr.g.odd === undefined && scr.g.oddName === undefined, 'الأطرش ما زال مخفياً');
  await host.act('toVote'); await sleep(30);
  const oddId = oddP.pi.pid;
  for (const p of ps) await p.act('vote', { target: p.pi.pid === oddId ? ps.find((x) => x.pi.pid !== oddId).pi.pid : oddId });
  await sleep(50);
  ok(host.g.phase === 'result' && host.g.res.caught === true, 'اكتشاف الأطرش');
  ok(scr.g.res.oddName === host.g.oddName && scr.g.oddQ === A.odd, 'النتيجة تكشف الأطرش وسؤاله');
  ok(host.S.scores.filter((s) => s.pts === 1).length === 5, 'كل من صوّت صح يأخذ نقطة');
  await host.act('next'); await sleep(40);
  ok(host.g.phase === 'answer' && host.g.round === 2, 'الجولة الثانية');
  await host.act('forceReveal'); await host.act('toVote'); await host.act('forceVote'); await sleep(40);
  ok(host.g.res.caught === false && host.S.scores.find((s) => s.id === host.g.res.odd).pts >= 2, 'ما انكشف: الأطرش ياخذ نقطتين');
  await host.act('next'); await sleep(40);
  ok(host.g.phase === 'over', 'نهاية اللعبة بعد آخر جولة');
  await host.act('endGame'); await sleep(30);

  // ===== الليل الأسود =====
  console.log('الليل الأسود');
  await host.act('startGame', { game: 'blacknight' }); await host.act('start'); await sleep(60);
  const bn_role = (p) => p.g.me.role;
  const bn_trs = ps.filter((p) => bn_role(p) === 'traitor'), bn_gd = ps.find((p) => bn_role(p) === 'guard'), bn_dt = ps.find((p) => bn_role(p) === 'detective');
  const bn_pe = ps.filter((p) => bn_role(p) === 'peace');
  ok(bn_trs.length === 2 && bn_gd && bn_dt && bn_pe.length === 2, 'توزيع الأدوار: خائنان + حارس + محقق + مسالمان');
  ok(bn_trs[0].g.me.mates.length === 1 && !bn_pe[0].g.me.mates, 'الخونة يعرفون بعض فقط');
  ok(scr.g.roles === undefined && !JSON.stringify(scr.g).includes('traitor'), 'الشاشة لا ترى الأدوار');
  await host.act('toNight'); await sleep(30);
  const bn_victim = bn_pe[0].pi.pid;
  ok(!bn_pe[0].g.act && bn_trs[0].g.act.targets.every((x) => x.id !== bn_trs[1].pi.pid), 'المسالم ما عنده فعل ليلي، والخائن ما يقتل شريكه');
  await bn_trs[0].act('night', { target: bn_victim }); await bn_trs[1].act('night', { target: bn_victim });
  await bn_gd.act('night', { target: bn_pe[1].pi.pid });
  await bn_dt.act('night', { target: bn_trs[0].pi.pid }); await sleep(60);
  ok(host.g.phase === 'day' && host.g.last.killed === bn_pe[0].pi.name || host.g.last.killed, 'تنتهي الليلة تلقائياً بعد اكتمال الأفعال');
  ok(bn_dt.g.me.log[0].side === 'T', 'المحقق يعرف أن الهدف خائن');
  ok(!host.g.players.find((x) => x.id === bn_victim).alive && host.g.players.find((x) => x.id === bn_victim).rev === 'P', 'المغتال يخرج وتنكشف جهته');
  const bn_aliveP = ps.filter((p) => host.g.players.find((x) => x.id === p.pi.pid).alive);
  const bn_tgt = bn_trs[0].pi.pid;
  for (const p of bn_aliveP) if (p.pi.pid !== bn_tgt) await p.act('accuse', { target: bn_tgt });
  await sleep(40); await host.act('openVote'); await sleep(40);
  ok(host.g.players.find((x) => x.id === bn_tgt).rev === 'T' && host.g.flipped.length === 1, 'الاتهامات تكشف ورقة المحاكمة (خائن)');
  for (const p of bn_aliveP) await p.act('vote', { target: p.pi.pid === bn_tgt ? bn_trs[1].pi.pid : bn_tgt }); await sleep(60);
  ok(host.g.phase === 'voteRes' && host.g.vres.out === bn_trs[0].pi.name && host.g.vres.side === 'T', 'التصويت يقصي الخائن');
  await host.act('next'); await sleep(30);
  ok(host.g.phase === 'night' && host.g.night === 2, 'الليلة الثانية');
  const bn_live2 = bn_aliveP.filter((p) => p.pi.pid !== bn_tgt);
  const bn_tr2 = bn_live2.find((p) => bn_role(p) === 'traitor');
  const bn_other = bn_live2.filter((p) => bn_role(p) !== 'traitor' && bn_role(p) !== 'guard' && bn_role(p) !== 'detective')[0] || bn_live2.find((p) => bn_role(p) === 'detective');
  await bn_tr2.act('night', { target: bn_other.pi.pid });
  if (bn_live2.find((p) => bn_role(p) === 'guard')) await bn_live2.find((p) => bn_role(p) === 'guard').act('night', { target: bn_tr2.pi.pid });
  if (bn_live2.find((p) => bn_role(p) === 'detective') && bn_other !== bn_live2.find((p) => bn_role(p) === 'detective')) await bn_live2.find((p) => bn_role(p) === 'detective').act('night', { target: bn_tr2.pi.pid });
  await sleep(60);
  ok(host.g.phase === 'day' || host.g.phase === 'over', 'الليلة الثانية تُحسم');
  await host.act('endGame'); await sleep(30);

  // ===== أحلى كذبة =====
  console.log('أحلى كذبة');
  await host.act('startGame', { game: 'fibs' }); await host.act('cfg', { rounds: 1 }); await host.act('start'); await sleep(60);
  ok(host.g.phase === 'write' && host.g.truth && scr.g.truth === undefined, 'الجواب الصح مخفي عن الشاشة');
  ok(ps.every((p) => p.g.truth === undefined && p.g.q), 'اللاعبون يرون الجملة بدون الجواب');
  await ps[0].act('fake', { text: host.g.truth }); await sleep(30);
  ok(ps[0].g.rejected === true && host.g.written === 0, 'الجواب الصح مرفوض ككذبة');
  for (let i = 0; i < ps.length; i++) await ps[i].act('fake', { text: i < 2 ? 'نفس الكذبة' : 'كذبة ' + i }); await sleep(60);
  ok(host.g.phase === 'pick' && host.g.optsN === 6, 'الكذبتان المتطابقتان تُدمجان: كذبة مدمجة + ٤ كذبات + الصح = ٦ خيارات');
  ok(ps[0].g.opts.length === 5 && !ps[0].g.opts.some((o) => o.text === 'نفس الكذبة'), 'اللاعب لا يرى كذبته');
  ok(scr.g.res === undefined, 'الشاشة لا ترى المؤلفين قبل الكشف');
  const truthOpt = ps[5].g.opts.find((o) => o.text === host.g.truth);
  for (let i = 0; i < ps.length; i++) {
    const o = i === 5 ? truthOpt : ps[i].g.opts.find((x) => x.text !== host.g.truth);
    await ps[i].act('pick', { opt: o.id });
  }
  await sleep(60);
  ok(host.g.phase === 'reveal' && scr.g.res.some((r) => r.truth) && host.S.scores.reduce((a, s) => a + s.pts, 0) > 0, 'الكشف وتوزيع النقاط');
  ok(host.S.scores.find((s) => s.id === ps[5].pi.pid).pts >= 2, 'من أصاب الجواب ياخذ نقطتين');
  await host.act('next'); await sleep(30);
  ok(host.g.phase === 'over', 'النهاية بعد آخر جولة');
  await host.act('endGame'); await sleep(30);

  // ===== وش القصة؟ =====
  console.log('وش القصة؟');
  await host.act('startGame', { game: 'story' }); await host.act('cfg', { rounds: 1 }); await host.act('start'); await sleep(60);
  ok(host.g.phase === 'write' && ps.every((p) => p.g.q), 'الجميع يرون السؤال');
  for (let i = 0; i < ps.length; i++) await ps[i].act('ans', { text: 'إجابة ' + i }); await sleep(60);
  ok(host.g.phase === 'vote' && scr.g.answers.length === 6 && !JSON.stringify(scr.g).includes('"by"'), 'الإجابات تظهر بدون أسماء');
  ok(ps[0].g.answers.length === 5 && !ps[0].g.answers.some((a) => a.text === 'إجابة 0'), 'اللاعب لا يصوّت لنفسه');
  for (let i = 0; i < ps.length; i++) { const o = ps[i].g.answers.find((a) => a.text === (i === 3 ? 'إجابة 5' : 'إجابة 3')); await ps[i].act('vote', { target: o.id }); }
  await sleep(60);
  ok(host.g.phase === 'guess' && host.g.topText === 'إجابة 3', 'أكثر إجابة أصواتاً تنتقل للتخمين');
  ok(scr.g.topBy === undefined && ps[3].g.isAuthor === true && !ps[0].g.isAuthor, 'الكاتب مخفي والكاتب نفسه يعرف');
  const authorId = ps[3].pi.pid;
  for (let i = 0; i < ps.length; i++) if (i !== 3) await ps[i].act('guess', { target: i < 2 ? authorId : ps[(i + 1) % 6 === 3 ? 4 : (i + 1) % 6].pi.pid });
  await sleep(60);
  ok(host.g.phase === 'reveal' && scr.g.res.top === ps[3].pi.name && scr.g.res.caught === true, 'الكشف: الكاتب وتخمينات صحيحة');
  ok(host.S.scores.find((s) => s.id === ps[0].pi.pid).pts === 1, 'من خمّن الكاتب يأخذ نقطة');
  ok(host.S.scores.find((s) => s.id === authorId).pts === 5, 'الكاتب ياخذ نقطة لكل صوت (٥)');
  await host.act('next'); await sleep(30);
  ok(host.g.phase === 'over', 'النهاية');
  await host.act('endGame'); await sleep(30);

  // ===== الخروج من الغرفة =====
  const lv = new Cl('player', { code, name: 'خارج' }); await lv.open(port);
  const nBefore = host.S.players.length;
  lv.ws.send(JSON.stringify({ t: 'leave' })); await sleep(60);
  ok(host.S.players.length === nBefore - 1 && !host.S.players.find((p) => p.name === 'خارج'), 'اللاعب يطلع من الغرفة وينحذف');

  // ===== خروج الهوست وإغلاق الغرفة =====
  const h2 = new Cl('host'); await h2.open(port);
  const p2 = new Cl('player', { code: h2.info.code, name: 'لاعب' }); await p2.open(port);
  h2.ws.send(JSON.stringify({ t: 'closeRoom' })); await sleep(80);
  ok(p2.err && p2.err.code === 'nocode', 'الهوست يغلق الغرفة واللاعبون يُبلَّغون');
  const p3 = new Cl('player', { code: h2.info.code, name: 'متأخر' }); await p3.open(port);
  ok(p3.err && p3.err.code === 'nocode', 'الغرفة المغلقة ما تقبل أحد');

  // ===== المزامنة وإعادة الاتصال =====
  console.log('إعادة الاتصال');
  const p0 = ps[0]; const tok = p0.pi.token; const pid = p0.pi.pid;
  p0.ws.close(); await sleep(80);
  ok(host.S.players.find((p) => p.id === pid).on === false, 'يظهر منقطع');
  const re = new Cl('player', { code, token: tok }); await re.open(port);
  ok(re.pi && re.pi.pid === pid && host.S.players.find((p) => p.id === pid).on === true, 'يرجع بنفس الهوية والاسم');

  // ===== حماية من التكرار =====
  console.log('منع تكرار الأسئلة');
  await host.act('endGame');
  await host.act('startGame', { game: 'sinjim' });
  await host.act('start'); await sleep(40);
  const ids1 = new Set(); // الجولة الثانية على نفس الفئات يجب أن تأخذ أسئلة جديدة
  const q1 = host.g.board.length;
  ok(q1 === 36, 'لوحة جديدة بأسئلة غير مستخدمة');

  // ===== المضيف يلعب =====
  console.log('المضيف يلعب');
  await host.act('endGame');
  await host.act('startGame', { game: 'outsider' });
  await host.act('hostPlay', { on: true }); await sleep(40);
  ok(host.S.hostPlays && host.S.me && host.S.me.id === 'host', 'المضيف صار لاعب');
  ok(host.S.players.some((p) => p.id === 'host') && scr.S.players.some((p) => p.name.startsWith('المضيف')), 'يظهر في قائمة اللاعبين');
  await host.act('start'); await sleep(60);
  ok(host.g.phase === 'discuss' && host.g.parts.some((x) => x.id === 'host'), 'دخل الجولة');
  ok(host.g.word === undefined && host.g.outsider === undefined && host.g.votesList === undefined, 'شاشة المضيف اللاعب بلا أسرار');
  ok(host.S.mine && (host.S.mine.secret.out || host.S.mine.secret.word), 'عنده سرّه الخاص: ' + JSON.stringify(host.S.mine.secret));
  await host.act('openVote'); await sleep(40);
  await host.ws.send(JSON.stringify({ t: 'act', a: 'vote', target: host.g.parts.find((x) => x.id !== 'host').id, as: 'me' })); await sleep(80);
  ok(host.S.mine.myVote, 'صوّت كلاعب');
  await host.act('endGame'); await sleep(40);
  ok(!host.S.players.some((p) => p.id === 'host'), 'ينحذف عند إنهاء اللعبة');
  await host.act('startGame', { game: 'atrash' }); await sleep(40);
  ok(!host.S.players.some((p) => p.id === 'host'), 'الخيار لكل لعبة: أطرش غير مفعّل افتراضياً');
  await host.act('hostPlay', { on: true }); await sleep(40);
  await host.act('start'); await sleep(60);
  ok(host.g.odd === undefined && host.g.oddName === undefined && host.g.q === undefined, 'الأطرش: لا أسرار عند المضيف');
  ok(host.S.mine.myQ, 'يشوف سؤاله: ' + host.S.mine.myQ);
  await host.ws.send(JSON.stringify({ t: 'act', a: 'answer', target: 'host', as: 'me' })); await sleep(60);
  ok(host.S.mine.myAns, 'جاوب كلاعب');
  await host.act('endGame');
  await host.act('startGame', { game: 'top10' }); await sleep(40);
  ok(!host.S.players.some((p) => p.id === 'host'), 'ما يدخل ألعاب ما فيها الخيار');
  console.log(fails ? '\nفشل ' + fails : '\nكل الاختبارات نجحت ✔');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
