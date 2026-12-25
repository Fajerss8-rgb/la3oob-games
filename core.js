/* لعّوب — النواة: الاتصال، المزامنة، الجرس، والشاشات العامة */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attr = (o) => esc(JSON.stringify(o));
const R = { host: {}, screen: {}, player: {} };
let ws, S = null, offset = 0, role = 'player', joinErr = '', conn = false;
let lastBell = 0;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};

const GAMES = [
  { id: 'outsider', name: 'برا السالفة', desc: 'الكل يعرف السالفة إلا واحد. اكشفوه قبل يعرفها.', tags: ['٣ لاعبين وأكثر', 'تصويت'], cls: 'y', ic: 'bubble' },
  { id: 'top10', name: 'توب ١٠', desc: 'خمّنوا القائمة. كل ما كانت الإجابة أصعب، نقاطها أكثر.', tags: ['فرق أو فردي', 'سرعة'], cls: 't', ic: 'podium' },
  { id: 'mafia', name: 'المافيا', desc: 'الليل يمر بالجولات، والنقاش بصوت عالي. مين القاتل؟', tags: ['٥ لاعبين وأكثر', 'أدوار سرية'], cls: 'd', ic: 'hat' },
  { id: 'taboo', name: 'قول بس لا تقول', desc: 'وصّف الكلمة لفريقك بدون الكلمات الممنوعة، والوقت يجري.', tags: ['فريقين', 'مؤقت'], cls: 'p', ic: 'ban' },
  { id: 'charades', name: 'ولا كلمة', desc: 'مثّل اللي على جوالك وفريقك يخمّن، بس ولا كلمة!', tags: ['فرق أو فردي', 'تمثيل'], cls: 'o', ic: 'mute' },
  { id: 'sinjim', name: 'سين جيم', desc: 'لوحة فئات ونقاط ووسائل مساعدة. فريقين يتنافسون.', tags: ['فريقين', 'الهوست يدير'], cls: 'k', ic: 'grid' },
  { id: 'fawazeer', name: 'فوازير', desc: 'ست فقرات متنوعة، والهوست يدخل أسماء المشاركين.', tags: ['الهوست يدير', '٦ فقرات'], cls: 'b', ic: 'star' },
  { id: 'wavelength', name: 'على نفس الموجة', desc: 'المرشد يشوف الهدف المخفي، وفريقه يوجّه المؤشر لنفس الموجة.', tags: ['فريقين', 'جوالات'], cls: 'g', ic: 'dial' },
  { id: 'atrash', name: 'مين الأطرش', desc: 'الكل يجاوب نفس السؤال إلا واحد جاه سؤال ثاني. اكشفوا الأطرش من إجابته!', tags: ['٣ لاعبين وأكثر', 'جوالات'], cls: 'r', ic: 'ear' },
  { id: 'blacknight', name: 'الليل الأسود', desc: 'مسالمون وخونة: اغتيال بالليل، اتهامات وكشف أوراق بالنهار، وتصويت للإقصاء.', tags: ['٤ لاعبين وأكثر', 'أدوار سرية'], cls: 'n', ic: 'moon' },
  { id: 'fibs', name: 'أحلى كذبة', desc: 'حقيقة ناقصة كلمة: ألّف جواب كاذب يخدع الباقين، واكشف الجواب الصح.', tags: ['٣ لاعبين وأكثر', 'جوالات'], cls: 'f', ic: 'mask' },
  { id: 'story', name: 'وش القصة؟', desc: 'سؤال مضحك والكل يكتب إجابته سراً، تصوّتون على أضحكها وتخمّنون مين كتبها.', tags: ['٣ لاعبين وأكثر', 'جوالات'], cls: 's', ic: 'bubble' },
];
const gmeta = (id) => GAMES.find((g) => g.id === id) || {};

