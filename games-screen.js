/* شاشة البث: لا تعرض أي معلومة سرية */
const tvHead = (extra = '') => `<div class="tvhead"><div class="tvbrand"><div class="brandrow"><img class="brandimg" src="/icon.svg" alt=""><div class="logo">لعّوب</div></div><h1>${gmeta(S.gtype).name}</h1></div><div class="tvr">${extra}<span class="pill">غرفة ${S.code}</span></div></div>`;
const wait = (t) => `<div class="tvmsg"><div class="dots">…</div><h2>${t}</h2></div>`;

R.screen.outsider = (v) => {
  const ph = v.phase;
  const ps = (v.parts || []).map((p) => `<span class="pl big on">${esc(p.name)}</span>`).join('');
  let b = '';
  if (ph === 'setup') b = wait('الهوست يجهّز الجولة…');
  if (ph === 'discuss') b = `<div class="tvcat card y">${esc(v.catName)}</div>${timer(true)}<h2 class="tvbig">اسألوا بعض أسئلة غير مباشرة… وكل واحد يتخفى 🕵️</h2><div class="chips tvchips">${ps}</div>`;
  if (ph === 'vote') b = `<div class="tvcat card y">${esc(v.catName)}</div><h2 class="tvbig">صوّتوا من جوالاتكم: مين برا السالفة؟</h2><div class="tvcount">${v.voted}/${v.total}</div>`;
  if (ph === 'guess') b = `<div class="tvbig">انكشف: <b>${esc(v.votedOut)}</b></div><h2>يخمّن السالفة الحين…</h2>${v.tally ? tallyBox(v.tally) : ''}`;
  if (ph === 'result') b = `<div class="card ${v.res.winner === 'outsider' ? 'k' : 't'} tvres"><div class="lbl">السالفة كانت</div><div class="tvbig">${esc(v.word)}</div><div class="lbl">برا السالفة</div><div class="tvbig">${esc(v.outsider)}</div>
    <h2>${v.res.winner === 'outsider' ? '🕵️ فاز برا السالفة' : '🎉 فاز اللاعبون'}</h2></div>${v.tally ? tallyBox(v.tally) : ''}`;
  return tvHead(ph !== 'setup' ? chip('جولة ' + v.round) : '') + `<div class="tvbody">${b}</div>`;
};
const tallyBox = (t) => `<div class="tally">${t.map((x) => `<div><span>${esc(x.name)}</span><b>${x.n}</b></div>`).join('')}</div>`;

R.screen.top10 = (v) => {
  if (v.phase === 'setup' || !v.items) return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز القائمة…')}</div>`;
  const ents = (v.ents || []).map((e) => `<span class="pill ${tcls(e.team)}">${esc(e.name)} ${v.wrong[e.id] ? '✗'.repeat(Math.min(5, v.wrong[e.id])) : ''}</span>`).join('');
  return tvHead(v.phase === 'play' ? timer() : '') + `<div class="tvbody"><h2 class="tvtitle">${esc(v.title)}</h2>
   <div class="t10grid">${v.items.map((x) => `<div class="t10 ${x.byId ? 'got' : ''} ${x.late ? 'late' : ''}"><span class="n">${x.i + 1}</span><span class="tx">${x.text ? esc(x.text) : ''}</span><span class="pt">${x.pts}</span>${x.by ? `<small>${esc(x.by)}</small>` : ''}</div>`).join('')}</div>
   <div class="chips tvchips">${ents}</div>
   ${v.misses && v.misses.length && v.phase === 'play' ? `<div class="misses">${v.misses.slice(0, 4).map((m) => `<span>✗ ${esc(m.text)}</span>`).join('')}</div>` : ''}</div>`;
};

