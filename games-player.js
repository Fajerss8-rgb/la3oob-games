/* جوال اللاعب: يرى معلوماته الخاصة فقط */
const pmsg = (title, sub = '', cls = 't') => `<div class="pwait card ${cls}"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>`;
const follow = () => pmsg('تابع الشاشة 📺', 'الهوست يدير اللعبة');

R.player.outsider = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ الجولة…');
  if (ph === 'result') {
    return `<div class="card ${v.iAmOutsider ? 'k' : 'y'} psecret"><div class="lbl">السالفة كانت</div><div class="pbig">${esc(v.word)}</div><div class="lbl">برا السالفة</div><div class="pbig">${esc(v.outsider)}</div>
      <h3>${v.res.winner === 'outsider' ? '🕵️ فاز برا السالفة' : '🎉 فاز اللاعبون'}</h3></div>`;
  }
  if (!v.inRound) return pmsg('انتظر الجولة الجاية', 'دخلت والجولة شغالة');
  let h = `<div class="chips">${chip('الفئة: ' + esc(v.catName))}</div>`;
  if (v.secret) {
    h += v.secret.out
      ? `<div class="card k psecret out"><div class="pbig">أنت برا السالفة! 🤫</div><p>جاري بالنقاش وحاول ما ينكشف أمرك</p></div>`
      : `<div class="card y psecret"><div class="lbl">السالفة</div><div class="pbig">${esc(v.secret.word)}</div></div>`;
  }
  if (ph === 'discuss') h += timer();
  if (ph === 'vote') {
    if (v.myVote) h += pmsg('تم تصويتك ✔', 'انتظر الباقين…');
    else h += `<h3 class="ptitle">مين برا السالفة؟</h3><div class="vgrid">${v.parts.filter((p) => p.id !== S.me.id).map((p) => B(esc(p.name), 'vote', { target: p.id }, 'dark big')).join('')}</div>`;
  }
  if (ph === 'guess') {
    if (v.canGuess) h += `<h3 class="ptitle">انكشفت! خمّن السالفة</h3><form class="inl" data-a="guess" data-in="text:gs"><input id="gs" placeholder="اكتب تخمينك" autocomplete="off" maxlength="40"><button class="btn dark">أرسل</button></form>`;
    else h += pmsg('برا السالفة انكشف', 'ينتظر تخمينه…', 'p');
  }
  return h;
};

R.player.top10 = (v) => {
  const ph = v.phase;
  if (ph === 'setup' || !v.items) return pmsg('انتظر الهوست يبدأ…');
  let h = `<h3 class="ptitle">${esc(v.title)}</h3>` + (ph === 'play' ? timer() : '');
  h += `<div class="t10list p">${v.items.map((x) => `<div class="t10 ${x.byId ? 'got' : ''} ${x.late ? 'late' : ''}"><span class="n">${x.i + 1}</span><span class="tx">${x.text ? esc(x.text) : ''}</span><span class="pt">${x.pts}</span></div>`).join('')}</div>`;
  if (ph === 'play') {
    if (!v.ent) h += pmsg('ما انضممت لفريق', 'اطلب من الهوست يضيفك', 'k');
    else if (v.locked) h += pmsg('استنفدتم أخطاءكم ✋', 'تابعوا الباقين', 'k');
    else h += `<form class="inl guessf" data-a="guess" data-in="text:g1" data-clear="g1"><input id="g1" placeholder="اكتب تخمينك" autocomplete="off" maxlength="40"><button class="btn dark">خمّن</button></form>`;
  }
  return h;
};