/* أيقونات بخط أسود سميك */
const IC = {
  bubble: '<svg viewBox="0 0 120 90"><path d="M10 12h66a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H44l-16 14V54H10a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z" fill="#fff" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/><circle cx="26" cy="33" r="5" fill="#1a1625"/><circle cx="43" cy="33" r="5" fill="#1a1625"/><circle cx="60" cy="33" r="5" fill="#1a1625"/><rect x="74" y="40" width="40" height="34" rx="8" fill="#e0483a" stroke="#1a1625" stroke-width="5"/><text x="94" y="66" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" font-family="sans-serif">؟</text></svg>',
  podium: '<svg viewBox="0 0 120 90"><rect x="42" y="14" width="36" height="66" rx="6" fill="#ff5a36" stroke="#1a1625" stroke-width="5"/><rect x="80" y="36" width="32" height="44" rx="6" fill="#ffc43d" stroke="#1a1625" stroke-width="5"/><rect x="6" y="46" width="32" height="34" rx="6" fill="#fff" stroke="#1a1625" stroke-width="5"/><text x="60" y="52" text-anchor="middle" font-size="26" font-weight="800" fill="#fff" font-family="sans-serif">1</text><text x="96" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="#1a1625" font-family="sans-serif">2</text><text x="22" y="68" text-anchor="middle" font-size="22" font-weight="800" fill="#1a1625" font-family="sans-serif">3</text></svg>',
  hat: '<svg viewBox="0 0 120 90"><ellipse cx="58" cy="64" rx="50" ry="14" fill="#e0344a" stroke="#f6ecda" stroke-width="4"/><path d="M26 62c2-26 8-38 24-38 10 0 14 6 22 6 8 0 10 8 14 32z" fill="#0d0b12" stroke="#f6ecda" stroke-width="4" stroke-linejoin="round"/><path d="M104 10a14 14 0 1 0 6 22 11 11 0 1 1-6-22z" fill="#ffc43d"/></svg>',
  ban: '<svg viewBox="0 0 120 90"><path d="M8 10h66a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H44l-16 14V52H8a8 8 0 0 1-8-8V18a8 8 0 0 1 8-8z" fill="#fff" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/><circle cx="22" cy="31" r="5" fill="#1a1625"/><circle cx="40" cy="31" r="5" fill="#1a1625"/><circle cx="90" cy="56" r="22" fill="#ff4d6d" stroke="#1a1625" stroke-width="5"/><rect x="76" y="52" width="28" height="9" rx="3" fill="#fff"/></svg>',
  mute: '<svg viewBox="0 0 120 90"><circle cx="48" cy="48" r="34" fill="#fff" stroke="#1a1625" stroke-width="5"/><path d="M32 42q6-6 12 0M54 42q6-6 12 0" fill="none" stroke="#1a1625" stroke-width="4" stroke-linecap="round"/><rect x="42" y="52" width="12" height="24" rx="6" fill="#ffc43d" stroke="#1a1625" stroke-width="4"/><rect x="84" y="8" width="30" height="24" rx="6" fill="#d6304a" stroke="#1a1625" stroke-width="4"/><path d="M93 15l12 10M105 15l-12 10" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>',
  grid: '<svg viewBox="0 0 120 90"><rect x="8" y="8" width="104" height="74" rx="10" fill="#fff" stroke="#1a1625" stroke-width="5"/><path d="M8 34h104M43 8v74M78 8v74" stroke="#1a1625" stroke-width="4"/><text x="26" y="62" text-anchor="middle" font-size="15" font-weight="800" fill="#d6304a" font-family="sans-serif">٢٠٠</text><text x="60" y="62" text-anchor="middle" font-size="15" font-weight="800" fill="#d6304a" font-family="sans-serif">٤٠٠</text><text x="95" y="62" text-anchor="middle" font-size="15" font-weight="800" fill="#d6304a" font-family="sans-serif">٦٠٠</text></svg>',
  dial: '<svg viewBox="0 0 120 90"><path d="M10 78a50 50 0 0 1 100 0z" fill="#fff" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/><path d="M60 78L36 38a50 50 0 0 1 24-14z" fill="#ffc43d" stroke="#1a1625" stroke-width="3"/><path d="M60 78L88 22" stroke="#d6304a" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="78" r="7" fill="#1a1625"/></svg>',
  ear: '<svg viewBox="0 0 120 90"><path d="M44 80c-14 0-22-10-22-24 0-26 14-44 36-44 18 0 30 12 30 28 0 14-10 18-14 26-4 8-8 14-30 14z" fill="#fff" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/><path d="M52 34c6-6 18-4 18 6 0 8-10 8-10 18" fill="none" stroke="#1a1625" stroke-width="5" stroke-linecap="round"/><circle cx="56" cy="68" r="4" fill="#1a1625"/><text x="100" y="30" font-size="26" font-weight="800" fill="#e0483a" font-family="sans-serif">؟</text></svg>',
  moon: '<svg viewBox="0 0 120 90"><rect x="4" y="4" width="112" height="82" rx="14" fill="#2b2d5b"/><path d="M70 14a32 32 0 1 0 22 52 26 26 0 1 1-22-52z" fill="#ffc43d" stroke="#f6ecda" stroke-width="3"/><path d="M24 70l8-14 8 14z" fill="#e0344a"/><circle cx="96" cy="24" r="3" fill="#f6ecda"/><circle cx="84" cy="40" r="2" fill="#f6ecda"/></svg>',
  mask: '<svg viewBox="0 0 120 90"><path d="M14 22c20-10 72-10 92 0 0 36-14 60-46 62C28 82 14 58 14 22z" fill="#fff" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/><path d="M32 38c6-6 16-6 22 0M66 38c6-6 16-6 22 0" fill="none" stroke="#1a1625" stroke-width="5" stroke-linecap="round"/><path d="M38 62c12 10 32 10 44 0" fill="none" stroke="#e0344a" stroke-width="5" stroke-linecap="round"/></svg>',
  bubble: '<svg viewBox="0 0 120 90"><path d="M16 12h88a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H56L32 82V64H16a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z" fill="#fff" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/><path d="M30 30h60M30 46h38" stroke="#1a1625" stroke-width="6" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 120 90"><path d="M60 6l14 28 31 4-22 22 5 31-28-15-28 15 5-31L15 38l31-4z" fill="#ffc43d" stroke="#1a1625" stroke-width="5" stroke-linejoin="round"/></svg>',
};

