/* 平行篇 UI */
(function () {
'use strict';
const P = window.PEngine; const LS = 'dhwmp_';
const $ = s => document.querySelector(s);
const stage = $('#stage');
let S = null, E = null, cur = null, typing = null, auto = false, skip = false, hidden = false, autoT = null;
const persist = Object.assign({ read: {}, cg: {}, endings: {}, met: {} }, JSON.parse(localStorage.getItem(LS + 'persist') || '{}'));
const cfg = Object.assign({ speed: 35, autoMs: 1600, vol: 0.5 }, JSON.parse(localStorage.getItem(LS + 'cfg') || '{}'));
function savePersist() { try { localStorage.setItem(LS + 'persist', JSON.stringify(persist)); } catch (e) {} }
const safe = document.createElement('div'); safe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(safe);
function fit() { const cs = getComputedStyle(safe); const L = parseFloat(cs.paddingLeft) || 0, R = parseFloat(cs.paddingRight) || 0, T = parseFloat(cs.paddingTop) || 0, B = parseFloat(cs.paddingBottom) || 0; const w = innerWidth - L - R, h = innerHeight - T - B; const s = Math.min(w / 1280, h / 720); stage.style.left = (L + w / 2) + 'px'; stage.style.top = (T + h / 2) + 'px'; stage.style.transform = `translate(-50%,-50%) scale(${s})`; }
addEventListener('orientationchange', () => setTimeout(fit, 300));
addEventListener('resize', fit); fit();
function fitSmall() { const coarse = matchMedia('(pointer: coarse)').matches; stage.classList.toggle('small', coarse && Math.min(screen.width, screen.height) < 600); }
addEventListener('resize', fitSmall); fitSmall();
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 1600); }
const A = { bg: id => S.assets.bg[id], cg: id => S.assets.cg[id], spr: k => S.assets.sprites[k], bgm: id => S.assets.bgm[id] };
// audio
const audio = new Audio(); audio.loop = true; let bgmWant = null;
function playBgm(id) { bgmWant = id; const src = id && A.bgm(id); if (!src) { audio.pause(); audio.removeAttribute('src'); return; } if (audio.dataset.id === id) { if (audio.paused) audio.play().catch(() => {}); return; } audio.dataset.id = id; audio.src = src; audio.volume = cfg.vol; audio.play().catch(() => {}); }
document.addEventListener('touchend', () => { if (bgmWant && audio.paused) audio.play().catch(() => {}); }, { passive: true });
// render visual state
function setBg(id) { const src = id && A.bg(id); const a = $('#bg'), b = $('#bg2'); b.style.backgroundImage = src ? `url(${src})` : 'none'; b.style.opacity = 1; setTimeout(() => { a.style.backgroundImage = b.style.backgroundImage; b.style.opacity = 0; }, 450); }
const POS = { left: 20, center: 50, right: 80, far: 90, l: 32, r: 68 }; // t396u：左右略往內收，寬立繪不再被切邊
function drawSprites() {
  const box = $('#sprites'); box.innerHTML = ''; const sp = (E && E.v._spr) || {};
  for (const [id, [outfit, pos]] of Object.entries(sp)) {
    const src = A.spr(id + '_' + outfit); if (!src) continue;
    const im = document.createElement('img'); im.src = src; im.style.left = `${POS[pos] || 50}%`; box.appendChild(im);
  }
  box.classList.toggle('many', Object.keys(sp).length >= 3);
}
function setCg(id) { const c = $('#cg'); if (id && A.cg(id)) { c.style.backgroundImage = `url(${A.cg(id)})`; c.classList.add('on'); persist.cg[id] = 1; savePersist(); } else c.classList.remove('on'); }
function hud() {
  if (!E || !E.v) return; const l = E.v.load; $('#loadbar i').style.width = Math.min(100, l) + '%'; $('#loadnum').textContent = l; $('#loadbox').classList.toggle('hi', l >= 90); $('#loadbox').style.visibility = E.v._after ? 'hidden' : '';
  $('#date').textContent = E.v._date || (E.v.day ? `第${['','一','二','三','四','五'][E.v.act] || E.v.act}幕・第 ${E.v.day} 天` : '序章');
}
function redraw() { if (!E) return; setBg(E.v._bg); drawSprites(); setCg(E.v._cg); playBgm(E.v._bgm); hud(); }
const ui = {
  fx(op) {
    if (op.t === 'bg') { setBg(op.id); drawSprites(); setCg(null); }
    else if (op.t === 'show' || op.t === 'hide') drawSprites();
    else if (op.t === 'cg') setCg(op.id);
    else if (op.t === 'bgm') playBgm(op.id);
    else if (op.t === 'date') hud();
    else if (op.t === 'title' || op.t === 'chapter') return { type: 'card', text: op.text };
    else if (op.t === 'flash') { const f = $('#fxlayer'); f.style.background = op.k === 'red' ? '#c8322b' : '#fff'; f.style.opacity = .8; setTimeout(() => f.style.opacity = 0, 160); }
    else if (op.t === 'shake') { stage.animate([{ marginLeft: '-8px' }, { marginLeft: '8px' }, { marginLeft: '0' }], { duration: 240 }); }
    else if (op.t === 'fade') { const f = $('#fxlayer'); f.style.background = op.k === 'white' ? '#fff' : '#000'; f.style.opacity = op.k === 'in' ? 0 : 1; if (op.k !== 'in') setTimeout(() => f.style.opacity = 0, 700); }
    return null;
  },
  hud, sceneStart() {}, stage() { drawSprites(); setCg(E && E.v ? E.v._cg : null); }, met(id) { persist.met[id] = 1; savePersist(); },
  autosave() { if (E && E.v && E.v._replay) return; try { const k = (parseInt(localStorage.getItem(LS + 'aidx') || '0') + 1) % 5; localStorage.setItem(LS + 'aidx', k); writeSlot('auto' + k); } catch (e) {} },
  error(m) { console.warn(m); }, color: true,
};
// ===== flow
function show(ev) {
  cur = ev; clearTimeout(autoT); setTimeout(chSync, 0);
  $('#choices').classList.remove('on'); $('#menu').classList.remove('on');
  if (!ev) return;
  if (ev.type === 'say' || ev.type === 'nar' || ev.type === 'mono') {
    const tb = $('#textbox'); tb.classList.toggle('mono', ev.type === 'mono'); $('#namebox').textContent = ev.type === 'say' ? ev.name : '';
    let t = ev.text; if (ev.type === 'say') t = (ev.w ? '（' : '「') + t + (ev.w ? '）' : '」');
    const wasRead = !!persist.read[ev.key]; persist.read[ev.key] = 1; savePersist();
    if (skip && !wasRead) { skip = false; qOn('skip', false); }
    pages = paginate(t); t = pages.shift();
    playPage(t);
    return;
  }
  if (ev.type === 'choice') { skip = false; qOn('skip', false); chPush(); return showChoices(ev); }
  if (ev.type === 'menu') { skip = false; qOn('skip', false); if (!depthOpen) chPush(); return showMenu(ev); }
  if (ev.type === 'card') { $('#namebox').textContent = ''; type('【' + ev.text + '】', 0); return; }
  if (ev.type === 'fx' && ev.fx === 'color') return colorFx(ev.id);
  if (ev.type === 'ending') return endCard(ev);
  if (ev.type === 'afterend') return afterCard();
  if (ev.type === 'tobe') return endCard({ id: null, title: '待續' });
}
function type(t, speed) {
  const el = $('#text'); clearInterval(typing); typing = null;
  if (!speed) { el.textContent = t; return; }
  let i = 0; el.textContent = '';
  typing = setInterval(() => { i += 1; el.textContent = t.slice(0, i); if (i >= t.length) { clearInterval(typing); typing = null; } }, 1000 / Math.max(5, speed));
  el.dataset.full = t;
}
let pages = [];
// iPhone 橫向：過長的一句分頁顯示（不改劇本行數，存檔相容）
function paginate(t) {
  const MAX = 120; if (t.length <= MAX + 20) return [t];
  const parts = t.match(/[^。！？…]*[。！？…]+[」）]*|[^。！？…]+$/g) || [t]; const out = []; let buf = '';
  for (const p of parts) { if (buf && (buf + p).length > MAX) { out.push(buf); buf = p; } else buf += p; }
  if (buf) out.push(buf);
  const fin = []; for (const o of out) { for (let i = 0; i < o.length; i += MAX + 20) fin.push(o.slice(i, i + MAX + 20)); }
  return fin;
}
function playPage(t) {
  type(t, skip ? 0 : cfg.speed);
  if (skip) autoT = setTimeout(advance, 60); else if (auto) autoT = setTimeout(() => { if (!typing) advance(); }, cfg.autoMs + t.length * 25);
}
function advance() {
  if (!E || !cur) return;
  if (typing) { clearInterval(typing); typing = null; $('#text').textContent = $('#text').dataset.full || $('#text').textContent; return; }
  if (pages.length && ['say', 'nar', 'mono'].includes(cur.type)) { clearTimeout(autoT); playPage(pages.shift()); return; }
  if (['say', 'nar', 'mono', 'card', 'fx'].includes(cur.type)) show(E.next());
}
function showChoices(ev) {
  const box = $('#choices'); box.innerHTML = '';
  ev.items.forEach(it => { const b = document.createElement('button'); b.textContent = it.text; b.onclick = e => { e.stopPropagation(); box.classList.remove('on'); show(E.choose(it.k)); }; box.appendChild(b); });
  box.classList.add('on');
}
function showMenu(ev) {
  const m = $('#menu'); m.innerHTML = `<h2>${ev.title}</h2>`;
  const grid = document.createElement('div'); grid.className = 'grid'; m.appendChild(grid);
  const sel = [];
  ev.items.forEach(it => {
    const d = document.createElement('div'); d.className = 'it' + (it.disabled ? ' dis' : '') + (it.hot ? ' hot' : '');
    d.innerHTML = `${it.label}${it.fresh ? '<span class="dot">●</span>' : ''}<small>${it.sub || ''}</small>`;
    d.onclick = e => {
      e.stopPropagation(); if (it.disabled) return;
      if (ev.kind === 'purify' || ev.kind === 'night2' || ev.kind === 'night3') { const k = sel.indexOf(it.value); if (k >= 0) { sel.splice(k, 1); d.classList.remove('sel'); } else if (sel.length < ev.max) { sel.push(it.value); d.classList.add('sel'); } return; }
      m.classList.remove('on'); show(E.pick(ev.kind, it.value));
    };
    grid.appendChild(d);
  });
  if (ev.kind === 'purify') {
    const row = document.createElement('div'); row.className = 'row';
    const go = document.createElement('button'); go.textContent = '決定'; go.onclick = e => { e.stopPropagation(); if (!sel.length) { m.classList.remove('on'); show(E.pick('purify', [], 'hand')); return; } depthMenu(sel.slice()); };
    const none = document.createElement('button'); none.textContent = '今天不疏導'; none.style.background = '#333'; none.onclick = e => { e.stopPropagation(); m.classList.remove('on'); show(E.pick('purify', [], 'hand')); };
    row.append(go, none); m.appendChild(row);
    const tip = document.createElement('div'); tip.style.cssText = 'font-size:19px;color:#bba;margin-top:6px'; tip.textContent = '選一到兩位嚮導（點選以選取）。一位＝負荷小降；兩位一起＝完整疏導。哨兵不能疏導。'; m.appendChild(tip);
  }
  if (ev.kind === 'night3') {
    const row = document.createElement('div'); row.className = 'row';
    const go = document.createElement('button'); go.textContent = '決定'; go.onclick = e => { e.stopPropagation(); if (sel.length !== 3) { toast('選三個人'); return; } m.classList.remove('on'); show(E.pick('night3', sel.slice())); };
    const none = document.createElement('button'); none.textContent = '算了，一個人睡'; none.style.background = '#333'; none.onclick = e => { e.stopPropagation(); m.classList.remove('on'); show(E.pick('night3', [])); };
    row.append(go, none); m.appendChild(row);
    const tip = document.createElement('div'); tip.style.cssText = 'font-size:19px;color:#bba;margin-top:6px'; tip.textContent = '選三位戀人。只有嚮導能疏導：兩位以上嚮導＝完整；一位＝小降；全是哨兵＝不降。'; m.appendChild(tip);
  }
  if (ev.kind === 'night2') {
    const row = document.createElement('div'); row.className = 'row';
    const go = document.createElement('button'); go.textContent = '決定'; go.onclick = e => { e.stopPropagation(); if (sel.length !== 2) { toast('選兩個人'); return; } m.classList.remove('on'); show(E.pick('night2', sel.slice())); };
    const none = document.createElement('button'); none.textContent = '算了，一個人睡'; none.style.background = '#333'; none.onclick = e => { e.stopPropagation(); m.classList.remove('on'); show(E.pick('night2', [])); };
    row.append(go, none); m.appendChild(row);
    const tip = document.createElement('div'); tip.style.cssText = 'font-size:19px;color:#bba;margin-top:6px'; tip.textContent = '選兩位戀人。兩位嚮導＝完整疏導；嚮導＋哨兵＝小降；兩位哨兵＝不降，只是很暖。'; m.appendChild(tip);
  }
  m.classList.add('on');
}
let depthOpen = false;
function depthMenu(sel) {
  depthOpen = true; setTimeout(() => { depthOpen = false; }, 0);
  const m = $('#menu'); m.innerHTML = `<h2>要走到多深？（${sel.map(x => P.NAMES[x]).join('、')}）</h2>`;
  E.depthOptions(sel).forEach(o => {
    const d = document.createElement('div'); d.className = 'it' + (o.disabled ? ' dis' : ''); d.innerHTML = o.label + (o.disabled ? '<small>（還沒到這一步）</small>' : '');
    d.onclick = e => { e.stopPropagation(); if (o.disabled) return; m.classList.remove('on'); show(E.pick('purify', sel, o.value)); };
    m.appendChild(d);
  });
}
function colorFx(id) {
  const f = $('#fxlayer'); f.style.background = `radial-gradient(circle, ${P.COLOR_HEX[id] || '#fff'}cc, transparent 70%)`; f.style.opacity = 1;
  $('#namebox').textContent = ''; type('——' + (P.COLOR_NAME[id] || id) + '。', 0);
  setTimeout(() => f.style.opacity = 0, 2200);
}
function endCard(ev) {
  if (ev.id) {
    const prev = persist.endings[ev.id] || {};
    // t391u：記下結局當下的對象，後日談重播時帶入 {n}{m}{s}；回想重播不覆蓋
    const live = E && E.v && !E.v._replay;
    const who = live ? [E.v._target, E.v._target2, E.v._target3].filter(x => x && P.NAMES[x]) : prev.who;
    persist.endings[ev.id] = Object.assign({}, prev, { t: ev.title, d: Date.now() }, who && who.length ? { who } : {}); savePersist();
  }
  const asid = ev.id && afterSid(ev.id);
  const p = $('#panel'); p.innerHTML = `<div class="endc"><div class="e1">${ev.id ? 'ENDING' : 'TO BE CONTINUED'}</div><div class="e2">${ev.title || ''}</div>${asid ? '<button id="endafter" class="afterbtn">閱讀後日談<small>結局之後的故事</small></button>' : ''}<button id="endback">回到標題</button></div>`;
  p.classList.add('on'); $('#endback').onclick = () => { p.classList.remove('on'); toTitle(); };
  if (asid) $('#endafter').onclick = () => playAfter(ev.id, 'title');
}
// ===== t391u 後日談（結局之後的故事）
const AFTER_GROUPS = [['solo', '單人線'], ['multi', '雙人與多人線'], ['other', '其他結局']];
const AFTER_MULTI = ['end_trio', 'end_quad', 'end_longtable', 'end_rainbow'];
function afterSid(eid) { const sid = 'AFTER_' + String(eid).replace(/^end_/, '').toUpperCase(); return S && S.scenes[sid] ? sid : null; }
function afterGroup(eid) { if (/^end_pair_/.test(eid) || AFTER_MULTI.includes(eid)) return 'multi'; if (P.LEADS.includes(eid.replace(/^end_/, ''))) return 'solo'; return 'other'; }
let afterBack = 'title';
function playAfter(eid, back) {
  const sid = afterSid(eid); if (!sid) return;
  afterBack = back || 'title';
  const p = $('#panel'); p.classList.remove('on'); $('#title').classList.remove('on'); $('#cg').classList.remove('on', 'big');
  CH = []; startEngine(); const ev = E.replayAfter(sid, (persist.endings[eid] || {}).who); redraw(); show(ev); chSync();
}
function afterCard() {
  $('#choices').classList.remove('on'); $('#menu').classList.remove('on');
  const p = $('#panel'); p.innerHTML = `<div class="endc"><div class="e1">AFTER STORY</div><div class="e2">後日談・完</div>${afterBack === 'gal' ? '<button id="aftergal">回到後日談目錄</button>' : ''}<button id="afterback">回到標題</button></div>`;
  p.classList.add('on');
  $('#afterback').onclick = () => { p.classList.remove('on'); toTitle(); };
  if (afterBack === 'gal') $('#aftergal').onclick = () => { $('#title').classList.add('on'); playBgm('bgm_title_dreams'); galPanel('after'); };
}
// ===== save/load
// t385u：存檔瘦身——舊版每個存檔都塞了 30 份完整快照（含對話紀錄），iPhone Safari 5MB 上限會爆
const LOG_KEEP = 40, CH_SLOT = 2, CH_AUTO = 1;
function slim(snap, n) { if (!snap || !snap.v) return snap; const o = Object.assign({}, snap); o.v = Object.assign({}, snap.v); if (Array.isArray(o.v.log)) o.v.log = n ? o.v.log.slice(-n) : []; return o; }
function slimCh(list, n) { return (Array.isArray(list) ? list.slice(-n) : []).map(c => ({ k: c.k, snap: slim(c.snap, 0) })); }
function lsSet(k, val) {
  try { localStorage.setItem(k, val); return true; } catch (e) {}
  compactSaves(true);
  try { localStorage.setItem(k, val); return true; } catch (e) { return false; }
}
function compactSaves(hard) {
  try { localStorage.removeItem(LS + 'ch'); } catch (e) {}
  const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(LS + 'save_')) keys.push(k); }
  for (const k of keys) {
    try {
      const raw = localStorage.getItem(k); const o = JSON.parse(raw); if (!o || !o.snap) continue;
      const auto = k.includes('save_auto');
      o.snap = slim(o.snap, hard ? 20 : LOG_KEEP); o.ch = hard ? [] : slimCh(o.ch, auto ? CH_AUTO : CH_SLOT);
      const out = JSON.stringify(o); if (out.length < raw.length) { localStorage.removeItem(k); localStorage.setItem(k, out); }
    } catch (e) {}
  }
}
function writeSlot(k) {
  const auto = String(k).startsWith('auto');
  const snap = slim(E.snapshot(), LOG_KEEP); const meta = { t: Date.now(), d: $('#date').textContent, bg: E.v._bg, txt: (cur && cur.text || '').slice(0, 40) };
  return lsSet(LS + 'save_' + k, JSON.stringify({ meta, snap, ch: slimCh(CH, auto ? CH_AUTO : CH_SLOT), disp: dispText() }));
}
function readSlot(k) { try { return JSON.parse(localStorage.getItem(LS + 'save_' + k)); } catch (e) { return null; } }
function slotPanel(mode) {
  if (mode === 'save' && E && E.v && E.v._replay) return toast(E.v._after ? '後日談中不能存檔' : '回想中不能存檔'); // t391u：不讓重播狀態蓋掉存檔
  const p = $('#panel'); p.innerHTML = `<button class="x">✕</button><h1>${mode === 'save' ? '存檔' : '讀檔'}</h1><div class="slots"></div>`;
  const box = p.querySelector('.slots');
  const keys = (mode === 'load' ? ['auto0', 'auto1', 'auto2', 'auto3', 'auto4'] : []).concat(Array.from({ length: 24 }, (_, i) => String(i + 1)));
  keys.forEach(k => {
    const s = readSlot(k); const d = document.createElement('div'); d.className = 'slot';
    const nm = k.startsWith('auto') ? '自動 ' + (+k.slice(4) + 1) : '欄 ' + k;
    d.innerHTML = s ? `<div class="th" style="background-image:url(${A.bg(s.meta.bg) || ''})"></div><span><b>${nm}</b><br>${s.meta.d}<br>${new Date(s.meta.t).toLocaleString('zh-TW', { hour12: false })}<br>${s.meta.txt}</span>` : `<span><b>${nm}</b><br>（空）</span>`;
    d.onclick = () => {
      if (mode === 'save') { let ok = false; try { ok = writeSlot(k); } catch (e) {} if (ok) { slotPanel('save'); toast('已存檔（' + nm + '）'); } else toast('存檔失敗：瀏覽器的儲存空間滿了，請刪掉不用的舊存檔再試'); }
      else if (s) { p.classList.remove('on'); $('#title').classList.remove('on'); startEngine(); chLoadFrom(s); const r = E.restore(s.snap); redraw(); show(r); if (r && ['choice', 'menu'].includes(r.type)) setDisp(s.disp || lastLog()); chSync(); }
    };
    box.appendChild(d);
  });
  p.querySelector('.x').onclick = () => p.classList.remove('on'); p.classList.add('on');
}
function logPanel() {
  const p = $('#panel'); p.innerHTML = '<button class="x">✕</button><h1>對話紀錄</h1><div class="log"></div>';
  p.querySelector('.log').innerHTML = (E.v.log || []).slice(-150).map(([n, t]) => `<p>${n ? `<b>${n}</b>` : ''}${t}</p>`).join('');
  p.querySelector('.x').onclick = () => p.classList.remove('on'); p.classList.add('on'); p.scrollTop = 1e9;
}
let galCat = 'all', galWho = '';
function galPanel(tab) {
  tab = tab || 'cg';
  const p = $('#panel'); p.innerHTML = `<button class="x">✕</button><h1>圖鑑</h1><div class="tabs"><button data-t="cg">CG</button><button data-t="end">結局</button><button data-t="after">後日談</button><button data-t="who">人物</button></div><div class="gal" style="margin-top:14px"></div>`;
  p.querySelectorAll('.tabs button').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.onclick = () => galPanel(b.dataset.t); });
  const g = p.querySelector('.gal');
  const head = p.querySelector('h1');
  if (tab === 'cg') {
    const cc = S.cgcat || {}, ids = Object.keys(S.assets.cg), un = id => !!persist.cg[id];
    const catOf = id => (cc[id] || ['main', []])[0], whoOf = id => (cc[id] || ['main', []])[1] || [];
    const known = x => !!(persist.met[x] || P.PUBLIC.includes(x) || ids.some(i => un(i) && whoOf(i).includes(x)));
    const CATS = [['all', '全部'], ['main', '主線與日常'], ['solo', '單人角色'], ['multi', '雙人與多人']];
    const inCat = (id, c) => c === 'all' || catOf(id) === c;
    if (!CATS.some(c => c[0] === galCat)) galCat = 'all';
    const sub = document.createElement('div'); sub.className = 'subtabs';
    CATS.forEach(([k, label]) => { const list = ids.filter(i => inCat(i, k)); const b = document.createElement('button'); b.className = k === galCat ? 'on' : ''; b.innerHTML = `${label}<small>${list.filter(un).length}/${list.length}</small>`; b.onclick = () => { galCat = k; galWho = ''; galPanel('cg'); }; sub.appendChild(b); });
    p.insertBefore(sub, g);
    const cur = ids.filter(i => inCat(i, galCat));
    if (galCat === 'solo' || galCat === 'multi') {
      const ppl = [...new Set(cur.flatMap(whoOf))].filter(known).sort((a, b) => P.LEADS.indexOf(a) - P.LEADS.indexOf(b));
      const hid = cur.filter(i => whoOf(i).some(x => !known(x)));
      if (galWho && !ppl.includes(galWho) && galWho !== '?') galWho = '';
      const row = document.createElement('div'); row.className = 'chips';
      const chip = (k, label, n, t) => { const b = document.createElement('button'); b.className = k === galWho ? 'on' : ''; b.innerHTML = t == null ? label : `${label}<small>${n}/${t}</small>`; b.onclick = () => { galWho = k; galPanel('cg'); }; row.appendChild(b); };
      chip('', '全部角色', cur.filter(un).length, cur.length);
      ppl.forEach(x => { const l = cur.filter(i => whoOf(i).includes(x)); chip(x, P.NAMES[x], l.filter(un).length, l.length); });
      if (hid.length) chip('?', '？？？');
      p.insertBefore(row, g);
    } else galWho = '';
    const list = cur.filter(i => !galWho || (galWho === '?' ? whoOf(i).some(x => !known(x)) : whoOf(i).includes(galWho)));
    head.textContent = `圖鑑・CG ${ids.filter(un).length} / ${ids.length}`;
    list.forEach(id => { const d = document.createElement('div'); if (un(id)) { d.style.backgroundImage = `url(${(S.assets.th && S.assets.th[id]) || A.cg(id)})`; d.onclick = () => { const c = $('#cg'); c.style.backgroundImage = `url(${A.cg(id)})`; c.classList.add('on', 'big'); p.classList.remove('on'); const back = () => { c.classList.remove('on', 'big'); c.style.pointerEvents = ''; c.removeEventListener('click', back); p.classList.add('on'); }; c.style.pointerEvents = 'auto'; c.addEventListener('click', back); }; } else d.textContent = '？'; g.appendChild(d); });
  }
  if (tab === 'end') { const all = S.endings || {}; const ids = Object.keys(all); head.textContent = `圖鑑・結局 ${ids.filter(i => persist.endings[i]).length} / ${ids.length}`; g.classList.add('ends'); ids.forEach(id => { const d = document.createElement('div'); if (persist.endings[id]) { d.innerHTML = `${all[id].title || id}<small>點一下回想</small>`; d.onclick = () => { p.classList.remove('on'); $('#title').classList.remove('on'); startEngine(); show(E.replay(all[id].sid)); redraw(); }; } else d.textContent = '？？？'; g.appendChild(d); }); }
  if (tab === 'after') {
    const all = S.endings || {}; const ids = Object.keys(all).filter(afterSid); const un = i => !!persist.endings[i];
    head.textContent = `圖鑑・後日談 ${ids.filter(un).length} / ${ids.length}`; g.classList.add('ends', 'afters');
    AFTER_GROUPS.forEach(([k, label]) => {
      const list = ids.filter(i => afterGroup(i) === k); if (!list.length) return;
      const h = document.createElement('h3'); h.className = 'agh'; h.innerHTML = `${label}<small>${list.filter(un).length} / ${list.length}</small>`; g.appendChild(h);
      list.forEach(id => { const d = document.createElement('div'); if (un(id)) { const t = (S.scenes[afterSid(id)].title || '').replace(/^後日談・/, ''); d.innerHTML = `${t}<small>結局「${all[id].title || ''}」之後・點一下閱讀</small>`; d.onclick = () => playAfter(id, 'gal'); } else { d.textContent = '？？？'; d.className = 'lock'; } g.appendChild(d); });
    });
  }
  if (tab === 'who') P.LEADS.forEach(x => { const d = document.createElement('div'); const known = persist.met[x] || P.PUBLIC.includes(x); d.textContent = known ? P.NAMES[x] + '（' + (P.GUIDES.includes(x) ? '嚮導' : '哨兵') + '）' : '？？？'; g.appendChild(d); });
  p.querySelector('.x').onclick = () => p.classList.remove('on'); p.classList.add('on');
}
function setPanel() {
  const p = $('#panel'); p.innerHTML = `<button class="x">✕</button><h1>設定</h1><div class="set">
  <label>文字速度 <input type="range" min="10" max="120" value="${cfg.speed}" id="s1"></label>
  <label>自動播放間隔 <input type="range" min="600" max="4000" value="${cfg.autoMs}" id="s2"></label>
  <label>音樂音量 <input type="range" min="0" max="100" value="${cfg.vol * 100}" id="s3"></label></div>`;
  p.querySelector('#s1').oninput = e => { cfg.speed = +e.target.value; sc(); };
  p.querySelector('#s2').oninput = e => { cfg.autoMs = +e.target.value; sc(); };
  p.querySelector('#s3').oninput = e => { cfg.vol = e.target.value / 100; audio.volume = cfg.vol; sc(); };
  function sc() { localStorage.setItem(LS + 'cfg', JSON.stringify(cfg)); }
  p.querySelector('.x').onclick = () => p.classList.remove('on'); p.classList.add('on');
}
// t384u：好感度（關係）檢視——只顯示已相遇的人；沒見過的一律「？？？」
function relPanel() {
  if (!E || !E.v) return;
  const v = E.v, p = $('#panel');
  const stg = x => v['lover_' + x] ? '戀人' : ['初識', '熟悉', '親近', '曖昧'][Math.min(3, v['tier_' + x] || 0)];
  const met = P.LEADS.filter(x => v['met_' + x]);
  const unmet = P.LEADS.length - met.length;
  met.sort((a, b) => (!!v['lover_' + b] - !!v['lover_' + a]) || ((v['tier_' + b] || 0) - (v['tier_' + a] || 0)) || ((v['aff_' + b] || 0) - (v['aff_' + a] || 0)));
  const l = v.load || 0, nl = met.filter(x => v['lover_' + x]).length;
  const day = v.day ? `第${['', '一', '二', '三', '四', '五'][v.act] || v.act}幕・第 ${v.day} 天` : '序章';
  let h = `<button class="x">✕</button><h1>好感度</h1><div class="rel-top"><span>${day}</span><span class="rl">負荷 <b>${l}</b><i class="rb"><i style="width:${Math.min(100, l)}%"></i></i></span><span>戀人 ${nl} 位</span></div><div class="rel">`;
  met.forEach(x => {
    const a = v['aff_' + x] || 0, k = Math.max(0, Math.min(5, Math.floor(a / 12))), g = P.GUIDES.includes(x), lv = !!v['lover_' + x];
    h += `<div class="rc${lv ? ' lv' : ''}"><div class="rn">${P.NAMES[x]}<small>${g ? '嚮導' : '哨兵'}</small><em>${stg(x)}</em></div>`
      + `<div class="rh">${'♥'.repeat(k)}${'♡'.repeat(5 - k)}<span>好感 ${a}</span></div>`
      + `<div class="rb"><i style="width:${Math.min(100, Math.round(a / 60 * 100))}%"></i></div>`
      + (g ? `<div class="rf">疲勞 ${v['gfat_' + x] || 0}${(v['gfat_' + x] || 0) >= 70 ? '（今天不能疏導）' : ''}</div>` : '<div class="rf">哨兵・不能疏導</div>') + '</div>';
  });
  for (let i = 0; i < unmet; i++) h += '<div class="rc unk"><div class="rn">？？？</div></div>';
  h += '</div><p class="rel-note">好感只看得見大概的溫度。還沒遇見的人，名字會在相遇以後出現。</p>';
  p.innerHTML = h; p.querySelector('.x').onclick = () => p.classList.remove('on'); p.classList.add('on'); p.scrollTop = 0;
}
function gameMenu() {
  const m = $('#menu'); m.innerHTML = '<h2>選單</h2>';
  [['存檔', () => slotPanel('save')], ['讀檔', () => slotPanel('load')], ['對話紀錄', logPanel], ['好感度', relPanel], ['圖鑑', () => galPanel()], ['設定', setPanel], ['回到標題', toTitle], ['返回遊戲', null]].forEach(([t, f]) => {
    const d = document.createElement('div'); d.className = 'it'; d.textContent = t; d.onclick = e => { e.stopPropagation(); m.classList.remove('on'); if (f) f(); else if (cur && cur.type === 'menu') showMenu(cur); else if (cur && cur.type === 'choice') showChoices(cur); }; m.appendChild(d);
  });
  m.classList.add('on');
}
function qOn(q, on) { const b = document.querySelector(`#qbar [data-q=${q}]`); if (b) b.classList.toggle('on', on); }
document.querySelectorAll('#qbar button').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation(); const q = b.dataset.q;
  if (q === 'prev') prevChoice(); else if (q === 'save') slotPanel('save'); else if (q === 'load') slotPanel('load'); else if (q === 'log') logPanel(); else if (q === 'rel') relPanel(); else if (q === 'menu') gameMenu();
  else if (q === 'auto') { auto = !auto; qOn('auto', auto); if (auto && !typing) advance(); }
  else if (q === 'skip') { skip = !skip; qOn('skip', skip); if (skip) advance(); }
  else if (q === 'hide') { hidden = true; $('#textbox').classList.add('hidden'); $('#qbar').style.display = 'none'; }
}));
stage.addEventListener('click', e => {
  if ($('#title').classList.contains('on') || $('#panel').classList.contains('on')) return;
  if (hidden) { hidden = false; $('#textbox').classList.remove('hidden'); $('#qbar').style.display = ''; return; }
  if ($('#choices').classList.contains('on') || $('#menu').classList.contains('on')) return;
  if (auto) { auto = false; qOn('auto', false); }
  advance();
});
function lastLog() { const l = (E && E.v.log || []).slice(-1)[0]; return l ? { t: l[1], n: l[0] } : null; }
function dispText() { return { t: $('#text').dataset.full || $('#text').textContent, n: $('#namebox').textContent, mono: $('#textbox').classList.contains('mono') }; }
function setDisp(d) { if (!d) return; $('#namebox').textContent = d.n || ''; $('#textbox').classList.toggle('mono', !!d.mono); type(d.t || '', 0); $('#text').dataset.full = d.t || ''; }
// ===== 上個選項（t373u）：每個選擇點出現時記錄完整狀態 =====
let CH = []; const CH_MAX = 30;
function chKey(snap) { const p = snap && snap.pending; if (!p) return ''; if (p.type === 'choice') return 'c:' + JSON.stringify(p.at); return 'm:' + p.kind + ':' + (snap.v && snap.v.day) + ':' + (snap.v && snap.v.phase); }
function chPush() {
  if (!E || !E.pending || !['choice', 'menu'].includes(E.pending.type)) return;
  const snap = slim(E.snapshot(), 40); snap.disp = dispText(); const k = chKey(snap);
  if (CH.length && CH[CH.length - 1].k === k) { CH[CH.length - 1].snap = snap; chSync(); return; }
  CH.push({ k, snap }); if (CH.length > CH_MAX) CH.splice(0, CH.length - CH_MAX); chSync();
}
function chAvail() {
  if (!E || !E.pending) return 0;
  const onChoice = ['choice', 'menu'].includes(E.pending.type);
  if (onChoice && CH.length && CH[CH.length - 1].k === chKey({ pending: E.pending, v: E.v })) return CH.length - 1;
  return CH.length;
}
function chSync() { const b = document.querySelector('#qbar [data-q=prev]'); if (b) b.disabled = chAvail() < 1; }
function prevChoice() {
  if (!E || chAvail() < 1) { toast('沒有可以返回的選項了'); return; }
  const onChoice = E.pending && ['choice', 'menu'].includes(E.pending.type);
  if (onChoice && CH.length && CH[CH.length - 1].k === chKey({ pending: E.pending, v: E.v })) CH.pop();
  const t = CH.pop(); if (!t) return;
  clearTimeout(autoT); clearInterval(typing); typing = null; pages = []; auto = false; skip = false; qOn('auto', false); qOn('skip', false);
  $('#panel').classList.remove('on');
  const cp = JSON.parse(JSON.stringify(t.snap));
  const p = E.restore(cp);
  redraw(); show(p); if (p && ['choice', 'menu'].includes(p.type)) setDisp(cp.disp); chSync();
  ui.autosave();
}
function chSaveInto(o) { o.ch = CH; }
function chLoadFrom(o) { CH = (o && Array.isArray(o.ch)) ? o.ch.slice(-CH_MAX) : []; chSync(); }
function startEngine() { E = new P.Engine(S, ui); }
function toTitle() { $('#menu').classList.remove('on'); $('#choices').classList.remove('on'); $('#title').classList.add('on'); playBgm('bgm_title_dreams'); }
$('#b-new').onclick = () => { $('#title').classList.remove('on'); CH = []; startEngine(); show(E.start()); hud(); };
$('#b-cont').onclick = () => { let best = null; for (let i = 0; i < 5; i++) { const s = readSlot('auto' + i); if (s && (!best || s.meta.t > best.meta.t)) best = s; } for (let i = 1; i <= 24; i++) { const s = readSlot(String(i)); if (s && (!best || s.meta.t > best.meta.t)) best = s; } if (!best) return toast('沒有存檔'); $('#title').classList.remove('on'); startEngine(); chLoadFrom(best); const r = E.restore(best.snap); redraw(); show(r); if (r && ['choice', 'menu'].includes(r.type)) setDisp(best.disp || lastLog()); chSync(); };
$('#b-load').onclick = () => slotPanel('load');
$('#b-gal').onclick = () => galPanel();
$('#b-set').onclick = setPanel;
try { compactSaves(false); } catch (e) {}
fetch('data/script.json?v=__VER__').then(r => r.json()).then(d => { S = d; toTitle(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
window.__ui = { get E() { return E; }, CH() { return CH; } };
})();