R.screen.mafia = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز المافيا…')}</div>`;
  const board = `<div class="chips tvchips">${v.board.map((p) => `<span class="pl big ${p.alive ? 'on' : 'dead'}">${esc(p.name)}</span>`).join('')}</div>`;
  let b = '';
  if (ph === 'roles') b = `<h2 class="tvbig">📱 شوفوا أدواركم في جوالاتكم</h2><p>لا تعرضوها لأحد!</p>${board}`;
  if (ph === 'night') b = `<div class="moon">🌙</div><h2 class="tvbig">الليل… الكل ينام</h2>${timer(true)}<p>أصحاب الأدوار ينفذون إجراءاتهم من الجوال</p>`;
  if (ph === 'dawn' || ph === 'day') b = `<div class="sun">☀️</div><h2 class="tvbig">${v.nres && v.nres.out ? 'خرج هذي الليلة: <b>' + esc(v.nres.out) + '</b>' : 'ما خرج أحد هذي الليلة'}</h2>${v.nres && v.nres.saved ? '<p>تم إنقاذ أحد اللاعبين 💉</p>' : ''}${ph === 'day' ? timer(true) + '<h3>ناقشوا… مين المافيا؟</h3>' : ''}${board}`;
  if (ph === 'vote') b = `<h2 class="tvbig">🗳 التصويت</h2><div class="tvcount">${v.voted}/${v.need}</div>${board}`;
  if (ph === 'bomb') b = `<h2 class="tvbig">💣 الانتحاري يختار من يأخذه معه…</h2>`;
  if (ph === 'voteResult') {
    const r = v.vres || {};
    b = `<h2 class="tvbig">${r.skipped ? 'تم تخطي التصويت' : r.out ? 'أُقصي: <b>' + esc(r.out) + '</b>' : 'تعادل، ما أُقصي أحد'}</h2>${r.bombed ? `<p>💣 وأخذ معه: ${esc(r.bombed)}</p>` : ''}${v.tally ? tallyBox(v.tally) : ''}${board}`;
  }
  if (ph === 'over') b = `<h2 class="tvbig">${v.result.winner === 'mafia' ? '🎩 فازت المافيا' : v.result.winner === 'joker' ? '🃏 فاز الجوكر' : '🎉 فاز المواطنون'}</h2>
    <div class="rtab tv">${v.roles.map((r) => `<div class="rrow r-${r.r}"><span>${esc(r.name)}</span><b>${r.role}</b></div>`).join('')}</div>`;
  return tvHead(chip('أحياء ' + v.aliveN)) + `<div class="tvbody ${ph === 'night' ? 'dark' : ''}">${b}</div>`;
};

R.screen.taboo = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز الفرق…')}</div>`;
  let b = `<div class="tvteam card ${tcls(v.team)}">${esc(v.teamName)}</div><div class="tvbig">الواصف: <b>${esc(v.describer || '')}</b></div>`;
  if (ph === 'ready') b += '<h2>استعدوا…</h2>';
  if (ph === 'play') b += timer(true) + `<div class="tally"><div><span>✔ صح</span><b>${v.tally.ok}</b></div><div><span>✖ مخالفة</span><b>${v.tally.bad}</b></div></div>` +
    (v.last ? `<div class="lastc ${v.last.res}">${v.last.res === 'ok' ? '✔' : v.last.res === 'bad' ? '✖' : '⏭'} ${esc(v.last.w)}</div>` : '');
  if (ph === 'turnEnd') b += `<h2>انتهى الدور</h2><div class="tally"><div><span>✔ صح</span><b>${v.tally.ok}</b></div><div><span>✖ مخالفة</span><b>${v.tally.bad}</b></div></div>${v.last ? `<div class="lastc ${v.last.res}">آخر كلمة: ${esc(v.last.w)}</div>` : ''}`;
  return tvHead(chip('الدور ' + (v.turn + 1))) + `<div class="tvbody">${b}</div>`;
};