/* ===== أدوات ===== */
function B(label, a, p, cls = '', extra = '') {
  return `<button class="btn ${cls}" data-a="${a}" ${p ? `data-p="${attr(p)}"` : ''} ${extra}>${label}</button>`;
}
function chip(t, cls = '') { return `<span class="pill ${cls}">${t}</span>`; }
const tcls = (t) => (t === 0 || t === 1 ? 'tm' + t : '');
function nowS() { return Date.now() + offset; }
function fmt(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
}
function timer(big) {
  const g = S.game;
  if (!g || !g.timerEnd) return '';
  return `<div class="timer ${big ? 'big' : ''}"><span class="tm" data-end="${g.timerEnd}" data-total="${g.timerTotal}">--:--</span><i class="bar"><b></b></i></div>`;
}
function tick() {
  document.querySelectorAll('.bellov[data-at]').forEach((el) => {
    el.classList.toggle('mini', nowS() - +el.dataset.at > 5000);
  });
  document.querySelectorAll('.tm[data-end]').forEach((el) => {
    const left = (+el.dataset.end - nowS()) / 1000;
    el.textContent = fmt(left);
    el.parentElement.classList.toggle('low', left <= 10);
    const b = el.parentElement.querySelector('.bar b');
    if (b) b.style.width = Math.max(0, Math.min(100, (left / (+el.dataset.total || 1)) * 100)) + '%';
  });
  document.querySelectorAll('.cd[data-end]').forEach((el) => {
    el.textContent = fmt((+el.dataset.end - nowS()) / 1000);
  });
}
setInterval(tick, 250);
function toast(m) {
  const t = $('#toast');
  t.textContent = m; t.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2600);
}
function sortedScores() { return [...(S.scores || [])].sort((a, b) => b.pts - a.pts); }

/* ===== الصوت ===== */
let ac = null, audioOk = false;
function unlockAudio() {
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); audioOk = true; } catch (e) {}
}
['pointerdown', 'keydown', 'touchstart'].forEach((e) => document.addEventListener(e, () => { if (!audioOk) { unlockAudio(); } }, { passive: true }));
function ding() {
  try {
    unlockAudio();
    const t = ac.currentTime;
    [[880, 0], [1320, 0.12], [1760, 0.26]].forEach(([f, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.4, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5);
      o.connect(g); g.connect(ac.destination); o.start(t + d); o.stop(t + d + 0.55);
    });
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
}

/* ===== الاتصال ===== */
function pathInfo() {
  const p = location.pathname;
  if (p === '/host') return { role: 'host' };
  if (p.startsWith('/screen')) return { role: 'screen', code: (p.split('/')[2] || '').trim() };
  return { role: 'player', code: new URLSearchParams(location.search).get('c') || '' };
}
function boot() {
  const pi = pathInfo();
  role = pi.role;
  document.body.className = 'r-' + role;
  if (role === 'screen' && !pi.code) { const c = store.get('lw_screen'); if (c) pi.code = c; }
  if (role === 'host') {
    const h = store.get('lw_host');
    connect(h ? { role: 'host', code: h.code, token: h.token } : { role: 'host' });
  } else if (role === 'screen') {
    if (pi.code) connect({ role: 'screen', code: pi.code }); else renderJoin();
  } else {
    const code = pi.code || (store.get('lw_last_code') || '');
    const saved = store.get('lw_p_' + code);
    const wantsJoin = new URLSearchParams(location.search).has('play');
    if (code && saved) connect({ role: 'player', code, token: saved.token, name: saved.name });
    else if (!pi.code && !wantsJoin) renderLanding();
    else renderJoin(code);
  }
}
let helloMsg = null;
function connect(hello) {
  if (hello) helloMsg = hello;
  if (!helloMsg) return;
  const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  ws = new WebSocket(url);
  ws.onopen = () => { conn = true; document.body.classList.remove('off'); ws.send(JSON.stringify({ t: 'hello', ...helloMsg })); };
  ws.onclose = () => { conn = false; document.body.classList.add('off'); setTimeout(() => connect(), 1500); };
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.t === 'state') {
      S = m; offset = m.now - Date.now();
      if (m.bell.order.length > 0 && lastBell === 0) ding();
      lastBell = m.bell.order.length;
      render();
    } else if (m.t === 'hostinfo') {
      store.set('lw_host', { code: m.code, token: m.token });
      helloMsg = { role: 'host', code: m.code, token: m.token };
    } else if (m.t === 'playerinfo') {
      store.set('lw_p_' + m.code, { token: m.token, name: m.name });
      store.set('lw_last_code', m.code);
      helloMsg = { role: 'player', code: m.code, token: m.token, name: m.name };
    } else if (m.t === 'err') {
      if (m.code === 'reset') { store.del('lw_host'); helloMsg = { role: 'host' }; ws.send(JSON.stringify({ t: 'hello', role: 'host' })); return; }
      if (role === 'player' || role === 'screen') {
        const hm = helloMsg;
        helloMsg = null; S = null; joinErr = m.m;
        try { ws.onclose = null; ws.close(); } catch (e) {}
        if (role === 'player' && hm && hm.token && (m.code === 'nocode' || m.code === 'locked')) {
          // رجوع تلقائي لغرفة قديمة انتهت: ننسى الغرفة ونفتح الصفحة الرئيسية بدون خطأ
          if (hm.code) store.del('lw_p_' + hm.code);
          store.del('lw_last_code'); joinErr = '';
          history.replaceState(null, '', '/');
          renderLanding();
        } else renderJoin(pathInfo().code);
      } else toast(m.m);
    }
  };
}
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function act(a, extra) {
  const o = { t: 'act', a, ...(extra || {}) };
  if (S && S.game && o.as !== 'me') o.st = S.game.stamp;
  send(o);
}