R.player.mafia = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يوزّع الأدوار…');
  if (!v.inGame) return pmsg('اللعبة شغالة', 'تابع الشاشة 📺', 'p');
  const m = v.me;
  const roleCls = { mafia: 'k', citizen: 't', doctor: 't', detective: 'p', joker: 'o', bomber: 'o' }[m.role];
  let h = `<div class="card ${roleCls} psecret role"><div class="lbl">دورك</div><div class="pbig">${m.roleName}</div>${m.alive ? '' : '<p>خرجت من اللعبة 👻</p>'}
   ${m.mates ? `<p>المافيا معك: ${m.mates.map((x) => esc(x.name) + (x.alive ? '' : ' (خرج)')).join('، ') || 'أنت وحدك'}</p>` : ''}</div>`;
  if (ph === 'over') {
    h += `<h3 class="ptitle">${v.result.winner === 'mafia' ? '🎩 فازت المافيا' : v.result.winner === 'joker' ? '🃏 فاز الجوكر' : '🎉 فاز المواطنون'}</h3>
      <div class="rtab">${v.roles.map((r) => `<div class="rrow r-${r.r}"><span>${esc(r.name)}</span><b>${r.role}</b></div>`).join('')}</div>`;
    return h;
  }
  if (ph === 'night') {
    h += timer();
    if (v.act) {
      const kind = v.act.kind;
      const label = { mafia: 'اختر من تقصيه الليلة', doctor: 'اختر من تحميه', detective: 'اختر من تفحصه' }[kind];
      if (kind === 'detective' && v.act.chosen) {
        h += `<div class="card ${v.act.result && v.act.result.mafia ? 'k' : 't'} psecret"><div class="lbl">نتيجة الفحص: ${esc(v.act.chosenName)}</div><div class="pbig">${v.act.result && v.act.result.mafia ? 'مافيا 🎩' : 'بريء ✔'}</div></div>`;
      } else {
        h += `<h3 class="ptitle">${label}</h3>${v.act.chosenName ? `<p class="chosen">اخترت: <b>${esc(v.act.chosenName)}</b> (تقدر تغيّر)</p>` : ''}<div class="vgrid">${v.act.targets.map((t) => B(esc(t.name), 'act', { target: t.id }, 'dark big ' + (v.act.chosen === t.id ? 'hl' : ''))).join('')}</div>`;
      }
    } else if (m.alive) h += pmsg('الليل… نم 😴', 'انتظر الصباح');
    if (m.role === 'detective' && m.log && m.log.length) h += `<div class="panel"><h4>سجل الفحص</h4>${m.log.map((l) => `<div>ليلة ${l.night}: ${esc(l.name)} — ${l.mafia ? 'مافيا' : 'بريء'}</div>`).join('')}</div>`;
    return h;
  }
  if (ph === 'vote') {
    if (!m.alive) return h + pmsg('تابع التصويت من الشاشة 📺', '', 'p');
    if (v.myVote) return h + pmsg('تم تصويتك ✔', 'انتظر الباقين…');
    return h + `<h3 class="ptitle">صوّت لإقصاء مشتبه به</h3><div class="vgrid">${(v.voteTargets || []).map((t) => B(esc(t.name), 'vote', { target: t.id }, 'dark big')).join('')}</div>`;
  }
  if (ph === 'bomb') {
    if (v.bombTargets) return h + `<h3 class="ptitle">💣 اختر من تأخذه معك</h3><div class="vgrid">${v.bombTargets.filter((t) => t.id !== S.me.id).map((t) => B(esc(t.name), 'bomb', { target: t.id }, 'dark big')).join('')}</div>`;
    return h + follow();
  }
  if (ph === 'roles') return h + pmsg('هذا دورك 🤫', 'لا تعرضه لأحد. انتظر بداية الليل');
  return h + follow();
};

R.player.taboo = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  const mine = S.me && v.describerId === S.me.id;
  let h = `<div class="chips">${chip(esc(v.teamName), tcls(v.team))}${chip('الواصف: ' + esc(v.describer || ''))}</div>`;
  if (mine && ph === 'ready') h += pmsg('دورك! استعد…', 'الهوست بيبدأ الوقت', 'y');
  if (ph === 'play') {
    h += timer();
    h += v.card ? `<div class="tcard"><div class="tw">${esc(v.card.w)}</div><div class="lbl">ممنوع تقول</div><div class="tx">${v.card.x.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>`
      : (mine ? '' : pmsg('خمّنوا الكلمة 🗣', 'الواصف يوصف بدون الكلمات الممنوعة', 'p'));
  }
  if (ph === 'turnEnd') h += pmsg('انتهى الدور', `صح ${v.tally.ok} · مخالفات ${v.tally.bad}`, 'p');
  if (ph === 'ready' && !mine) h += pmsg('استعدوا…', '', 'p');
  return h;
};