R.screen.charades = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز اللعبة…')}</div>`;
  let b = (v.teamName ? `<div class="tvteam card ${tcls(v.team)}">${esc(v.teamName)}</div>` : '') + `<div class="tvbig">الممثل: <b>${esc(v.actor || '')}</b></div>`;
  if (ph === 'ready') b += '<h2>استعد… ولا كلمة! 🤫</h2>';
  if (ph === 'play') b += `<div class="tvcat card o">${esc(v.catName || '')}</div>` + timer(true) + '<h2>🤫 ولا كلمة… خمّنوا!</h2>';
  if (ph === 'turnEnd') b += `<div class="card ${v.res === 'ok' ? 't' : 'k'} tvres"><div class="lbl">الكلمة</div><div class="tvbig">${esc(v.word)}</div><h2>${v.res === 'ok' ? '✔ تم التخمين' + (v.guesser ? ' — ' + esc(v.guesser) : '') : v.res === 'bad' ? '✖ أُلغيت' : '⏰ انتهى الوقت'}</h2></div>`;
  return tvHead(chip('الدور ' + (v.turn + 1))) + `<div class="tvbody">${b}</div>`;
};

R.screen.sinjim = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز اللوحة…')}</div>`;
  const pts = v.pts || [0, 0];
  const teams = `<div class="sjteams">${[0, 1].map((i) => `<div class="sjteam card ${tcls(i)} ${(ph === 'board' ? v.turn : v.cur && v.cur.team) === i ? 'turn' : ''}"><div class="nm">${esc(v.teams[i])}</div><div class="pts">${pts[i]}</div>
    <div class="lifes mini">${Object.keys(LIFE_NAME).map((k) => `<span class="life ${v.life[i][k] ? 'used' : ''}">${LIFE_IC[k]}</span>`).join('')}</div></div>`).join('')}</div>`;
  let b;
  if (ph === 'board' || ph === 'over' || !v.cur) {
    b = sjBoard(v, false) + (ph === 'over' ? `<h2 class="tvbig">${v.winner ? '🏆 فاز ' + esc(v.winner) : 'تعادل'}</h2>` : `<div class="tvturn">الدور على <b>${esc(v.teams[v.turn])}</b></div>`);
  } else {
    const c = v.cur;
    b = `<div class="chips tvchips">${chip(esc(c.cat))}${chip(c.l + (c.double ? ' ×٢' : ''))}${chip('يجاوب: ' + esc(v.teams[c.team]), tcls(c.team))}${c.fifty ? chip('✂️ خيارين') : ''}${c.tries > 1 ? chip('🔁 محاولتان') : ''}</div>`;
    if (ph === 'question') b += timer();
    b += `<div class="qbox tv"><div class="qt">${esc(c.q)}</div>${c.opts ? `<div class="opts">${c.opts.map((o, i) => `<div class="opt">${'أبجد'[i]} ${esc(o)}</div>`).join('')}</div>` : ''}</div>`;
    if (c.callEnd) b += `<div class="callbox">📞 اتصال بصديق <b class="cd" data-end="${c.callEnd}">--:--</b></div>`;
    if (c.revealed) b += `<div class="card ${c.result === 'right' ? 't' : c.result === 'wrong' ? 'k' : 'y'} tvres"><div class="lbl">الإجابة</div><div class="tvbig">${esc(c.a)}${c.u ? ' ' + esc(c.u) : ''}</div>${c.result ? `<h2>${c.result === 'right' ? '✔ صح +' + c.gain : '✖ خطأ'}</h2>` : ''}</div>`;
  }
  return tvHead(chip('جولة ' + v.round)) + `<div class="tvbody sj">${teams}${b}</div>`;
};