/* ===== حفظ المدخلات أثناء إعادة الرسم ===== */
function saveInputs() {
  const keep = {};
  document.querySelectorAll('#app input[id],#app select[id],#app textarea[id]').forEach((el) => {
    keep[el.id] = el.type === 'checkbox' ? el.checked : el.value;
  });
  const ae = document.activeElement;
  keep.__focus = ae && ae.id ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
  return keep;
}
function restoreInputs(keep) {
  Object.keys(keep).forEach((id) => {
    if (id === '__focus') return;
    const el = document.getElementById(id);
    if (!el || el.dataset.noKeep) return;
    if (el.type === 'checkbox') el.checked = keep[id]; else if (keep[id] !== '') el.value = keep[id];
  });
  if (keep.__focus) {
    const el = document.getElementById(keep.__focus.id);
    if (el) { el.focus(); try { el.setSelectionRange(keep.__focus.s, keep.__focus.e); } catch (e) {} }
  }
}

/* ===== التفاعل ===== */
function collect(el) {
  let p = {};
  if (el.dataset.p) { try { p = JSON.parse(el.dataset.p); } catch (e) {} }
  if (el.dataset.in) {
    el.dataset.in.split(',').forEach((pair) => {
      const [k, id] = pair.split(':');
      const inp = document.getElementById(id);
      if (inp) p[k] = inp.type === 'checkbox' ? inp.checked : inp.value;
    });
  }
  return p;
}
// أزرار لوحة «لعبتك» للمضيف اللاعب تُرسل كأنها من لاعب
const withMe = (el, p) => { if (el.closest && el.closest('.myplay')) p.as = 'me'; return p; };
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.tagName === 'FORM' || el.disabled) return;
  const a = el.dataset.a;
  if (a === 'bell') { send({ t: 'bell' }); return; }
  if (a === 'local') { LOCAL[el.dataset.fn] && LOCAL[el.dataset.fn](collect(el)); return; }
  if (el.dataset.confirm && !confirm(el.dataset.confirm)) return;
  act(a, withMe(el, collect(el)));
  if (el.dataset.clear) { const i = document.getElementById(el.dataset.clear); if (i) { i.value = ''; i.focus(); } }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-a]');
  if (!f) return;
  e.preventDefault();
  act(f.dataset.a, withMe(f, collect(f)));
  if (f.dataset.clear) { const i = document.getElementById(f.dataset.clear); if (i) { i.value = ''; i.focus(); } }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-chg]');
  if (!el) return;
  const p = el.dataset.p ? JSON.parse(el.dataset.p) : {};
  p[el.dataset.key] = el.type === 'checkbox' ? el.checked : el.value;
  act(el.dataset.chg, p);
});
const LOCAL = {
  join(p) {
    const code = (document.getElementById('jc').value || '').trim();
    const nm = role === 'player' ? (document.getElementById('jn').value || '').trim() : '';
    if (!code) return;
    joinErr = '';
    if (role === 'screen') { store.set('lw_screen', code); history.replaceState(null, '', '/screen/' + code); connect({ role: 'screen', code }); return; }
    if (!nm) { joinErr = 'اكتب اسمك'; renderJoin(code); return; }
    const saved = store.get('lw_p_' + code);
    connect({ role: 'player', code, name: nm, token: saved ? saved.token : undefined });
  },
  leave() {
    if (!confirm('تطلع من الغرفة؟')) return;
    try { send({ t: 'leave' }); } catch (e) {}
    if (S && S.code) store.del('lw_p_' + S.code);
    store.del('lw_last_code');
    helloMsg = null; S = null;
    try { ws.onclose = null; ws.close(); } catch (e) {}
    document.body.classList.remove('off');
    history.replaceState(null, '', '/');
    renderLanding();
  },
  hostLeave() {
    if (!confirm('تطلع وتغلق الغرفة؟ اللاعبون بيطلعون منها.')) return;
    try { send({ t: 'closeRoom' }); } catch (e) {}
    store.del('lw_host');
    helloMsg = null; S = null;
    try { ws.onclose = null; ws.close(); } catch (e) {}
    document.body.classList.remove('off');
    history.replaceState(null, '', '/');
    renderLanding();
  },
  newRoom() { store.del('lw_host'); location.reload(); },
};