R.player.charades = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  const mine = S.me && v.actorId === S.me.id;
  let h = `<div class="chips">${v.teamName ? chip(esc(v.teamName), tcls(v.team)) : ''}${chip('الممثل: ' + esc(v.actor || ''))}</div>`;
  if (ph === 'ready') h += mine ? pmsg('دورك! استعد للتمثيل 🎭', '', 'o') : pmsg('استعدوا للتخمين…', '', 'p');
  if (ph === 'play') {
    h += timer();
    h += mine && v.word ? `<div class="card o psecret"><div class="lbl">${esc(v.catName || '')}</div><div class="pbig">${esc(v.word)}</div><p>🤫 مثّل بدون كلام!</p></div>` : pmsg('خمّنوا الكلمة 🤔', 'الممثل يمثّل بدون كلام', 'p');
  }
  if (ph === 'turnEnd') h += pmsg(v.res === 'ok' ? '✔ تم التخمين' : v.res === 'bad' ? '✖ أُلغيت' : '⏰ انتهى الوقت', v.word ? 'الكلمة: ' + esc(v.word) : '', 'p');
  return h;
};

R.player.sinjim = () => follow();
R.player.fawazeer = () => follow();

R.player.wavelength = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  let h = `<div class="chips">${chip(esc(v.teamName), tcls(v.team))}${chip('المرشد: ' + esc(v.hinter || ''))}${chip(v.pts[0] + ' : ' + v.pts[1])}</div>`;
  if (ph === 'over') return h + pmsg('🏆 فاز ' + esc(v.teams[v.winner]), '', 'y');
  const clueBox = v.clue ? `<div class="wvclue">💬 ${esc(v.clue)}</div>` : '<div class="wvclue none">المرشد يكتب التلميح…</div>';
  if (v.isHinter && (ph === 'clue' || ph === 'guess')) {
    return h + dialSVG(v) + `<div class="card o psecret"><h3>أنت المرشد 🤫</h3><p>الهدف هو المنطقة الملونة. اكتب لفريقك تلميح قصير (كلمة إلى ٣) بدون أرقام أو يمين/يسار</p>
      <input id="wvc" maxlength="60" placeholder="اكتب التلميح" value="${esc(v.clue || '')}" autocomplete="off"><button class="btn dark big" data-a="clue" data-in="text:wvc">إرسال التلميح</button>${v.clue ? '<p>✔ وصل التلميح: <b>' + esc(v.clue) + '</b></p>' : ''}</div>` + (ph === 'guess' ? '<small>المؤشر ثُبّت</small>' : '');
  }
  if (ph === 'clue') {
    h += clueBox + dialSVG({ ...v, goal: undefined }, { drag: v.canMove });
    if (v.canMove) h += `<small>اسحب المؤشر بإصبعك على القوس حسب التلميح</small><div class="cta">${B('🔒 تثبيت', 'lock', null, 'dark big')}</div>`;
    else h += pmsg(v.myTeam === v.team ? 'فريقك يحرّك المؤشر' : 'فريق المرشد يختار…', 'اقرأ التلميح', 'p');
    return h;
  }
  if (ph === 'guess') {
    h += clueBox + dialSVG({ ...v, goal: undefined, locked: true });
    if (v.canGuess) h += `<div class="panel"><h4>الهدف يمين أو يسار المؤشر؟ ${v.guess ? chip(v.guess === 'R' ? 'يمين ▶' : '◀ يسار') : ''}</h4></div><div class="actbtns">${B('◀ يسار', 'guess', { side: 'L' }, 'ghost big')}${B('يمين ▶', 'guess', { side: 'R' }, 'ghost big')}</div>`;
    else h += pmsg('تم التثبيت 🔒', 'الفريق الثاني يخمّن الاتجاه', 'p');
    return h;
  }
  const r = v.res;
  return h + clueBox + dialSVG({ ...v, locked: true }) + pmsg(r.pts ? '+' + r.pts + ' نقاط!' : 'ما أصابوا الهدف', r.bonus ? 'والفريق الثاني أصاب الاتجاه (+1)' : '', r.pts ? 't' : 'k');
};