R.screen.fawazeer = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز المشاركين…')}<div class="chips tvchips">${v.parts.map((p) => `<span class="pl big on">${esc(p.name)}</span>`).join('')}</div></div>`;
  if (ph === 'final') {
    return `<div class="tvbody winscreen"><div class="winbox tv"><div class="small">الفائز الغير متوّج</div><div class="mid">فوازير</div><div class="tiny">بو عمر</div><div class="crown">👑</div><div class="wname">${v.winners.map(esc).join(' و ')}</div></div></div>`;
  }
  const s = v.s;
  let b = '';
  if (v.notice) b += `<div class="card y tvnotice">${esc(v.notice)}</div>`;
  if (s.step === 'done') return tvHead() + `<div class="tvbody">${b}<h2 class="tvbig">انتهت فقرة ${esc(v.segName)} ✔</h2></div>`;
  if (s.step === 'empty') return tvHead() + `<div class="tvbody">${wait('انتهى مخزون هذه الفقرة')}</div>`;
  const seg = v.seg;
  if (s.who) b += `<div class="tvteam card t">${esc(s.who)}</div>`;
  if (seg === 'qa') b += `<div class="qbox tv"><div class="qt">${esc(s.q)}</div></div>` + (s.step === 'reveal' ? `<div class="card ${s.res === 'ok' ? 't' : 'k'} tvres"><div class="lbl">الإجابة</div><div class="tvbig">${esc(s.a)}</div></div>` : '');
  if (seg === 'five') b += `<div class="qbox tv"><div class="qt">${esc(s.q)}</div></div>` + (s.step === 'timer' ? timer(true) : '') + (s.step === 'timeup' ? '<h2 class="tvbig">⏰ انتهى الوقت</h2>' : '') + (s.step === 'reveal' ? `<h2 class="tvbig">${s.res === 'ok' ? '✔ نجح' : '✖ لم ينجح'}</h2>` : '');
  if (seg === 'mind') {
    b += `<div class="qbox tv"><div class="qt">${esc(s.q)}</div><div class="opts">${s.o.map((o) => `<div class="opt">${esc(o)}</div>`).join('')}</div></div>`;
    if (s.step === 'reveal') b += `<div class="card y tvres"><div class="lbl">اللي بباله</div><div class="tvbig">${esc(s.secret)}</div></div><div class="tally">${s.picks.map((p) => `<div><span>${esc(p.name)}: ${esc(p.pick)}</span><b>${p.pts}</b></div>`).join('')}</div>`;
  }
  if (seg === 'thirty') {
    b += `<div class="qbox tv"><div class="qt">${esc(s.q)}</div></div>`;
    if (s.step === 'bid') b += `<h2 class="tvbig">المزايدة 🔨</h2><div class="tally">${s.bids.map((x) => `<div><span>${esc(x.name)}</span><b>${x.n}</b></div>`).join('') || '<small>…</small>'}</div>`;
    else b += `<div class="tvbig"><b>${esc(s.bidder)}</b> زايد على <b>${s.bid}</b></div>` + (s.step === 'timer' ? timer(true) : '');
    if (s.step === 'reveal') b += `<h2 class="tvbig">${s.ok ? '✔ نجح! +' + s.gain : '✖ ما كمّل'} (${s.count})</h2>`;
  }
  if (seg === 'letters') {
    b += `<div class="letters tv slots">${s.slots.map((l, i) => `<span class="${l ? '' : 'q'} ${s.step === 'play' && i === s.ptr ? 'cur' : ''}">${l ? esc(l) : '؟'}</span>`).join('')}</div>`;
    if (s.step === 'play') {
      b += `<div class="lhint tv">سؤال جوابه بحرف <b>${esc(s.hint)}</b></div><div class="qbox tv"><div class="qt">${esc(s.q)}</div></div>` + timer(true) + (s.timeUp ? '<h2 class="tvbig">⏰ انتهى الوقت</h2>' : '');
      const last = s.log[s.log.length - 1];
      if (last) b += `<div class="lastans">آخر إجابة صحيحة (${esc(last.l)}): <b>${esc(last.a)}</b> — ✔ ${esc(last.who)} +${last.gain}</div>`;
    }
    if (s.step === 'reveal') b += `<div class="card t tvres"><div class="lbl">الكلمة</div><div class="tvbig">${esc(s.word)}</div><h2>${s.formedName ? '🏆 ' + esc(s.formedName) + ' +' + s.bonus : ''}</h2></div>`;
  }
  if (seg === 'images') {
    b += `<div class="emojis tv">${s.e.map((e) => `<span>${e}</span>`).join('<i>+</i>')}</div><p class="tvhint">ترجم كل صورة لكلمة ثم ادمجوها</p>`;
    if (s.step === 'reveal') b += `<div class="card ${s.awardName ? 't' : 'k'} tvres"><div class="lbl">${(s.p || []).map(esc).join(' + ')}</div><div class="tvbig">${esc(s.a)}</div><h2>${s.awardName ? '✔ ' + esc(s.awardName) + ' +' + s.gain : 'ما أحد جاوب'}</h2></div>`;
  }
  return tvHead(chip(esc(v.segName)) + chip(Math.min(s.idx + 1, s.total) + '/' + s.total)) + `<div class="tvbody">${b}</div>`;
};