/* ===== الواجهة الرئيسية ===== */
function gameCardRO(g) {
  return `<div class="gcard card ${g.cls} ro"><div class="gtxt"><h3>${g.name}</h3><p>${g.desc}</p><div class="tags">${g.tags.map((t) => chip(t)).join('')}</div></div><div class="gic">${IC[g.ic]}</div></div>`;
}
function renderLanding() {
  const em = ['🎭','🕵️','🔔','🏆','🎲','🤫','🎬','🧠','⭐','🎯','🃏','👑'];
  const floaters = em.map((e, i) => `<i style="left:${(i * 83 + 7) % 100}%;animation-delay:${-(i * 1.7) % 14}s;animation-duration:${12 + (i * 3) % 9}s;font-size:${1.6 + (i % 4) * .5}rem">${e}</i>`).join('');
  $('#app').innerHTML = `<main class="land"><div class="floaters">${floaters}</div>
  <div class="hero"><img class="brandimg" src="/icon.svg" alt=""><div class="logo xl">لعّوب</div><p class="tag">ألعاب جماعية تلعبونها مع بعض، كل واحد من جواله</p></div>
  <p class="ask">وش تبي تسوي؟</p>
  <div class="roles">
    <a class="rolecard y" href="/host"><span class="ic">🎙️</span><b>أنا مضيف</b><small>أنشئ غرفة وأدير اللعب</small><span class="go">←</span></a>
    <a class="rolecard t" href="/?play=1"><span class="ic">📱</span><b>أنا لاعب</b><small>ادخل برمز الغرفة</small><span class="go">←</span></a>
  </div>
  <section class="gal"><h2 class="sec">الألعاب</h2><div class="gcards">${GAMES.map(gameCardRO).join('')}</div></section>
  <section class="sugg"><h2 class="sec">💡 عندك اقتراح؟</h2>
    <form id="sgf" autocomplete="off"><textarea id="sgt" maxlength="500" rows="3" placeholder="اقترح لعبة، سؤال، أو أي فكرة تحسّن الموقع…"></textarea>
    <div class="sgrow"><input id="sgn" maxlength="30" placeholder="اسمك (اختياري)"><button class="btn dark" type="submit">إرسال</button></div><p id="sgm" class="sgm"></p></form></section>
  <footer class="foot"><p>شاشة العرض؟ افتح <b>رابط الشاشة</b> من صفحة المضيف أو امسح الـQR</p><div class="credit">تطوير فجر · فقرة الفوازير لبو عمر · اسم «لعّوب» من اختيار فاطمة</div></footer></main>`;
}
document.addEventListener('submit', async (e) => {
  if (!e.target || e.target.id !== 'sgf') return;
  e.preventDefault();
  const t = $('#sgt').value.trim(), m = $('#sgm');
  if (t.length < 3) { m.textContent = 'اكتب اقتراحك أول 🙂'; return; }
  m.textContent = '…';
  try {
    const r = await fetch('/api/suggest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, name: $('#sgn').value.trim() }) });
    if (r.ok) { $('#sgt').value = ''; m.textContent = 'وصل اقتراحك، شكراً لك 💛'; }
    else m.textContent = r.status === 429 ? 'أرسلت اقتراحات كثيرة، جرّب بعد شوي' : 'تعذّر الإرسال، حاول مرة ثانية';
  } catch (_) { m.textContent = 'تعذّر الإرسال، تأكد من الاتصال'; }
});
/* الأرقام العربية في خانات الأرقام تتحول تلقائياً لإنجليزية */
const normDigits = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t || t.tagName !== 'INPUT' || !(t.inputMode === 'numeric' || t.hasAttribute('data-num'))) return;
  const v = normDigits(t.value);
  if (v !== t.value) { const pos = t.selectionStart; t.value = v; try { t.setSelectionRange(pos, pos); } catch (_) {} }
}, true);

/* ===== شاشة الدخول ===== */
function renderJoin(code) {
  const isScreen = role === 'screen';
  $('#app').innerHTML = `<main class="join"><div class="logo">لعّوب</div>
  <p class="sub">${isScreen ? 'شاشة البث: اكتب رمز الغرفة' : 'ادخل الغرفة وابدأ اللعب'}</p>
  <div class="card y join-box">
    <label>رمز الغرفة</label><input id="jc" inputmode="numeric" maxlength="4" value="${esc(code || '')}" placeholder="٠٠٠٠" autocomplete="off">
    ${isScreen ? '' : '<label>اسمك</label><input id="jn" maxlength="18" placeholder="اكتب اسمك" autocomplete="off">'}
    ${joinErr ? `<div class="err">${esc(joinErr)}</div>` : ''}
    <button class="btn dark big" data-a="local" data-fn="join">${isScreen ? 'عرض الشاشة' : 'ادخل'}</button>
  </div></main>`;
}