R.player.atrash = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  if (ph === 'over') return pmsg('انتهت اللعبة 🏁', 'تابع الشاشة للنتيجة', 'y');
  if (!v.inGame) return pmsg('انتظر الجولة الجاية', 'دخلت واللعبة شغالة');
  let h = `<div class="chips">${chip('جولة ' + v.round + '/' + v.rounds)}</div>`;
  const opts = (act, key) => `<div class="atopts">${v.options.map((o) => `<button class="${key === o.name ? 'sel' : ''}" data-a="${act}" data-p='{"target":"${o.id}"}'>${esc(o.name)}</button>`).join('')}</div>`;
  if (ph === 'answer') {
    return h + `<div class="atq">${esc(v.myQ)}</div><small>اختر اسم واحد من اللاعبين (سرّي)</small>${opts('answer', v.myAns)}${v.myAns ? `<p>✔ اخترت: ${esc(v.myAns)}. تقدر تغيّر قبل الكشف.</p>` : ''}`;
  }
  h += `<div class="atq">${esc(v.q || '')}</div>${atAns(v)}`;
  if (ph === 'reveal') return h + pmsg('اقرأوا الإجابات 👀', 'مين فيهم جاوب سؤال ثاني؟', 'p');
  if (ph === 'vote') return h + `<small>مين تتوقع الأطرش؟</small>${opts('vote', v.myVote)}${v.myVote ? `<p>✔ صوّتت لـ ${esc(v.myVote)}</p>` : ''}`;
  return h + pmsg(v.res.caught ? '🎯 انكشف الأطرش: ' + esc(v.res.oddName) : '🙉 ما انكشف: ' + esc(v.res.oddName), 'سؤاله كان: ' + esc(v.oddQ) + (v.wasMe ? ' (أنت الأطرش!)' : ''), v.res.caught ? 't' : 'o');
};

R.player.blacknight = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  if (!v.inGame) return pmsg('انتظر الجولة الجاية', 'دخلت واللعبة شغالة');
  const me = v.me;
  let h = `<div class="chips">${chip(me.roleName, me.role === 'traitor' ? 'tm1' : '')}${me.alive ? '' : chip('💀 خرجت')}</div>`;
  if (me.mates && me.mates.length) h += `<small>شركاؤك الخونة: ${me.mates.map((m) => esc(m.name) + (m.alive ? '' : ' 💀')).join('، ')}</small>`;
  if (ph === 'over') return h + pmsg(v.result.winner === 'peace' ? '🕊️ فاز المسالمون' : '🗡️ فاز الخونة', 'تابع الشاشة', 'y');
  const opts = (act, key) => `<div class="atopts">${v.opts.map((o) => `<button class="${key === o.name ? 'sel' : ''}" data-a="${act}" data-p='{"target":"${o.id}"}'>${esc(o.name)}</button>`).join('')}</div>`;
  if (ph === 'roles') return h + pmsg('هذا دورك 🤫', me.roleName + ' — لا تعرضه لأحد', 'p');
  if (!me.alive) return h + pmsg('تابع الشاشة 👀', 'أنت خارج اللعبة، لا تتكلم ولا تلمّح', 'k');
  if (ph === 'night') {
    const a = v.act;
    if (!a) return h + pmsg('🌙 الليل', 'غمّض عيونك وانتظر الصباح', 'p');
    const label = { traitor: 'اختر من تغتاله', guard: 'اختر من تحميه (مو نفس الأمس)', detective: 'اختر من تفحصه' }[a.kind];
    const tg = `<div class="atopts">${a.targets.map((o) => `<button class="${a.chosen === o.name ? 'sel' : ''}" data-a="night" data-p='{"target":"${o.id}"}'>${esc(o.name)}</button>`).join('')}</div>`;
    const log = me.log && me.log.length ? `<div class="panel"><h4>فحوصاتك</h4>${me.log.map((l) => `<p>ليلة ${l.night}: ${esc(l.name)} ← ${l.side === 'T' ? '🗡️ خائن' : '🕊️ مسالم'}</p>`).join('')}</div>` : '';
    return h + `<h3>${label}</h3>${a.chosen ? `<p>✔ اخترت: ${esc(a.chosen)}</p>` : tg}${log}`;
  }
  const board = bnPlayers(v);
  if (ph === 'day') return h + bnLast(v) + board + `<small>اتهم أحداً (سرّي). لما تتجمع اتهامات تنكشف ورقته</small>${opts('accuse', v.myAcc)}${v.myAcc ? `<p>✔ اتهمت: ${esc(v.myAcc)}</p>` : ''}`;
  if (ph === 'vote') return h + (v.flipped.length ? pmsg('🃏 انكشفت: ' + v.flipped.map(esc).join('، '), '', 'o') : '') + board + `<small>صوّت على من تبي تقصيه</small>${opts('vote', v.myVote)}${v.myVote ? `<p>✔ صوّتت لـ ${esc(v.myVote)}</p>` : ''}`;
  return h + pmsg(v.vres.out ? 'أُقصي: ' + esc(v.vres.out) : 'تعادل', v.vres.out ? (v.vres.side === 'T' ? 'كان خائن 🗡️' : 'كان مسالم 🕊️') : '', 'p') + board;
};