R.screen.wavelength = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز الفرق…')}</div>`;
  let b = wvScore(v);
  if (ph === 'over') return tvHead() + `<div class="tvbody">${b}<h2 class="tvbig">🏆 فاز ${esc(v.teams[v.winner])}</h2></div>`;
  b += `<div class="tvbig">المرشد: <b>${esc(v.hinter || '')}</b> · ${esc(v.teamName)}</div>${v.clue ? `<div class="wvclue xl">💬 ${esc(v.clue)}</div>` : '<div class="wvclue xl none">المرشد يكتب التلميح…</div>'}<div class="dialtv">${dialSVG({ ...v, locked: ph !== 'clue' })}</div>`;
  if (ph === 'clue') b += '<h2>فريق المرشد يحرّك المؤشر…</h2>';
  if (ph === 'guess') b += `<h2>🔒 تم التثبيت — الفريق الثاني: الهدف يمين أو يسار؟</h2>`;
  if (ph === 'reveal') b += `<h2 class="tvbig">${v.res.pts ? '🎯 +' + v.res.pts + ' لـ' + esc(v.teamName) : 'ما أصابوا الهدف'}${v.res.bonus ? ' · +1 للفريق الثاني' : ''}</h2>`;
  return tvHead(chip('الدور ' + (v.turn + 1))) + `<div class="tvbody">${b}</div>`;
};

R.screen.atrash = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز اللعبة…')}</div>`;
  if (ph === 'over') return tvHead() + `<div class="tvbody"><h2 class="tvbig">انتهت اللعبة 🏁</h2>${S.scores ? `<div class="rtab tv">${sortedScores().map((s, i) => `<div class="rrow"><span>${i + 1}. ${esc(s.name)}</span><b>${s.pts}</b></div>`).join('')}</div>` : ''}</div>`;
  let b;
  if (ph === 'answer') b = `<h2 class="tvbig">كل واحد يجاوب سؤاله من جواله 🤫</h2><div class="tvbig"><b>${v.answered}</b> / ${v.n}</div>`;
  else {
    b = `<div class="atq xl">${esc(v.q)}</div>${atAns(v, true)}`;
    if (ph === 'reveal') b += '<h2>مين فيهم جاوب سؤال ثاني؟ 👀</h2>';
    if (ph === 'vote') b += `<h2>صوّتوا على الأطرش (${v.voted}/${v.n})</h2>`;
    if (ph === 'result') b += `<h2 class="tvbig">${v.res.caught ? '🎯 انكشف الأطرش: ' : '🙉 ما انكشف: '}<b>${esc(v.res.oddName)}</b></h2><div class="atq xl">سؤاله: ${esc(v.oddQ)}</div><p>${v.res.gains.map((g) => esc(g.name) + ' +' + g.d).join(' · ')}</p>`;
  }
  return tvHead(chip('جولة ' + v.round + '/' + v.rounds)) + `<div class="tvbody">${b}</div>`;
};