/* ===== الصفحة الرئيسية للعرض ===== */
function render() {
  if (!S) return;
  if (window.__drag) { window.__pend = true; return; }
  const keep = saveInputs();
  const html = role === 'host' ? hostPage() : role === 'screen' ? screenPage() : playerPage();
  $('#app').innerHTML = html;
  restoreInputs(keep);
  tick();
}

function bellStrip() {
  const b = S.bell;
  if (!b.on) return `<button class="btn ghost sm" data-a="bellCtl" data-p='{"op":"on"}'>🔔 تفعيل الجرس</button>`;
  const first = b.order[0];
  return `<span class="bellbox">🔔 <b>${first ? esc(first.name) : 'الجرس مفعّل'}</b>${b.order.slice(1).map((o, i) => `<small>${i + 2}. ${esc(o.name)}</small>`).join('')}
  <button class="btn ghost sm" data-a="bellCtl" data-p='{"op":"reset"}'>إعادة</button>
  <button class="btn ghost sm" data-a="bellCtl" data-p='{"op":"off"}'>إلغاء الجرس</button></span>`;
}

function hostPage() {
  const g = S.game;
  const url = location.origin;
  let head = `<header class="top"><div class="logo sm">لعّوب</div>
    <div class="code">الغرفة <b>${S.code}</b></div>
    <a class="btn ghost sm" target="_blank" href="/screen/${S.code}">🖥 شاشة البث</a>
    ${bellStrip()}
    <button class="btn ghost sm" data-a="local" data-fn="hostLeave">🚪 خروج</button>
    ${g ? `<button class="btn ghost sm ${S.showScores ? 'on' : ''}" data-a="showScores" data-p='{"on":${!S.showScores}}'>📊 ${S.showScores ? 'إخفاء النقاط' : 'عرض النقاط'}</button>
    <button class="btn ghost sm" data-confirm="إنهاء اللعبة والرجوع للقائمة؟" data-a="endGame">⏹ إنهاء</button>` : ''}
  </header>`;
  let body;
  if (!g) body = hostLobby();
  else body = `<div class="hostgrid"><section>${hostPlayBar()}${S.mine ? myPlay() : ''}${(R.host[S.gtype] || (() => ''))(g)}</section><aside>${hostScores()}${playersBox()}</aside></div>`;
  return head + `<main class="hostmain">${body}</main>` + alertModal();
}
const HP_GAMES = ['outsider', 'atrash', 'blacknight', 'fibs', 'story'];
function hostPlayBar() {
  const g = S.game;
  if (!g || !HP_GAMES.includes(S.gtype)) return '';
  const can = ['setup', 'result', 'over'].includes(g.phase);
  return `<label class="chk hpbar"><input type="checkbox" data-chg="hostPlay" data-key="on" ${S.hostPlays ? 'checked' : ''} ${can ? '' : 'disabled'}> أبي ألعب معهم${can ? '' : ' <small>(يتغيّر بين الجولات)</small>'}</label>`;
}
function myPlay() {
  const f = R.player[S.gtype];
  if (!f) return '';
  const saved = S.game; // دوال اللاعب تقرأ S.game مثل جوال اللاعب، فنعطيها نسخة اللاعب مؤقتاً
  let html = '';
  try { S.game = S.mine; html = f(S.mine); } finally { S.game = saved; }
  return `<div class="myplay"><h4 class="mpt">لعبتك أنت (سرّي، لا تعرضها على الشاشة)</h4>${html}</div>`;
}
function alertModal() {
  const a = S.alert;
  if (!a) return '';
  return `<div class="modal"><div class="card y mbox"><h3>تنبيه</h3><p>${esc(a.msg)}</p>
    ${a.section ? B('تصفير سجل هذه الفقرة', 'resetUsed', { section: a.section }, 'dark') : ''}
    ${B('إغلاق', 'dismiss', null, 'ghost dk')}</div></div>`;
}
function hostScores() {
  const sc = S.scores;
  if (!sc || !sc.length) return '';
  return `<div class="panel"><h4>النقاط</h4>${sortedScores().map((s) => `<div class="srow ${tcls(s.team)}"><span class="nm">${esc(s.name)}</span><span class="pts">${s.pts}</span>
    <button class="mini" data-a="adj" data-p='{"id":"${s.id}","d":-1}'>−</button><button class="mini" data-a="adj" data-p='{"id":"${s.id}","d":1}'>+</button></div>`).join('')}</div>`;
}
function playersBox() {
  return `<div class="panel"><h4>اللاعبون (${S.players.filter((p) => p.on).length}/${S.players.length})</h4><div class="chips">${S.players.map((p) => `<span class="pl ${p.on ? 'on' : ''} ${tcls(p.team)}">${esc(p.name)}</span>`).join('') || '<small>ما انضم أحد بعد</small>'}</div></div>`;
}
function teamBox(force) {
  const ps = S.players;
  return `<div class="panel"><h4>الفرق</h4>
  <div class="teamnames">${[0, 1].map((i) => `<div class="tn ${tcls(i)}"><input id="tn${i}" value="${esc(S.teams[i].name)}" maxlength="20"><button class="mini" data-a="teamName" data-in="name:tn${i}" data-p='{"i":${i}}'>حفظ</button></div>`).join('')}</div>
  ${B('🎲 توزيع عشوائي', 'autoTeams', null, 'ghost sm')}
  <div class="plist">${ps.map((p) => `<div class="prow ${p.on ? '' : 'offl'}"><span>${esc(p.name)}</span>
   <span class="seg">${[0, 1].map((i) => `<button class="${p.team === i ? 'on ' + tcls(i) : ''}" data-a="setTeam" data-p='{"pid":"${p.id}","team":${i}}'>${i ? 'ب' : 'أ'}</button>`).join('')}<button class="${p.team == null ? 'on' : ''}" data-a="setTeam" data-p='{"pid":"${p.id}","team":null}'>—</button></span></div>`).join('') || '<small>انتظر اللاعبين يدخلون برمز الغرفة</small>'}</div></div>`;
}
function hostLobby() {
  const joinUrl = `${location.origin}/?c=${S.code}`;
  const scrUrl = `${location.origin}/screen/${S.code}`;
  return `<div class="lobby">
   <div class="invite card d">
     <div><div class="lbl">رمز الغرفة</div><div class="bigcode">${S.code}</div><div class="hint">اللاعبون يفتحون <b>${esc(location.host)}</b> ويكتبون الرمز</div></div>
     <div class="qrs"><figure><img src="/qr.svg?u=${encodeURIComponent(joinUrl)}" alt=""><figcaption>دخول اللاعبين</figcaption></figure>
     <figure><img src="/qr.svg?u=${encodeURIComponent(scrUrl)}" alt=""><figcaption>شاشة البث</figcaption></figure></div>
   </div>
   <div class="hostgrid"><section><h2 class="sec">اختر اللعبة</h2><div class="gcards">${GAMES.map(gameCard).join('')}</div></section><aside>${playersBox()}${teamBox()}</aside></div>
  </div>`;
}
function gameCard(g) {
  return `<button class="gcard card ${g.cls}" data-a="startGame" data-p='{"game":"${g.id}"}'>
    <div class="gtxt"><h3>${g.name}</h3><p>${g.desc}</p><div class="tags">${g.tags.map((t) => chip(t)).join('')}</div></div>
    <div class="gic">${IC[g.ic]}</div><span class="go">›</span></button>`;
}

