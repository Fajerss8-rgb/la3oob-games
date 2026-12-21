/* واجهات الهوست: سين جيم وفوازير */
const LIFE_NAME = { fifty: 'خيارين', double: 'دبل النقاط', call: 'اتصال بصديق', pass: 'تحويل السؤال', twice: 'جوابين' };
const LIFE_IC = { fifty: '✂️', double: '✖️2', call: '📞', pass: '↪️', twice: '🔁' };

function sjBoard(v, host) {
  const cols = v.cols || [];
  const by = {};
  v.board.forEach((c) => { (by[c.cat] = by[c.cat] || []).push(c); });
  return `<div class="sjgrid" style="--n:${cols.length}">${cols.map((col) => {
    const cells = (by[col.id] || []).sort((a, b) => a.l - b.l || a.k - b.k);
    return `<div class="sjcol"><div class="sjhead">${col.icon}<span>${esc(col.name)}</span></div>${cells.map((c) => {
      const cls = c.done ? 'done ' + (c.res === 't0' ? 'tm0' : c.res === 't1' ? 'tm1' : 'x') : '';
      return host && !c.done && v.phase === 'board'
        ? `<button class="sjcell" data-a="open" data-p='{"k":${c.k}}'>${c.l}</button>`
        : `<div class="sjcell ${cls}">${c.done ? '' : c.l}</div>`;
    }).join('')}</div>`;
  }).join('')}</div>`;
}
function lifeRow(v, team, host, active) {
  return `<div class="lifes ${tcls(team)}"><b>${esc(v.teams[team])}</b>${Object.keys(LIFE_NAME).map((k) => {
    const used = v.life[team][k];
    const can = host && active && !used && v.phase === 'question' && v.cur && !v.cur.revealed && v.cur.team === team;
    return can ? `<button class="life" data-a="life" data-p='{"k":"${k}"}' title="${LIFE_NAME[k]}">${LIFE_IC[k]} ${LIFE_NAME[k]}</button>`
      : `<span class="life ${used ? 'used' : ''}" title="${LIFE_NAME[k]}">${LIFE_IC[k]} ${LIFE_NAME[k]}</span>`;
  }).join('')}</div>`;
}