R.screen.blacknight = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز اللعبة…')}</div>`;
  let b = '';
  if (ph === 'over') b = `<h2 class="tvbig">${v.result.winner === 'peace' ? '🕊️ فاز المسالمون' : '🗡️ فاز الخونة'}</h2><div class="rtab tv">${v.roles.map((r) => `<div class="rrow"><span>${esc(r.name)}</span><b>${r.role}</b></div>`).join('')}</div>`;
  else if (ph === 'roles') b = '<h2 class="tvbig">كل واحد يشوف دوره على جواله 🤫</h2>';
  else if (ph === 'night') b = '<h2 class="tvbig">🌙 الليل… الكل يغمض عيونه</h2>';
  else {
    if (ph === 'day') b = bnLast(v) + '<h2>☀️ النهار: ناقشوا واتهموا</h2>';
    if (ph === 'vote') b = (v.flipped.length ? `<h2>🃏 انكشفت أوراق محاكمة: ${v.flipped.map(esc).join('، ')}</h2>` : '') + `<h2>صوّتوا (${v.voted}/${v.aliveN})</h2>`;
    if (ph === 'voteRes') b = `<h2 class="tvbig">${v.vres.out ? 'أُقصي: <b>' + esc(v.vres.out) + '</b> ' + (v.vres.side === 'T' ? '🗡️ كان خائن!' : '🕊️ كان مسالم') : 'تعادل، ما أُقصي أحد'}</h2>`;
    b += bnPlayers(v, true);
  }
  return tvHead(chip('الليلة ' + v.night) + chip('أحياء ' + v.aliveN)) + `<div class="tvbody">${b}</div>`;
};

R.screen.fibs = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز اللعبة…')}</div>`;
  if (ph === 'over') return tvHead() + `<div class="tvbody"><h2 class="tvbig">انتهت اللعبة 🏁</h2><div class="rtab tv">${sortedScores().map((s, i) => `<div class="rrow"><span>${i + 1}. ${esc(s.name)}</span><b>${s.pts}</b></div>`).join('')}</div></div>`;
  let b = fbQ(v.q, true);
  if (ph === 'write') b += `<h2 class="tvbig">اكتبوا كذبة تخدع الباقين 🤥</h2><div class="tvbig"><b>${v.written}</b> / ${v.n}</div>`;
  if (ph === 'pick') b += `<h2 class="tvbig">مين الجواب الصح؟ اختاروا من جوالاتكم</h2><div class="tvbig"><b>${v.picked}</b> / ${v.n}</div>`;
  if (ph === 'reveal') b += fbRes(v, true);
  return tvHead(chip('جولة ' + v.round + '/' + v.rounds)) + `<div class="tvbody">${b}</div>`;
};

R.screen.story = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return tvHead() + `<div class="tvbody">${wait('الهوست يجهّز اللعبة…')}</div>`;
  if (ph === 'over') return tvHead() + `<div class="tvbody"><h2 class="tvbig">انتهت اللعبة</h2><div class="rtab tv">${sortedScores().map((s, i) => `<div class="rrow"><span>${i + 1}. ${esc(s.name)}</span><b>${s.pts}</b></div>`).join('')}</div></div>`;
  let b = `<div class="stq xl">${esc(v.q)}</div>`;
  if (ph === 'write') b += `<h2 class="tvbig">اكتبوا إجاباتكم من الجوال</h2><div class="tvbig"><b>${v.written}</b> / ${v.n}</div>`;
  if (ph === 'vote') b += `<div>${v.answers.map((a) => `<div class="strow xl"><b>${esc(a.text)}</b></div>`).join('')}</div><h2>صوّتوا على أضحك إجابة (${v.voted}/${v.n})</h2>`;
  if (ph === 'guess') b += `<div class="stq xl">${esc(v.topText)}</div><h2 class="tvbig">مين كتب هذي؟ (${v.guessed}/${v.n - 1})</h2>`;
  if (ph === 'reveal') b += stRes(v, true);
  return tvHead(chip('جولة ' + v.round + '/' + v.rounds)) + `<div class="tvbody">${b}</div>`;
};