/* ===== الشاشة (بث) ===== */
function screenPage() {
  const g = S.game;
  let body;
  if (!g) body = screenLobby();
  else body = (R.screen[S.gtype] || (() => ''))(g);
  return `<div class="tv ${g ? 'g-' + S.gtype : ''}">${body}${scoreOverlay()}${bellOverlay()}${audioHint()}</div>`;
}
function audioHint() { return audioOk ? '' : '<div class="audiohint">🔊 اضغط في أي مكان لتفعيل الصوت</div>'; }
function screenLobby() {
  const joinUrl = `${location.origin}/?c=${S.code}`;
  return `<div class="tvlobby"><div class="logo xl">لعّوب</div>
   <div class="tvcode card y"><div class="lbl">ادخل برمز الغرفة</div><div class="bigcode">${S.code}</div><div class="hint">${esc(location.host)}</div></div>
   <div class="tvqr"><img src="/qr.svg?u=${encodeURIComponent(joinUrl)}" alt=""></div>
   <div class="chips tvchips">${S.players.map((p) => `<span class="pl big ${p.on ? 'on' : ''}">${esc(p.name)}</span>`).join('') || '<span class="hint">بانتظار اللاعبين…</span>'}</div></div>`;
}
function scoreOverlay() {
  if (!S.showScores || !S.scores) return '';
  const l = sortedScores();
  const mx = Math.max(1, ...l.map((s) => s.pts));
  return `<div class="overlay"><div class="card d sbox"><h2>النقاط</h2>${l.map((s, i) => `<div class="sline ${tcls(s.team)}"><span class="rk">${i + 1}</span><span class="nm">${esc(s.name)}</span><i><b style="width:${Math.max(2, (Math.max(0, s.pts) / mx) * 100)}%"></b></i><span class="pts">${s.pts}</span></div>`).join('')}</div></div>`;
}
function bellOverlay() {
  const o = S.bell.order;
  if (!S.bell.on || !o.length) return '';
  return `<div class="overlay bellov" data-at="${o[0].at}"><div class="card y bellcard"><div class="bell">🔔</div><div class="who ${tcls(o[0].team)}">${esc(o[0].name)}</div>
   <div class="rest">${o.slice(1).map((x, i) => `<span>${i + 2}. ${esc(x.name)}</span>`).join('')}</div></div></div>`;
}