R.host.sinjim = (v) => {
  const ph = v.phase;
  if (ph === 'setup' || ph === 'over') {
    const on = new Set(v.cfg.cats);
    const chips = v.cats.map((c) => { const n = new Set(on); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return `<button class="cat ${on.has(c.id) ? 'on' : ''}" data-a="cfg" data-p="${attr({ cats: [...n] })}">${c.icon} ${c.name} <small>${c.left}/${c.n}</small></button>`; }).join('');
    const rnd = v.cats.map((c) => c.id).sort(() => Math.random() - 0.5).slice(0, 6);
    return ghead('', false) + (ph === 'over' ? `<div class="panel res"><h3>${v.winner ? '🏆 فاز ' + esc(v.winner) : 'تعادل'}</h3></div>` : '') +
      `<div class="panel"><h4>الفريقان</h4><div class="teamnames">${[0, 1].map((i) => `<div class="tn ${tcls(i)}"><input id="st${i}" value="${esc(v.teams[i])}" maxlength="20"></div>`).join('')}</div>
      ${B('حفظ الأسماء', 'cfg', null, 'ghost sm', 'data-in="t0:st0,t1:st1"')}</div>
      <div class="panel"><h4>فئات اللوحة (حتى ٨)</h4><div class="cats">${chips}</div>
      <div class="rowbtns">${B('🎲 ٦ عشوائية', 'cfg', { cats: rnd }, 'ghost sm')}</div>
      ${frow('أسئلة لكل مستوى', sel('perLevel', v.cfg.perLevel, [[1, 1], [2, 2], [3, 3]]))}
      ${frow('وقت السؤال', sel('qsecs', v.cfg.qsecs, SECS([20, 30, 45, 60, 90])))}</div>
      <div class="cta">${B(ph === 'over' ? 'جولة جديدة ▶' : 'ابدأ ▶', 'start', null, 'dark big')}</div>`;
  }
  let h = ghead(chip('جولة ' + v.round));
  h += lifeRow(v, 0, true, v.cur && v.cur.team === 0) + lifeRow(v, 1, true, v.cur && v.cur.team === 1);
  if (ph === 'board') {
    h += `<div class="turnrow">الدور على: ${[0, 1].map((i) => `<button class="pl on ${v.turn === i ? 'sel ' + tcls(i) : ''}" data-a="setTurn" data-p='{"team":${i}}'>${esc(v.teams[i])}</button>`).join('')}</div>` + sjBoard(v, true);
    return h;
  }
  const c = v.cur;
  h += `<div class="chips">${chip(esc(c.cat))}${chip(c.l + (c.double ? ' ×٢' : ''))}${chip('يجاوب: ' + esc(v.teams[c.team]), tcls(c.team))}${c.tries > 1 ? chip('محاولتان') : ''}${c.wrongOnce ? chip('المحاولة الثانية') : ''}</div>`;
  if (ph === 'question') h += timer();
  h += `<div class="qbox"><div class="qt">${esc(c.q)}</div>${c.opts ? `<div class="opts">${c.opts.map((o, i) => `<div class="opt">${'أبجد'[i]} ${esc(o)}</div>`).join('')}</div>` : ''}</div>
    <div class="panel ans"><div class="lbl">الإجابة (للهوست)</div><div class="big">${esc(c.a)}${c.u ? ' ' + esc(c.u) : ''}</div>${c.tol ? `<small>يُقبل فرق ±${c.tol}</small>` : ''}</div>`;
  if (c.callEnd) h += `<div class="panel res">📞 اتصال بصديق: <b class="cd" data-end="${c.callEnd}">--:--</b> ${B('إنهاء', 'endCall', null, 'ghost sm')}</div>`;
  if (ph === 'question') {
    h += `<div class="actbtns">${!c.revealed ? B('👁 اكشف الإجابة', 'reveal', null, 'ghost') : ''}${B('✔ صح', 'right', null, 'ok')}${B('✖ خطأ', 'wrong', null, 'no')}</div>`;
  } else {
    h += `<div class="panel res"><h3>${c.result === 'right' ? '✔ إجابة صحيحة +' + c.gain : '✖ إجابة خاطئة'}</h3></div><div class="cta">${B('رجوع للوحة ▶', 'back', null, 'dark big')}</div>`;
  }
  return h;
};