R.player.fibs = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  if (ph === 'over') return pmsg('انتهت اللعبة 🏁', 'تابع الشاشة للنتيجة', 'y');
  if (!v.inGame) return pmsg('انتظر الجولة الجاية', 'دخلت واللعبة شغالة');
  let h = `<div class="chips">${chip('جولة ' + v.round + '/' + v.rounds)}</div>` + fbQ(v.q);
  if (ph === 'write') {
    return h + (v.rejected ? '<p style="color:#ff8a8a">🚫 هذا الجواب هو الصح! اكتب كذبة ثانية</p>' : '') +
      `<small>اكتب جواب كاذب يخدع الباقين</small><input id="fbt" class="fbin" maxlength="40" placeholder="كذبتك هنا" value="${esc(v.mine || '')}" autocomplete="off"><button class="btn dark big" data-a="fake" data-in="text:fbt">${v.mine ? 'تعديل' : 'إرسال'}</button>${v.mine ? '<p>✔ وصلت كذبتك، تقدر تعدّلها قبل ما يكمل الباقين</p>' : ''}`;
  }
  if (ph === 'pick') {
    return h + `<small>مين الجواب الصح؟ (كذبتك مو ظاهرة لك)</small><div class="fbopts">${v.opts.map((o) => `<button class="${v.myPick === o.id ? 'sel' : ''}" data-a="pick" data-p='{"opt":"${o.id}"}'>${esc(o.text)}</button>`).join('')}</div>${v.myPick ? '<p>✔ وصل اختيارك</p>' : ''}`;
  }
  return h + fbRes(v);
};

R.player.story = (v) => {
  const ph = v.phase;
  if (ph === 'setup') return pmsg('انتظر الهوست يبدأ…');
  if (ph === 'over') return pmsg('انتهت اللعبة', 'تابع الشاشة للنتيجة', 'y');
  if (!v.inGame) return pmsg('انتظر الجولة الجاية', 'دخلت واللعبة شغالة');
  let h = `<div class="chips">${chip('جولة ' + v.round + '/' + v.rounds)}</div><div class="stq">${esc(v.q)}</div>`;
  if (ph === 'write') return h + `<textarea id="stt" class="stin" maxlength="120" placeholder="اكتب إجابتك (سرّية)">${esc(v.mine || '')}</textarea><button class="btn dark big" data-a="ans" data-in="text:stt">${v.mine ? 'تعديل' : 'إرسال'}</button>${v.mine ? '<p>وصلت إجابتك، تقدر تعدّلها قبل ما يكمل الباقين</p>' : ''}`;
  if (ph === 'vote') return h + `<small>صوّت على أضحك إجابة (إجابتك مو ظاهرة لك)</small><div class="stopts">${v.answers.map((a) => `<button class="${v.myVote === a.id ? 'sel' : ''}" data-a="vote" data-p='{"target":"${a.id}"}'>${esc(a.text)}</button>`).join('')}</div>${v.myVote ? '<p>وصل صوتك</p>' : ''}`;
  if (ph === 'guess') {
    h += `<div class="stq">${esc(v.topText)}</div>`;
    if (v.isAuthor) return h + pmsg('هذي إجابتك!', 'كانت أفضل إجابة. اتركهم يخمّنون', 'o');
    return h + `<small>مين كتب هذي الإجابة؟</small><div class="atopts">${v.options.map((o) => `<button class="${v.myGuess === o.id ? 'sel' : ''}" data-a="guess" data-p='{"target":"${o.id}"}'>${esc(o.name)}</button>`).join('')}</div>${v.myGuess ? '<p>وصل تخمينك</p>' : ''}`;
  }
  return h + stRes(v);
};