/* ===== جوال اللاعب ===== */
function playerPage() {
  const g = S.game;
  const me = S.me || {};
  let body;
  if (!g) body = `<div class="pwait card t"><h2>أهلاً ${esc(me.name || '')} 👋</h2><p>انتظر الهوست يختار اللعبة…</p>${S.me && S.me.team != null ? `<div>${chip('فريقك: ' + esc(S.teams[S.me.team].name), tcls(S.me.team))}</div>` : ''}</div>`;
  else body = (R.player[S.gtype] || (() => ''))(g);
  return `<div class="phone"><header class="ptop"><div class="logo sm">لعّوب</div><span class="pcode">${S.code}</span><span class="pname">${esc(me.name || '')}</span><button class="mini leavebtn" data-a="local" data-fn="leave">خروج</button></header>
   <main class="pmain">${body}</main>${bellBtn()}${playerScores()}</div>`;
}
function bellBtn() {
  if (!S.bell.on) return '';
  const o = S.bell.order;
  const me = S.me ? S.me.name : '';
  const mine = S.bell.mine;
  const first = o[0] && o[0].name === me;
  return `<div class="bellbar">${mine ? `<div class="belldone ${first ? 'win' : ''}">${first ? '🎉 أنت الأول!' : '✔ تم تسجيل ضغطتك'}</div>` : ''}
   <button class="bellbtn ${mine ? 'used' : ''}" data-a="bell">🔔</button>${o.length && !first ? `<div class="bfirst">الأول: ${esc(o[0].name)}</div>` : ''}</div>`;
}
function playerScores() {
  if (!S.showScores || !S.scores) return '';
  return `<div class="overlay"><div class="card d sbox">${'<h3>النقاط</h3>'}${sortedScores().map((s, i) => `<div class="sline"><span class="rk">${i + 1}</span><span class="nm">${esc(s.name)}</span><span class="pts">${s.pts}</span></div>`).join('')}</div></div>`;
}


/* ---- استبدال الإيموجي بأيقونات الموقع (يشتغل على كل نص يظهر في الصفحة) ---- */
(function () {
  const MAP = {"🔔": "bell", "🔒": "lock", "👑": "crown", "🌙": "moon", "☀": "sun", "✔": "check", "✅": "check", "✓": "check", "✖": "cross", "✗": "cross", "❌": "cross", "▶": "right", "◀": "left", "⏰": "timer", "⏱": "timer", "🎯": "target", "🗡": "dagger", "🕊": "dove", "💀": "skull", "🛡": "shield", "👀": "eye", "🕵": "eye", "💬": "chat", "🏁": "flag", "🏆": "crown", "⭐": "star", "🎲": "dice", "📺": "tv", "📱": "phone", "📞": "phone", "🔁": "repeat", "🔄": "repeat", "♾": "infinity", "💣": "bomb", "🎙": "mic", "✂": "scissors", "🎬": "clapper", "🎭": "eye", "🤫": "", "🙉": "", "🤥": "", "🎉": "", "🎩": "", "🧠": "", "🃏": "", "💡": "", "🙂": "", "💛": "", "🖥": "tv", "🚪": "exit", "📊": "chart", "⏹": "stop", "🔊": "sound", "👋": "", "✋": "", "👻": "", "😴": "", "🗣": "chat", "🤔": "", "🚫": "cross", "💉": "", "🗳": "check", "⏭": "right", "🔨": "", "⚙": "gear", "↪": "right", "👁": "eye", "✕": "cross", "🔍": "eye"};
  const re = new RegExp('(' + Object.keys(MAP).join('|') + ')\\uFE0F?', 'gu');
  const skip = (n) => { const p = n.parentNode; return !p || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName); };
  function fix(t) {
    if (skip(t)) return;
    const s = t.nodeValue; re.lastIndex = 0;
    if (!re.test(s)) return;
    re.lastIndex = 0;
    const f = document.createDocumentFragment(); let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) f.appendChild(document.createTextNode(s.slice(last, m.index)));
      const k = MAP[m[1]];
      if (k) { const i = document.createElement('i'); i.className = 'ico i-' + k; f.appendChild(i); }
      last = m.index + m[0].length;
    }
    if (last < s.length) f.appendChild(document.createTextNode(s.slice(last)));
    t.parentNode.replaceChild(f, t);
  }
  function walk(n) {
    if (n.nodeType === 3) return fix(n);
    if (n.nodeType !== 1) return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(fix);
  }
  new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk); } })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener('DOMContentLoaded', () => walk(document.body));
})();