/* ---------- فوازير ---------- */
function nextSegLabel(v) {
  const i = v.order.findIndex((x) => x.k === v.seg);
  const n = v.order.slice(i + 1).find((x) => x.on);
  return n ? 'الفقرة التالية: ' + n.name : 'النتيجة النهائية 🏆';
}
R.host.fawazeer = (v) => {
  const ph = v.phase;
  if (ph === 'setup') {
    const n = v.parts.length;
    const setcfg = (k, label, opts) => frow(label, sel(k, v.cfg[k], opts));
    const nums = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [a + i, a + i]);
    return ghead('', false) + `<div class="panel"><h4>المشاركون (الهوست يدخل الأسماء)</h4>
      <form class="inl" data-a="addPart" data-in="name:fpn" data-clear="fpn"><input id="fpn" maxlength="18" placeholder="اسم المشارك" autocomplete="off"><button class="btn dark sm">إضافة</button></form>
      <div class="chips">${v.parts.map((p) => `<span class="pl on">${esc(p.name)} <button class="x" data-a="delPart" data-p='{"id":"${p.id}"}'>✕</button></span>`).join('') || '<small>أضف مشاركَين على الأقل</small>'}</div></div>
      <div class="panel"><h4>الفقرات (العدد يتحدث تلقائياً حسب المشاركين: ${n})</h4>
      ${v.order.map((o) => `<div class="segrow"><label class="chk"><input type="checkbox" data-chg="cfg" data-key="on" data-p='{"seg":"${o.k}"}' ${o.on ? 'checked' : ''}> ${o.name}</label><span class="pill">${v.counts[o.k]} ${o.k === 'qa' || o.k === 'five' ? 'سؤال' : 'جولة'}</span><small>${v.left[o.k]}/${v.have[o.k]}</small></div>`).join('')}</div>
      <div class="panel"><h4>إعدادات</h4>${setcfg('mindRounds', 'جولات اللي ببالي ببالك', nums(1, 8))}${setcfg('thirtyRounds', 'جولات تحدي الثلاثين', nums(1, 8))}
      ${setcfg('lettersRounds', 'جولات تحدي الحروف', nums(1, 15))}${setcfg('wordPts', 'نقاط من يجيب الكلمة', nums(0, 10))}${setcfg('imagesRounds', 'جولات تحدي الصور', nums(1, 15))}
      ${setcfg('lead', 'أفضلية المتصدر في الحروف', nums(0, 5))}</div>
      <div class="cta">${B('ابدأ الفوازير ▶', 'begin', null, 'dark big')}</div>`;
  }
  if (ph === 'final') {
    return ghead('', false) + `<div class="winbox"><div class="small">الفائز الغير متوّج</div><div class="mid">فوازير</div><div class="tiny">بو عمر</div>
      <div class="crown">👑</div><div class="wname">${v.winners.map(esc).join(' و ')}</div></div>
      <div class="panel">${v.final.map((s, i) => `<div class="srow"><span>${i + 1}. ${esc(s.name)}</span><b>${s.pts}</b></div>`).join('')}</div>
      <div class="cta">${B('لعبة جديدة بنفس المشاركين', 'restart', null, 'dark big')}</div>`;
  }
  const s = v.s;
  let h = ghead(chip(v.segName) + chip(Math.min(s.idx + 1, s.total) + '/' + s.total));
  if (v.notice) h += `<div class="panel res">${esc(v.notice)}</div>`;
  const seg = v.seg;
  if (s.step === 'done') return h + `<div class="panel res"><h3>انتهت الفقرة ✔</h3></div><div class="cta">${B(nextSegLabel(v) + ' ▶', 'advance', null, 'dark big')}</div>`;
  if (s.step === 'empty') return h + `<div class="panel res"><h3>خلص مخزون هذه الفقرة في الغرفة</h3></div><div class="cta">${B('تخطي الفقرة', 'advance', null, 'dark big')}</div>`;
  const who = s.who ? `<div class="chips">${chip('دور: ' + esc(s.who), 'sel')}</div>` : '';
  if (seg === 'qa') {
    h += who + `<div class="qbox"><div class="qt">${esc(s.q)}</div></div><div class="panel ans"><div class="lbl">الإجابة</div><div class="big">${esc(s.a)}</div></div>`;
    h += s.step === 'ask' ? `<div class="actbtns">${B('✔ صح', 'ok', null, 'ok big')}${B('✖ خطأ', 'bad', null, 'no big')}</div>` : `<div class="panel res"><h3>${s.res === 'ok' ? '✔ صح' : '✖ خطأ'}</h3></div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
  }
  if (seg === 'five') {
    h += who + `<div class="qbox"><div class="qt">${esc(s.q)}</div></div>`;
    if (s.step === 'ask') h += `<div class="cta">${B('⏱ ابدأ ٥ ثواني', 'startFive', null, 'dark big')}</div>`;
    if (s.step === 'timer') h += timer(true);
    if (s.step === 'timer' || s.step === 'timeup' || s.step === 'ask') h += `<div class="actbtns">${B('✔ ذكر ٣', 'ok', null, 'ok big')}${B('✖ ما قدر', 'bad', null, 'no big')}</div>`;
    if (s.step === 'reveal') h += `<div class="panel res"><h3>${s.res === 'ok' ? '✔ نجح' : '✖ لم ينجح'}</h3></div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
  }
  if (seg === 'mind') {
    h += `<div class="qbox"><div class="qt">${esc(s.q)}</div></div><div class="panel ans"><div class="lbl">اختيار النظام (سرّي)</div><div class="big">${esc(s.secret)}</div></div>`;
    if (s.step === 'pick') {
      h += `<div class="panel"><h4>سجّل اختيار كل مشارك</h4>${v.parts.map((p) => `<div class="pickrow"><b>${esc(p.name)}</b><div class="chips">${s.o.map((o, i) => `<button class="pl ${s.picksIdx && s.picksIdx[p.id] === i ? 'sel on' : ''}" data-a="setPick" data-p='{"pid":"${p.id}","i":${i}}'>${esc(o)}</button>`).join('')}</div></div>`).join('')}</div>
        <div class="cta">${B('كشف النتيجة', 'revealMind', null, 'dark big')}</div>`;
    } else {
      h += `<div class="panel res"><h3>اختيار النظام: ${esc(s.secret)}</h3>${s.picks.map((p) => `<div>${esc(p.name)}: ${esc(p.pick)} ← <b>${p.pts}</b></div>`).join('')}</div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
    }
  }
  if (seg === 'thirty') {
    h += `<div class="qbox"><div class="qt">${esc(s.q)}</div></div>`;
    if (s.step === 'bid') {
      h += `<div class="panel"><h4>المزايدة (فعّل مزايدة المشارك بكتابة رقمه)</h4>${v.parts.map((p) => `<form class="inl bidrow" data-a="setBid" data-p='{"pid":"${p.id}"}' data-in="n:bid${p.id}"><b>${esc(p.name)}</b><input id="bid${p.id}" type="text" data-num inputmode="numeric" pattern="[0-9]*" data-no-keep="1" placeholder="—"><button class="btn ghost sm">سجّل</button></form>`).join('')}
        <div class="chips">${s.bids.map((b) => chip(esc(b.name) + ': ' + b.n)).join('')}</div></div><div class="cta">${B('⏱ ابدأ ٣٠ ثانية', 'startThirty', null, 'dark big')}</div>`;
    } else if (s.step === 'reveal') {
      h += `<div class="panel res"><h3>${s.ok ? '✔ نجح ' + esc(s.bidder) + ' +' + s.gain : '✖ فشل ' + esc(s.bidder)}</h3><p>المزايدة ${s.bid} · العدد ${s.count}</p></div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
    } else {
      h += `<div class="panel res"><h3>${esc(s.bidder)} زايد على ${s.bid}</h3></div>` + (s.step === 'timer' ? timer(true) : '<div class="panel res">⏰ انتهى الوقت</div>') +
        `<form class="panel inl" data-a="finishThirty" data-in="count:cnt"><input id="cnt" type="text" data-num inputmode="numeric" pattern="[0-9]*" placeholder="كم أجاب صح؟" data-no-keep="1"><button class="btn dark">اعتماد</button></form>`;
    }
  }
  if (seg === 'letters') {
    h += `<div class="letters slots">${s.slots.map((l, i) => `<span class="${l ? '' : 'q'} ${s.step === 'play' && i === s.ptr ? 'cur' : ''}">${l ? esc(l) : '؟'}</span>`).join('')}</div>
      <div class="panel ans"><div class="lbl">الكلمة (للهوست فقط)</div><div class="big">${esc(s.word)}</div></div>`;
    if (s.step === 'play') {
      const first = S.bell.on && S.bell.order[0] ? S.bell.order[0].name : null;
      h += `<div class="lhint">اسأل: جوابه بحرف <b>${esc(s.hint)}</b></div>
        <div class="qbox"><div class="qt">${esc(s.q)}</div></div>
        <div class="panel ans"><div class="lbl">الإجابة</div><div class="big">${esc(s.a)}</div></div>
        ${timer(true)}${s.timeUp ? '<div class="panel res"><h3>⏰ انتهت العشر ثواني</h3></div>' : ''}
        <div class="panel"><h4>من جاوب صح؟ (+${v.cfg.letterPts}) ${first ? `<small>🔔 الأول: ${esc(first)}</small>` : ''}</h4><div class="chips">${v.parts.map((p) => B(esc(p.name), 'award', { pid: p.id }, 'ok sm ' + (first === p.name ? 'hl' : ''))).join('')}</div>
        <div class="rowbtns">${B('ما أحد جاوب — غيّر السؤال', 'noOne', null, 'ghost sm')}${S.bell.on ? B('🔔 إعادة الجرس', 'bellCtl', { op: 'reset' }, 'ghost sm') : B('🔔 تفعيل الجرس (١٠ ثواني)', 'bellCtl', { op: 'on' }, 'ghost sm')}</div></div>
        <div class="panel"><h4>قال الكلمة صح؟ (+${v.cfg.wordPts} وتنتهي الجولة)</h4><div class="chips">${v.parts.map((p) => B(esc(p.name), 'formWord', { pid: p.id }, 'ghost sm')).join('')}</div></div>`;
    } else if (s.step === 'reveal') {
      h += `<div class="panel res"><h3>الكلمة: ${esc(s.word)}</h3><p>${s.formedName ? '🏆 ' + esc(s.formedName) + ' +' + s.bonus : ''}</p></div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
    }
    if (s.log.length) h += `<div class="panel"><h4>الإجابات الصحيحة</h4>${s.log.slice().reverse().map((x) => `<div class="srow"><span>${esc(x.l)} — ${esc(x.a)}</span><b>${esc(x.who)} +${x.gain}</b></div>`).join('')}</div>`;
  }
  if (seg === 'images') {
    h += `<div class="emojis">${s.e.map((e) => `<span>${e}</span>`).join('<i>+</i>')}</div><div class="panel ans"><div class="lbl">الإجابة (للهوست)</div><div class="big">${esc(s.a)}</div><small>${(s.p || []).map(esc).join(' + ')}</small></div>`;
    if (s.step === 'play') {
      const first = S.bell.on && S.bell.order[0] ? S.bell.order[0].name : null;
      h += `<div class="panel"><h4>من جاوب صح؟ ${first ? `<small>🔔 الأول: ${esc(first)}</small>` : ''}</h4><div class="chips">${v.parts.map((p) => B(esc(p.name), 'award', { pid: p.id }, 'ok sm ' + (first === p.name ? 'hl' : ''))).join('')}</div>
        <div class="rowbtns">${B('ما أحد جاوب', 'noOne', null, 'ghost sm')}${S.bell.on ? B('🔔 إعادة الجرس', 'bellCtl', { op: 'reset' }, 'ghost sm') : B('🔔 تفعيل الجرس', 'bellCtl', { op: 'on' }, 'ghost sm')}</div></div>`;
    } else {
      h += `<div class="panel res"><h3>${s.awardName ? '✔ ' + esc(s.awardName) + ' +' + s.gain : 'ما أحد جاوب'}</h3><p>الإجابة: <b>${esc(s.a)}</b></p></div><div class="cta">${B('التالي ▶', 'next', null, 'dark big')}</div>`;
    }
  }
  const lockSeg = seg === 'letters' && s.step === 'play';
  h += `<div class="rowbtns sm">${lockSeg ? '' : B('تخطي الفقرة', 'advance', null, 'ghost sm', 'data-confirm="تخطي بقية هذه الفقرة؟"')}${B('إنهاء وعرض النتيجة', 'finishNow', null, 'ghost sm', 'data-confirm="إنهاء اللعبة وعرض الفائز؟"')}</div>`;
  return h;
};
