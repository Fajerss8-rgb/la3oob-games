/* واجهات الهوست: برا السالفة، توب ١٠، المافيا، قول بس لا تقول، ولا كلمة */
const sel = (key, val, opts) => `<select data-chg="cfg" data-key="${key}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
const chk = (key, val, l) => `<label class="chk"><input type="checkbox" data-chg="cfg" data-key="${key}" ${val ? 'checked' : ''}> ${l}</label>`;
const frow = (l, c) => `<div class="frow"><label>${l}</label>${c}</div>`;
const ghead = (extra = '', setup = true) => `<div class="ghead"><h2>${gmeta(S.gtype).name}</h2>${extra}${setup ? '<button class="btn ghost sm" data-a="toSetup">⚙ الإعدادات</button>' : ''}</div>`;
const SECS = (arr) => arr.map((s) => [s, s >= 60 && s % 60 === 0 ? s / 60 + ' دقيقة' : s + ' ثانية']);
const online = () => S.players.filter((p) => p.on);

/* ---------- برا السالفة ---------- */
R.host.outsider = (v) => {
  const ph = v.phase;
  if (ph === 'setup' || ph === 'result') {
    const on = new Set(v.cfg.cats);
    const chips = v.cats.map((c) => {
      const n = new Set(on); n.has(c.id) ? n.delete(c.id) : n.add(c.id);
      return `<button class="cat ${on.has(c.id) ? 'on' : ''}" data-a="cfg" data-p="${attr({ cats: [...n] })}">${c.icon} ${c.name} <small>${c.left}/${c.n}</small></button>`;
    }).join('');
    let res = '';
    if (ph === 'result') {
      res = `<div class="panel res"><h3>${v.res.winner === 'outsider' ? '🕵️ فاز برا السالفة' : '🎉 فاز اللاعبون'}</h3>
        <p>السالفة: <b>${esc(v.word)}</b> — برا السالفة: <b>${esc(v.outsider)}</b></p><small>${esc(v.res.why || '')}</small>${v.guess ? `<p>تخمينه: ${esc(v.guess)}</p>` : ''}</div>`;
    }
    return ghead('', false) + res + `<div class="panel"><h4>الفئات (اختر واحدة أو أكثر)</h4><div class="cats">${chips}</div>
      <div class="rowbtns">${B('الكل', 'cfg', { cats: v.cats.map((c) => c.id) }, 'ghost sm')}${B('لا شيء', 'cfg', { cats: [] }, 'ghost sm')}</div>
      ${frow('وقت النقاش', sel('discuss', v.cfg.discuss, SECS([120, 180, 300, 480, 600])))}</div>
      <div class="cta">${B(ph === 'result' ? 'جولة جديدة ▶' : 'ابدأ الجولة ▶', 'start', null, 'dark big')}<small>${online().length} لاعب متصل (الحد الأدنى ${v.min})</small></div>`;
  }
  let h = ghead(chip('جولة ' + v.round) + chip(esc(v.catName)));
  if (v.word !== undefined) h += `<div class="panel secret"><div class="lbl">السالفة</div><div class="big">${esc(v.word)}</div><div class="lbl">برا السالفة</div><div class="big r">${esc(v.outsider)}</div></div>`;
  if (ph === 'discuss') h += timer() + `<div class="cta">${B('فتح التصويت', 'openVote', null, 'dark big')}</div>`;
  if (ph === 'vote') {
    h += `<div class="panel"><h4>التصويت: ${v.voted}/${v.total}</h4>${(v.votesList || []).map((x) => `<div class="vl">${esc(x.from)} ← ${esc(x.to)}</div>`).join('') || '<small>لم يصوّت أحد</small>'}</div>
      <div class="cta">${B('إغلاق التصويت', 'closeVote', null, 'dark big')}</div>`;
  }
  if (ph === 'guess') {
    h += `<div class="panel"><h4>اللاعبون كشفوه: ${esc(v.votedOut)}</h4><p>تخمين برا السالفة: <b>${v.guess ? esc(v.guess) : 'ينتظر…'}</b></p>
      <div class="rowbtns">${B('✔ تخمين صحيح', 'judge', { ok: true }, 'ok')}${B('✖ خطأ', 'judge', { ok: false }, 'no')}</div></div>`;
  }
  return h;
};

/* ---------- توب ١٠ ---------- */
R.host.top10 = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('النمط', sel('mode', v.cfg.mode, [['teams', 'فرق'], ['solo', 'فردي']]))}
      ${frow('وقت الجولة', sel('secs', v.cfg.secs, SECS([60, 90, 120, 150, 180, 240, 300])))}
      ${frow('أقصى أخطاء لكل فريق/لاعب', sel('maxWrong', v.cfg.maxWrong, [[0, 'بلا حد'], [1, 1], [2, 2], [3, 3], [5, 5], [8, 8]]))}
      ${frow('مكافأة الأكثر إجابات', sel('bonus', v.cfg.bonus, [[0, 'بدون'], [1, '+١'], [2, '+٢'], [3, '+٣'], [5, '+٥']]))}
      <small>قوائم متاحة: ${v.left}</small></div>
      ${v.cfg.mode === 'teams' ? teamBox() : ''}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('جولة ' + v.round) + chip(esc(v.cat || '')));
  h += `<h3 class="qtitle">${esc(v.title)}</h3>` + (ph === 'play' ? timer() : '');
  const open = v.items.filter((x) => !x.byId);
  h += `<div class="t10list">${v.items.map((x) => `<div class="t10 ${x.byId ? 'got' : ''}"><span class="n">${x.i + 1}</span><span class="tx">${esc(x.text)}</span><span class="pt">${x.pts}</span><small>${x.byId ? esc(x.by) : ''}</small></div>`).join('')}</div>`;
  if (ph === 'play') {
    if (v.misses.length) {
      h += `<div class="panel"><h4>تخمينات غير مطابقة</h4>${v.misses.map((m) => `<div class="miss"><span>${esc(m.text)} <small>— ${esc(m.who)}</small></span>
        <select id="ms${m.id}">${open.map((x) => `<option value="${x.i}">${esc(x.text)}</option>`).join('')}</select>${B('اعتمد', 'accept', { id: m.id }, 'ok sm', `data-in="item:ms${m.id}"`)}</div>`).join('')}</div>`;
    }
    const e = v.ents || [];
    h += `<form class="panel inl" data-a="hostGuess" data-in="ent:hge,text:hgt" data-clear="hgt"><select id="hge">${e.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select><input id="hgt" placeholder="سجّل تخمين بنفسك" autocomplete="off"><button class="btn dark sm">إضافة</button></form>
      <div class="wr">${e.map((x) => `<span class="pill">${esc(x.name)}: ✗${v.wrong[x.id] || 0}</span>`).join('')}</div>
      <div class="cta">${B('إنهاء الجولة وكشف الباقي', 'end', null, 'dark')}</div>`;
  } else {
    h += `<div class="cta">${v.bonusTo ? `<p>مكافأة الأكثر إجابات: <b>${esc((v.ents.find((x) => x.id === v.bonusTo) || {}).name)}</b></p>` : ''}${B('القائمة التالية ▶', 'next', null, 'dark big')}</div>`;
  }
  return h;
};

/* ---------- المافيا ---------- */
function rolesTable(v) {
  return `<div class="panel"><h4>الأدوار (للهوست فقط)</h4><div class="rtab">${v.roles.map((r) => `<div class="rrow ${r.alive ? '' : 'dead'} r-${r.r}"><span>${esc(r.name)}</span><b>${r.role}</b>${r.alive ? '' : '<small>خرج</small>'}</div>`).join('')}</div></div>`;
}
R.host.mafia = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    const n = online().length;
    return ghead('', false) + `<div class="panel">
      ${frow('عدد المافيا', sel('mafia', v.cfg.mafia, [[0, 'تلقائي (' + v.autoMafia + ')'], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5]]))}
      ${frow('وقت الليل', sel('night', v.cfg.night, [[0, 'غير محدود ♾️ (تنهيه أنت)'], ...SECS([30, 45, 60, 90, 120])]))}
      ${frow('وقت النقاش', sel('discuss', v.cfg.discuss, [[0, 'غير محدود ♾️ (تنهيه أنت)'], ...SECS([60, 120, 180, 300, 480])]))}
      ${chk('joker', v.cfg.joker, 'الجوكر (يفوز إذا صوّتوا عليه)')}${chk('bomber', v.cfg.bomber, 'الانتحاري (يأخذ معه لاعباً)')}
      ${n <= 10 && v.cfg.joker && v.cfg.bomber ? '<small class="warn">الجمع بين الجوكر والانتحاري يحتاج أكثر من ١٠ لاعبين، سيُلغى الانتحاري.</small>' : ''}
      <small>الأدوار الإجبارية: مافيا، مواطن، طبيب، محقق. أول ليلتين التصويت اختياري.</small></div>
      <div class="cta">${B('وزّع الأدوار ▶', 'start', null, 'dark big')}<small>${n} لاعب متصل (الحد الأدنى ${v.min})</small></div>`;
  }
  let h = ghead(chip('الليلة ' + v.night) + chip('أحياء ' + v.aliveN) + chip('مافيا ' + v.mafiaN));
  h += rolesTable(v);
  if (ph === 'roles') h += `<div class="cta"><p>الأدوار وصلت للجوالات.</p>${B('ابدأ الليل 🌙', 'night', null, 'dark big')}</div>`;
  if (ph === 'night') {
    const a = v.act || { mafia: {} };
    h += timer() + `<div class="panel"><h4>إجراءات الليل</h4><div>مافيا: ${Object.entries(a.mafia).map(([x, y]) => `${esc(x)} ← ${esc(y)}`).join('، ') || '…'}</div>
      <div>الطبيب: ${a.doctor ? esc(a.doctor) : '…'}</div><div>المحقق: ${a.detective ? esc(a.detective) : '…'}</div></div>
      <div class="cta">${B('إنهاء الليل الآن', 'endNight', null, 'dark')}</div>`;
  }
  if (ph === 'dawn') {
    h += `<div class="panel res"><h3>${v.nres.out ? 'خرج: ' + esc(v.nres.out) : 'ما خرج أحد الليلة'}</h3>${v.nres.saved ? '<small>الطبيب أنقذ الهدف</small>' : ''}</div>
      <div class="cta">${B('ابدأ النهار ☀️', 'toDay', null, 'dark big')}</div>`;
  }
  if (ph === 'day') {
    h += `<div class="panel res"><h4>نتيجة الليل: ${v.nres && v.nres.out ? 'خرج ' + esc(v.nres.out) : 'لم يخرج أحد'}</h4></div>` + timer() +
      `<div class="cta">${B('فتح التصويت', 'openVote', null, 'dark big')}${v.canSkipVote ? B('تخطي التصويت (اختياري)', 'skipVote', null, 'ghost') : '<small>التصويت إجباري من الليلة الثالثة</small>'}</div>`;
  }
  if (ph === 'vote') {
    h += `<div class="panel"><h4>التصويت ${v.voted}/${v.need}</h4>${(v.votesList || []).map((x) => `<div class="vl">${esc(x.from)} ← ${esc(x.to)}</div>`).join('')}</div><div class="cta">${B('إغلاق التصويت', 'closeVote', null, 'dark big')}</div>`;
  }
  if (ph === 'bomb') h += `<div class="panel res"><h3>الانتحاري ${esc(v.vres.out)} يختار من يأخذه معه…</h3></div>`;
  if (ph === 'voteResult') {
    const r = v.vres || {};
    h += `<div class="panel res"><h3>${r.skipped ? 'تم تخطي التصويت' : r.out ? 'أُقصي: ' + esc(r.out) : 'تعادل، ما أُقصي أحد'}</h3>${r.bombed ? `<p>الانتحاري أخذ معه: ${esc(r.bombed)}</p>` : ''}${v.jokerWon ? '<p>🃏 كان جوكر!</p>' : ''}</div>
      <div class="cta">${B('الليل التالي 🌙', 'night', null, 'dark big')}</div>`;
  }
  if (ph === 'over') {
    h += `<div class="panel res"><h3>${v.result.winner === 'mafia' ? '🎩 فازت المافيا' : v.result.winner === 'joker' ? '🃏 فاز الجوكر' : '🎉 فاز المواطنون'}</h3></div>
      <div class="cta">${B('لعبة جديدة', 'toSetup', null, 'dark big')}</div>`;
  } else h += `<div class="rowbtns sm">${B('إنهاء: فوز المواطنين', 'forceEnd', { winner: 'citizens' }, 'ghost sm', 'data-confirm="إنهاء اللعبة بفوز المواطنين؟"')}${B('إنهاء: فوز المافيا', 'forceEnd', { winner: 'mafia' }, 'ghost sm', 'data-confirm="إنهاء اللعبة بفوز المافيا؟"')}</div>`;
  return h;
};

/* ---------- قول بس لا تقول ---------- */
function cardView(c) {
  return `<div class="tcard"><div class="tw">${esc(c.w)}</div><div class="tx">${c.x.map((x) => `<span>${esc(x)}</span>`).join('')}</div></div>`;
}
R.host.taboo = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('وقت الدور', sel('secs', v.cfg.secs, SECS([30, 45, 60, 90, 120])))}
      ${frow('عند نطق كلمة ممنوعة', sel('penalty', v.cfg.penalty, [['minus', 'إلغاء الكارت وخصم نقطة'], ['cancel', 'إلغاء الكارت فقط']]))}
      ${frow('مرات التخطي في الدور', sel('skips', v.cfg.skips, [[0, 'بدون'], [1, 1], [2, 2], [3, 3], [5, 5]]))}
      ${frow('نقاط الكلمة', sel('pts', v.cfg.pts, [[1, 1], [2, 2], [3, 3]]))}<small>كروت متاحة: ${v.left}</small></div>
      ${teamBox()}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('الدور ' + (v.turn + 1)) + chip(esc(v.teamName), tcls(v.team)));
  if (ph === 'ready') {
    h += `<div class="panel res"><h3>الواصف: ${esc(v.describer)}</h3><div class="chips">${(v.candidates || []).map((c) => `<button class="pl on ${c.id === v.describerId ? 'sel' : ''}" data-a="pick" data-p='{"pid":"${c.id}"}'>${esc(c.name)}</button>`).join('')}</div></div>
      <div class="cta">${B('ابدأ الدور ▶', 'go', null, 'dark big')}</div>`;
  }
  if (ph === 'play') {
    h += timer() + (v.card ? cardView(v.card) : '') + `<div class="actbtns">${B('✔ صح', 'ok', null, 'ok big')}${B('✖ مخالفة', 'bad', null, 'no big')}${B('⏭ تخطي (' + v.skipsLeft + ')', 'skip', null, 'ghost big')}</div>
      <div class="wr"><span class="pill">✔ ${v.tally.ok}</span><span class="pill">✖ ${v.tally.bad}</span><span class="pill">⏭ ${v.tally.skip}</span></div>
      <div class="cta">${B('إنهاء الدور', 'endTurn', null, 'ghost sm')}</div>`;
  }
  if (ph === 'turnEnd') {
    h += `<div class="panel res"><h3>انتهى الدور</h3><p>صح ${v.tally.ok} · مخالفات ${v.tally.bad} · تخطي ${v.tally.skip}</p></div><div class="cta">${B('الدور التالي ▶', 'next', null, 'dark big')}</div>`;
  }
  return h;
};

/* ---------- ولا كلمة ---------- */
R.host.charades = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    const on = new Set(v.cfg.cats);
    const chips = v.cats.map((c) => { const n = new Set(on); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return `<button class="cat ${on.has(c.id) ? 'on' : ''}" data-a="cfg" data-p="${attr({ cats: [...n] })}">${c.icon} ${c.name} <small>${c.left}</small></button>`; }).join('');
    return ghead('', false) + `<div class="panel">${frow('النمط', sel('mode', v.cfg.mode, [['teams', 'فرق'], ['solo', 'فردي']]))}
      ${frow('وقت التمثيل', sel('secs', v.cfg.secs, SECS([30, 45, 60, 90, 120])))}
      ${frow('نقاط التخمين', sel('pts', v.cfg.pts, [[1, 1], [2, 2], [3, 3]]))}
      ${frow('تغيير الكلمة (مرات)', sel('skips', v.cfg.skips, [[0, 'بدون'], [1, 1], [2, 2]]))}
      ${chk('actorBonus', v.cfg.actorBonus, 'نقطة للممثل عند النجاح')}${chk('speedBonus', v.cfg.speedBonus, 'مكافأة السرعة (قبل نصف الوقت)')}
      <h4>الفئات</h4><div class="cats">${chips}</div></div>${v.cfg.mode === 'teams' ? teamBox() : ''}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('الدور ' + (v.turn + 1)) + (v.teamName ? chip(esc(v.teamName), tcls(v.team)) : ''));
  if (ph === 'ready') {
    h += `<div class="panel res"><h3>الممثل: ${esc(v.actor)}</h3><div class="chips">${(v.candidates || []).map((c) => `<button class="pl on ${c.id === v.actorId ? 'sel' : ''}" data-a="pick" data-p='{"pid":"${c.id}"}'>${esc(c.name)}</button>`).join('')}</div></div>
      <div class="cta">${B('ابدأ الدور ▶', 'go', null, 'dark big')}</div>`;
  }
  if (ph === 'play') {
    h += timer() + `<div class="tcard"><div class="lbl">${esc(v.catName)}</div><div class="tw">${esc(v.word)}</div></div>`;
    if (v.cfg.mode === 'teams') h += `<div class="actbtns">${B('✔ خمّنوها', 'ok', null, 'ok big')}${B('✖ مخالفة (تكلم)', 'bad', null, 'no big')}${B('🔄 غيّر (' + v.skipsLeft + ')', 'skip', null, 'ghost big')}</div>`;
    else h += `<div class="panel"><h4>مين خمّنها؟</h4><div class="chips">${(v.guessers || []).map((c) => B(esc(c.name), 'ok', { guesser: c.id }, 'ok sm')).join('')}</div></div>
      <div class="actbtns">${B('✖ مخالفة', 'bad', null, 'no')}${B('🔄 غيّر (' + v.skipsLeft + ')', 'skip', null, 'ghost')}</div>`;
  }
  if (ph === 'turnEnd') {
    h += `<div class="panel res"><h3>${v.res === 'ok' ? '✔ تم التخمين' : v.res === 'bad' ? '✖ أُلغيت (مخالفة)' : '⏰ انتهى الوقت'}</h3><p>الكلمة: <b>${esc(v.word)}</b></p>${v.guesser ? `<p>المخمّن: ${esc(v.guesser)}</p>` : ''}</div>
      <div class="cta">${B('الدور التالي ▶', 'next', null, 'dark big')}</div>`;
  }
  return h;
};

/* ---------- على نفس الموجة ---------- */
function dialSVG(v, o = {}) {
  const cx = 200, cy = 200, R = 170;
  const pt = (p, r) => { const a = Math.PI - (p / 100) * Math.PI; return [(cx + r * Math.cos(a)).toFixed(1), (cy - r * Math.sin(a)).toFixed(1)]; };
  const wedge = (c, w, col) => {
    const a = Math.max(0, c - w), b = Math.min(100, c + w), p1 = pt(a, R), p2 = pt(b, R);
    return `<path d="M${cx} ${cy}L${p1[0]} ${p1[1]}A${R} ${R} 0 0 1 ${p2[0]} ${p2[1]}Z" fill="${col}"/>`;
  };
  let z = '';
  if (v.goal != null) z = wedge(v.goal, 14, '#ffd98a') + wedge(v.goal, 9, '#ff9f43') + wedge(v.goal, 4, '#e0483a');
  const pp = pt(v.pos, R + 6);
  const hide = o.lock ? `<circle cx="${cx}" cy="${cy}" r="0"/>` : '';
  return `<svg class="dial${o.drag ? ' drag' : ''}" ${o.drag ? 'data-drag="1"' : ''} viewBox="0 0 400 215" dir="ltr"><path d="M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}Z" fill="#f6ecda" stroke="#1a1625" stroke-width="6"/>${z}
    <path d="M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}Z" fill="none" stroke="#1a1625" stroke-width="6"/>
    <line class="ptr" x1="${cx}" y1="${cy}" x2="${pp[0]}" y2="${pp[1]}" stroke="${v.locked ? '#7b5cff' : '#1a1625'}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="${cx}" cy="${cy}" r="14" fill="#1a1625"/>${hide}
  </svg><div class="dends" dir="ltr"><span>${esc((v.ends || [])[0] || '')}</span><span>${esc((v.ends || [])[1] || '')}</span></div>`;
}
const wvClue = (v) => v.clue ? `<div class="wvclue">💬 ${esc(v.clue)}</div>` : '<div class="wvclue none">المرشد يكتب التلميح…</div>';
const wvScore = (v) => `<div class="wvscore">${[0, 1].map((i) => `<div class="card ${tcls(i)} ${v.team === i && v.phase !== 'setup' && v.phase !== 'over' ? 'turn' : ''}"><span>${esc(v.teams[i])}</span><b>${v.pts[i]}</b></div>`).join('')}<small>الهدف: ${v.cfg.target}</small></div>`;
R.host.wavelength = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('يفوز أول فريق يوصل', sel('target', v.cfg.target, [[5, 5], [7, 7], [10, 10], [15, 15], [20, 20]]))}<small>بطاقات متاحة: ${v.left}</small>
      <small>المرشد يشوف الهدف من جواله ويعطي تلميح بصوته. باقي فريقه يحرّكون المؤشر من جوالاتهم. تحتاج جوالات اللاعبين.</small></div>${teamBox()}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('الدور ' + (v.turn + 1)) + chip(esc(v.teamName), tcls(v.team))) + wvScore(v);
  if (ph === 'over') return h + `<div class="panel res"><h3>🏆 فاز ${esc(v.teams[v.winner])}</h3></div><div class="cta">${B('لعبة جديدة', 'again', null, 'dark big')}</div>`;
  if (ph === 'clue') {
    h += `<div class="panel res"><h3>المرشد: ${esc(v.hinter)}</h3><div class="chips">${(v.candidates || []).map((c) => `<button class="pl on ${c.id === v.hinterId ? 'sel' : ''}" data-a="pick" data-p='{"pid":"${c.id}"}'>${esc(c.name)}</button>`).join('')}</div></div>` + wvClue(v) + dialSVG(v, { drag: true }) +
      `<small>أنت ترى الهدف (للهوست فقط). فريق المرشد يسحب المؤشر من جوالاتهم، وتقدر تسحبه أنت.</small><div class="cta">${B('🔒 تثبيت', 'lock', null, 'dark big')}</div>`;
  }
  if (ph === 'guess') {
    h += wvClue(v) + dialSVG({ ...v, locked: true }) + `<div class="panel"><h4>الفريق الثاني يخمّن: الهدف يمين أو يسار المؤشر؟ ${v.guess ? chip(v.guess === 'R' ? 'يمين ▶' : '◀ يسار') : ''}</h4><div class="chips">${B('◀ يسار', 'guess', { side: 'L' }, 'ghost sm')}${B('يمين ▶', 'guess', { side: 'R' }, 'ghost sm')}</div></div>
      <div class="cta">${B('اكشف الهدف 🎯', 'reveal', null, 'dark big')}${B('رجوع', 'unlock', null, 'ghost sm')}</div>`;
  }
  if (ph === 'reveal') {
    const r = v.res;
    h += wvClue(v) + dialSVG({ ...v, locked: true }) + `<div class="panel res"><h3>${r.pts ? '+' + r.pts + ' لـ' + esc(v.teamName) : 'ما أصابوا الهدف'}</h3><p>${r.bonus ? '✔ الفريق الثاني خمّن الاتجاه صح (+1)' : 'الفريق الثاني ما أصاب الاتجاه'}</p></div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
  }
  return h;
};

/* سحب المؤشر باليد (جوال فريق المرشد أو الهوست) */
(function () {
  let svg = null, last = 0, timer = null;
  const posOf = (e, el) => {
    const r = el.getBoundingClientRect();
    const k = r.width / 400;
    const x = e.clientX - r.left - 200 * k, y = 200 * k - (e.clientY - r.top);
    let a = Math.atan2(y, x);
    if (a < 0) a = x < 0 ? Math.PI : 0;
    return Math.round((Math.PI - a) / Math.PI * 100);
  };
  const apply = (e) => {
    const p = posOf(e, svg);
    const ln = svg.querySelector('.ptr');
    if (ln) { const a = Math.PI - p / 100 * Math.PI; ln.setAttribute('x2', (200 + 176 * Math.cos(a)).toFixed(1)); ln.setAttribute('y2', (200 - 176 * Math.sin(a)).toFixed(1)); }
    const now = Date.now();
    if (now - last > 70) { last = now; act('setpos', { p }); } else { clearTimeout(timer); timer = setTimeout(() => act('setpos', { p }), 80); }
  };
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest && e.target.closest('.dial[data-drag]');
    if (!el) return;
    svg = el; window.__drag = true;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault(); apply(e);
  });
  document.addEventListener('pointermove', (e) => { if (svg && window.__drag) apply(e); });
  const end = () => { if (!svg) return; svg = null; window.__drag = false; clearTimeout(timer); if (window.__pend) { window.__pend = false; render(); } };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
})();

/* ---------- مين الأطرش ---------- */
const atAns = (v, tv) => `<div class="atans ${tv ? 'xl' : ''}">${(v.answers || []).map((a) => `<span>${esc(a)}</span>`).join('')}</div>`;
R.host.atrash = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('عدد الجولات', sel('rounds', v.cfg.rounds, [[3, 3], [5, 5], [7, 7], [10, 10]]))}<small>بطاقات متاحة: ${v.left}</small>
      <small>كل لاعب يجاوب من جواله باسم أحد اللاعبين. واحد عشوائي يجيه سؤال مختلف. تحتاج ٣ لاعبين على الأقل بجوالاتهم.</small></div>${playersBox()}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('جولة ' + v.round + '/' + v.rounds));
  if (ph === 'over') return h + `<div class="panel res"><h3>انتهت اللعبة 🏁</h3><p>النقاط على اليمين</p></div><div class="cta">${B('لعبة جديدة', 'again', null, 'dark big')}</div>`;
  if (v.oddName !== undefined) h += `<div class="panel"><h4>(للهوست فقط)</h4><p>السؤال الأساسي: <b>${esc(v.q || '')}</b></p><p>الأطرش: <b>${esc(v.oddName || '')}</b> — سؤاله: <b>${esc(v.odd || '')}</b></p></div>`;
  if (ph === 'answer') h += `<div class="panel res"><h3>الإجابات ${v.answered}/${v.n}</h3></div><div class="cta">${B('اكشف الإجابات الحين', 'forceReveal', null, 'ghost')}</div>`;
  if (ph === 'reveal') h += atAns(v) + `<div class="cta">${B('افتح التصويت على الأطرش ▶', 'toVote', null, 'dark big')}</div>`;
  if (ph === 'vote') h += atAns(v) + `<div class="panel res"><h3>التصويت ${v.voted}/${v.n}</h3></div><div class="cta">${B('أنهِ التصويت', 'forceVote', null, 'ghost')}</div>`;
  if (ph === 'result') h += atAns(v) + `<div class="panel res"><h3>${v.res.caught ? '🎯 انكشف الأطرش: ' : '🙉 ما انكشف: '}${esc(v.res.oddName)}</h3><p>${v.res.gains.map((g) => esc(g.name) + ' +' + g.d).join(' · ')}</p></div><div class="cta">${B(v.round >= v.rounds ? 'النتيجة النهائية ▶' : 'الجولة التالية ▶', 'next', null, 'dark big')}</div>`;
  return h;
};

/* ---------- الليل الأسود ---------- */
const bnPlayers = (v, xl) => `<div class="bnlist ${xl ? 'xl' : ''}">${v.players.map((p) => `<span class="bnp ${p.alive ? '' : 'dead'} ${p.rev ? 'rev' + p.rev : ''}">${esc(p.name)}${p.rev ? (p.rev === 'T' ? ' 🗡️' : ' 🕊️') : ''}${p.acc ? `<small>اتهامات ${p.acc}</small>` : ''}</span>`).join('')}</div>`;
const bnLast = (v) => v.last ? `<div class="panel res"><h3>${v.last.killed ? '💀 اغتيل في الليل: ' + esc(v.last.killed) : v.last.saved ? '🛡️ حاولوا الاغتيال وفشلوا! نجا أحدهم' : 'مرّ الليل بهدوء'}</h3></div>` : '';
R.host.blacknight = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('تنكشف ورقة المتّهم بعد اتهامات', sel('reveal', v.cfg.reveal, [[1, 1], [2, 2], [3, 3], [4, 4]]))}
      <small>خونة تقريباً واحد لكل ٤ لاعبين، مع حارس (٥+) ومحقق (٦+). تحتاج ٤ لاعبين بجوالاتهم.</small></div>${playersBox()}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('الليلة ' + v.night) + chip('أحياء ' + v.aliveN));
  if (v.roles) h += `<div class="panel"><h4>الأدوار (للهوست فقط)</h4><div class="chips">${(v.roles || []).map((r) => `<span class="pl on ${r.alive ? '' : 'dead'}">${esc(r.name)}: ${r.role}</span>`).join('')}</div></div>`;
  if (ph === 'over') return h + `<div class="panel res"><h3>${v.result.winner === 'peace' ? '🕊️ فاز المسالمون' : '🗡️ فاز الخونة'}</h3></div><div class="cta">${B('لعبة جديدة', 'again', null, 'dark big')}</div>`;
  h += bnPlayers(v);
  if (ph === 'roles') h += `<div class="panel res"><h3>كل لاعب يشوف دوره على جواله 🤫</h3></div><div class="cta">${B('ابدأ الليل 🌙', 'toNight', null, 'dark big')}</div>`;
  if (ph === 'night') h += `<div class="panel res"><h3>🌙 الليل: الكل يغمض عيونه</h3><p>الخونة اختاروا ${v.nightN.traitor} · الحارس ${v.nightN.guard ? '✔' : '…'} · المحقق ${v.nightN.detective ? '✔' : '…'}</p></div><div class="cta">${B('أنهِ الليل الحين', 'endNight', null, 'ghost')}</div>`;
  if (ph === 'day') h += bnLast(v) + `<div class="panel res"><h3>☀️ النهار: ناقشوا وأطلقوا الاتهامات</h3><p>اتهامات وصلت: ${v.accN}</p></div><div class="cta">${B('افتح التصويت ▶', 'openVote', null, 'dark big')}</div>`;
  if (ph === 'vote') h += (v.flipped.length ? `<div class="panel res"><h3>🃏 انكشفت أوراق محاكمة: ${v.flipped.map(esc).join('، ')}</h3></div>` : '') + `<div class="panel res"><h3>التصويت ${v.voted}/${v.aliveN}</h3></div><div class="cta">${B('أنهِ التصويت', 'closeVote', null, 'ghost')}</div>`;
  if (ph === 'voteRes') h += `<div class="panel res"><h3>${v.vres.out ? 'أُقصي: ' + esc(v.vres.out) + (v.vres.side === 'T' ? ' 🗡️ كان خائن!' : ' 🕊️ كان مسالم') : 'تعادل، ما أُقصي أحد'}</h3></div><div class="cta">${B('الليلة التالية 🌙', 'next', null, 'dark big')}</div>`;
  return h;
};

/* ---------- أحلى كذبة ---------- */
const fbQ = (q, xl) => `<div class="fbq ${xl ? 'xl' : ''}">${esc(q || '').replace('___', '<span style="color:#d6304a">▢▢▢</span>')}</div>`;
const fbRes = (v, xl) => `<div>${v.res.map((r) => `<div class="fbrow ${r.truth ? 'truth' : ''} ${xl ? 'xl' : ''}"><b>${r.truth ? '✅ ' : ''}${esc(r.text)}</b><small>${r.truth ? 'الجواب الصح' : 'ألّفها: ' + esc(r.by.join('، '))}${r.voters.length ? ' · اختارها: ' + esc(r.voters.join('، ')) : ''}</small></div>`).join('')}<p>${v.gains.map((g) => esc(g.name) + ' +' + g.d).join(' · ')}</p></div>`;
R.host.fibs = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('عدد الجولات', sel('rounds', v.cfg.rounds, [[3, 3], [5, 5], [7, 7], [10, 10]]))}<small>بطاقات متاحة: ${v.left}</small>
      <small>جملة ناقصة كلمة، كل لاعب يكتب جواب كاذب مقنع. بعدين الكل يختار الجواب الصح. +٢ لمن يصيب، و+١ لكل صوت ينخدع بكذبتك.</small></div>${playersBox()}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('جولة ' + v.round + '/' + v.rounds));
  if (ph === 'over') return h + `<div class="panel res"><h3>انتهت اللعبة 🏁</h3></div><div class="cta">${B('لعبة جديدة', 'again', null, 'dark big')}</div>`;
  h += fbQ(v.q) + (v.truth !== undefined ? `<small>الجواب الصح (للهوست فقط): <b>${esc(v.truth)}</b></small>` : '');
  if (ph === 'write') h += `<div class="panel res"><h3>كتبوا ${v.written}/${v.n}</h3></div><div class="cta">${B('كفاية، ابدأ الاختيار', 'forcePick', null, 'ghost')}</div>`;
  if (ph === 'pick') h += `<div class="panel res"><h3>اختاروا ${v.picked}/${v.n}</h3></div><div class="cta">${B('اكشف الحين', 'forceReveal', null, 'ghost')}</div>`;
  if (ph === 'reveal') h += fbRes(v) + `<div class="cta">${B(v.round >= v.rounds ? 'النتيجة النهائية ▶' : 'الجولة التالية ▶', 'next', null, 'dark big')}</div>`;
  return h;
};

/* ---------- وش القصة؟ ---------- */
const stRes = (v, xl) => `<div>${v.res.list.map((r) => `<div class="strow ${r.top ? 'top' : ''} ${xl ? 'xl' : ''}"><b>${esc(r.text)}</b><small>${esc(r.by)} · ${r.votes} صوت${r.top ? ' · أفضل إجابة' : ''}</small></div>`).join('')}<p>${v.res.caught ? 'خمّنوا الكاتب: ' + esc(v.res.guessers.join('، ')) : 'ما أحد عرف الكاتب، ' + esc(v.res.top) + ' ياخذ نقاط التمويه'}</p><p>${v.res.gains.map((g) => esc(g.name) + ' +' + g.d).join(' · ')}</p></div>`;
R.host.story = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    return ghead('', false) + `<div class="panel">${frow('عدد الجولات', sel('rounds', v.cfg.rounds, [[3, 3], [5, 5], [7, 7], [10, 10]]))}<small>بطاقات متاحة: ${v.left}</small>
      <small>سؤال مفتوح، الكل يكتب إجابته سراً. تنعرض بدون أسماء ويصوتون على أضحكها (+١ لكل صوت). بعدها يخمّنون مين كتب أفضل إجابة (+١ للمصيب، وإذا ما أحد عرف الكاتب ياخذ +٢).</small></div>${playersBox()}<div class="cta">${B('ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('جولة ' + v.round + '/' + v.rounds));
  if (ph === 'over') return h + `<div class="panel res"><h3>انتهت اللعبة</h3></div><div class="cta">${B('لعبة جديدة', 'again', null, 'dark big')}</div>`;
  h += `<div class="stq">${esc(v.q)}</div>`;
  if (ph === 'write') h += `<div class="panel res"><h3>كتبوا ${v.written}/${v.n}</h3></div><div class="cta">${B('كفاية، ابدأ التصويت', 'forceVote', null, 'ghost')}</div>`;
  if (ph === 'vote') h += `<div class="panel res"><h3>التصويت ${v.voted}/${v.n}</h3></div><div class="cta">${B('أنهِ التصويت', 'forceGuess', null, 'ghost')}</div>`;
  if (ph === 'guess') h += `<div class="stq">${esc(v.topText)}</div><div class="panel res"><h3>التخمين ${v.guessed}/${v.n - 1}</h3>${v.topBy ? `<p>الكاتب (للهوست فقط): ${esc(v.topBy)}</p>` : ''}</div><div class="cta">${B('اكشف الحين', 'forceReveal', null, 'ghost')}</div>`;
  if (ph === 'reveal') h += stRes(v) + `<div class="cta">${B(v.round >= v.rounds ? 'النتيجة النهائية ▶' : 'الجولة التالية ▶', 'next', null, 'dark big')}</div>`;
  return h;
};
