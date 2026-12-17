/* 《燈火未眠・另一盞燈》平行篇引擎（UI 無關，node 測試可用） */
(function (root) {
'use strict';
const LEADS = ['kael','rowan','cecil','elio','orion','ash','leo','silas','noa','vex','arno','rainer','theo','cassian','ivan','zane','sol'];
const GUIDES = ['rowan','cecil','elio','orion','noa','arno','rainer','theo','cassian'];
const SENTINELS = LEADS.filter(x => !GUIDES.includes(x));
const PUBLIC = ['kael','rowan'];
const NAMES = { kael:'凱爾', rowan:'洛恩', cecil:'塞西爾', elio:'艾利歐', orion:'奧瑞恩', ash:'艾許', leo:'利奧', silas:'塞拉斯', noa:'諾亞', vex:'維克斯', arno:'亞諾',
  rainer:'雷納', theo:'希歐', cassian:'卡西恩', ivan:'伊凡', zane:'澤恩', sol:'索爾',
  yasi:'亞思', sophia:'蘇菲亞', lily:'莉莉', marcus:'馬可斯', julian:'朱利安', vaughn:'范恩署長', evelyn:'伊芙琳', mora:'莫拉', hana:'漢娜', tobi:'托比', extra:'' };
const HEART = { kael:'silver_gray', rowan:'hearth_red', cecil:'blue', elio:'green', orion:'purple', ash:'gold', leo:'orange', silas:'white', noa:'pink', vex:'black', arno:'brown',
  rainer:'wine', theo:'lemon', cassian:'indigo', ivan:'coral', zane:'teal', sol:'olive' };
const COLOR_NAME = { silver_gray:'銀灰', hearth_red:'爐火的紅', blue:'藍', green:'綠', purple:'紫', gold:'金', orange:'橘', white:'白', pink:'粉', black:'黑', brown:'棕', wine:'酒紅', lemon:'檸檬黃', indigo:'靛', coral:'珊瑚', teal:'青', olive:'橄欖' };
const COLOR_HEX = { silver_gray:'#c9cdd6', hearth_red:'#d9483b', blue:'#3d7fd9', green:'#4fae6a', purple:'#9b62d6', gold:'#e2b84a', orange:'#ef8a33', white:'#f4f1ea', pink:'#ef8fb5', black:'#2a2730', brown:'#9a6a43',
  wine:'#8e2343', lemon:'#f0dd5a', indigo:'#3b3f9c', coral:'#f2826a', teal:'#2aa8a0', olive:'#7d8a3c', red:'#c8322b' };
// 自由行動地點（一人一處）。day＝最早出現的日子；flag＝需要的旗標
const LOC = {
  kael:{ name:'訓練場', bg:'bg_training_yard_day', day:1 },
  rowan:{ name:'燈屋・廚房', bg:'bg_seawall_house_kitchen_day', day:1 },
  elio:{ name:'醫療室', bg:'bg_medbay_day', day:1 },
  cecil:{ name:'嚮導塔・辦公室', bg:'bg_cecil_office', day:2 },
  orion:{ name:'東海堤', bg:'bg_sea_wall_dusk', day:3 },
  ash:{ name:'燈屋・院子', bg:'bg_seawall_house_yard_day', day:2 },
  leo:{ name:'燈屋・屋頂', bg:'bg_hq_roof_day', day:2 },
  silas:{ name:'禮拜堂', bg:'bg_chapel_day', day:4 },
  noa:{ name:'舊港酒吧', bg:'bg_noa_bar_day', day:5 },
  vex:{ name:'牆外・燈塔營地', bg:'bg_lighthouse_camp_dusk', day:9, flag:'vex_unlocked' },
  arno:{ name:'研究部檔案室', bg:'bg_archive_night', day:3, flag:'arno_met_main' },
  rainer:{ name:'燈屋・二樓練習室', bg:'bg_seawall_house_study_day', day:2 },
  theo:{ name:'市場・香料舖', bg:'bg_market_day', day:3 },
  cassian:{ name:'燈屋・地下室', bg:'bg_noa_cellar', day:4 },
  ivan:{ name:'燈屋・工具間', bg:'bg_seawall_house_porch_day', day:4, flag:'ivan_met_main' },
  zane:{ name:'東牆牆頂', bg:'bg_city_wall_top_dusk', day:2 },
  sol:{ name:'士兵墓園', bg:'bg_cemetery_soldiers', day:3 },
};
const ACT_END = { 1: 14, 2: 28, 3: 42, 4: 56, 5: 70 };
const DAILY_LOAD = 7;

function deepClone(o) { return JSON.parse(JSON.stringify(o)); }

class Engine {
  constructor(script, ui, opts) {
    this.S = script; this.ui = ui || {}; this.opts = opts || {};
    this.rng = (opts && opts.rng) || Math.random;
    this.F = this.makeF();
    this.index();
  }
  index() {
    this.byDay = {}; this.tracks = {}; this.pools = {};
    for (const [id, sc] of Object.entries(this.S.scenes)) {
      const m = sc.meta || {};
      if (m.day != null) { const k = m.day + ':' + (m.slot || 'morning'); (this.byDay[k] = this.byDay[k] || []).push(id); }
      if (m.track) { const k = m.track[0] + ':' + (m.at || 'day'); (this.tracks[k] = this.tracks[k] || []).push([m.track[1], id]); }
      if (m.pool) (this.pools[m.pool] = this.pools[m.pool] || []).push(id);
    }
    for (const k in this.tracks) this.tracks[k].sort((a, b) => a[0] - b[0]);
    for (const k in this.byDay) this.byDay[k].sort((a, b) => ((this.S.scenes[b].meta.priority || 0) - (this.S.scenes[a].meta.priority || 0)));
  }
  makeF() {
    const E = this;
    return {
      met: x => !!E.v['met_' + x], lover: x => !!E.v['lover_' + x], seen: x => !!E.v.seen[x],
      tier: x => E.v['tier_' + x] || 0, aff: x => E.v['aff_' + x] || 0, chance: p => E.rng() < p,
      guide: x => GUIDES.includes(x), sentinel: x => SENTINELS.includes(x), flag: x => !!E.v[x],
      count: x => (E.v['sex_' + x] || 0), none: () => false,
      pairkey: (a, b) => [a, b].sort().join('_'),
      nlovers: () => LEADS.filter(x => E.v['lover_' + x]).length,
      ncolors: () => (E.v.colors || []).length,
      top: (kind, k, not) => { const L = (kind === 'guide' ? GUIDES : kind === 'sentinel' ? SENTINELS : LEADS).filter(x => E.v['met_' + x] && (kind !== 'lover' || E.v['lover_' + x]) && x !== not && !(x === 'arno' && !E.v.a1_arno_truth) && !(E.v['away_' + x] >= E.v.day)); L.sort((a, b) => (E.v['aff_' + b] || 0) - (E.v['aff_' + a] || 0)); return L[k || 0] || null; },
    };
  }
  newState() {
    const v = { day: 0, act: 0, phase: 'prologue', load: 40, seen: {}, poolSeen: {}, colors: [], names: {}, door_open: 0, self_count: 0, log: [], diary: [] };
    for (const x of LEADS) { v['aff_' + x] = 0; v['tier_' + x] = 0; v['gfat_' + x] = 0; v['sex_' + x] = 0; }
    return v;
  }
  ev(expr) {
    if (!expr) return true;
    try { return !!(new Function('v', 'F', 'return (' + expr + ');'))(this.v, this.F); }
    catch (e) { this.err('expr: ' + expr + ' ' + e.message); return false; }
  }
  val(expr) { try { return (new Function('v', 'F', 'return (' + expr + ');'))(this.v, this.F); } catch (e) { this.err('val ' + expr); return 0; } }
  err(m) { (this.errors = this.errors || []).push(m); if (this.ui.error) this.ui.error(m); }
  // ===== lifecycle
  replay(sid) { this.v = this.newState(); this.v._replay = 1; this.frames = []; this.calls = []; this.tmp = null; this.pending = null; this.play(sid); return this.run(); }
  // t391u 後日談：結局之後的故事。不存檔（_replay）；人物名稱全開；{n}{m}{s} 由結局當下的對象帶入
  replayAfter(sid, who) { this.v = this.newState(); this.v._replay = 1; this.v._after = 1; this.v._date = '後日談'; for (const x of LEADS) this.v['met_' + x] = true; const w = Array.isArray(who) ? who : []; if (w[0]) this.v._target = w[0]; if (w[1]) this.v._target2 = w[1]; if (w[2]) this.v._target3 = w[2]; this.frames = []; this.calls = []; this.tmp = null; this.pending = null; this.play(sid); return this.run(); }
  start() { this.v = this.newState(); this.frames = []; this.calls = []; this.tmp = null; this.pending = null; this.play('PROLOGUE'); return this.run(); }
  scene(id) { return id === '_tmp' ? this.tmp : this.S.scenes[id]; }
  clearStage() { const v = this.v; if (!v) return; const had = (v._spr && Object.keys(v._spr).length) || v._cg; v._spr = {}; v._cg = null; if (had && this.ui.stage) this.ui.stage(); }
  play(id) {
    const sc = this.scene(id);
    if (!sc) { this.err('no scene ' + id); return; }
    if (id !== '_tmp') this.v.seen[id] = true;
    // t396u：不是被 @call 進來的場景＝新的一場戲 → 清掉上一場殘留的立繪與 CG（避免「不是他的戲份他上場了」）
    if (!this.calls.length) this.clearStage();
    this.frames = [{ sid: id, path: [], i: 0 }];
    if (this.ui.sceneStart) this.ui.sceneStart(id, sc);
  }
  opsAt(fr) {
    let ops = this.scene(fr.sid).ops;
    for (const [oi, b] of fr.path) { const op = ops[oi]; ops = op.t === 'if' ? (b === -1 ? op.else : op.br[b][1]) : op.opts[b].ops; }
    return ops;
  }
  // run until something needs the player. returns event
  run() {
    let guard = 0;
    while (guard++ < 100000) {
      if (this.pending) return this.pending;
      if (!this.frames.length) {
        if (this.calls.length) { const c = this.calls.pop(); this.frames = c; continue; }
        this.clearStage(); // t396u：一場戲演完回到選單／下一時段時，人物退場
        const e = this.advance(); if (e) return e; continue;
      }
      const fr = this.frames[this.frames.length - 1];
      const ops = this.opsAt(fr);
      if (fr.i >= ops.length) { this.frames.pop(); continue; }
      const op = ops[fr.i];
      const r = this.exec(op, fr);
      if (r) return r;
    }
    this.err('run guard'); return { type: 'error' };
  }
  text(t) {
    const fb = this.v._after ? '他' : '';
    return t.replace(/\{n\}/g, NAMES[this.v._target] || fb).replace(/\{m\}/g, NAMES[this.v._target2] || fb).replace(/\{s\}/g, NAMES[this.v._target3] || fb).replace(/\{load\}/g, String(this.v.load));
  }
  label(who) {
    if (this.v.names[who] != null) return this.v.names[who];
    if (LEADS.includes(who) && !PUBLIC.includes(who) && !this.v['met_' + who]) return '？？？';
    return NAMES[who] != null ? NAMES[who] : who;
  }
  exec(op, fr) {
    const v = this.v;
    switch (op.t) {
      case 'say': case 'nar': case 'mono': {
        fr.i++;
        const ev = { type: op.t, text: this.text(op.text), who: op.who, name: op.who ? this.label(op.who) : '', w: op.w, key: fr.sid + '/' + JSON.stringify(fr.path) + '/' + (fr.i - 1) };
        v.log.push([ev.name, ev.text]); if (v.log.length > 300) v.log.shift();
        this.pending = ev; return ev;
      }
      case 'if': {
        let k = op.br.findIndex(b => this.ev(b[0]));
        fr.i++;
        if (k >= 0) this.frames.push({ sid: fr.sid, path: fr.path.concat([[fr.i - 1, k]]), i: 0 });
        else if (op.else) this.frames.push({ sid: fr.sid, path: fr.path.concat([[fr.i - 1, -1]]), i: 0 });
        return null;
      }
      case 'choice': {
        const items = op.opts.map((o, k) => ({ k, text: this.text(o.text), ok: this.ev(o.cond) })).filter(x => x.ok);
        if (!items.length) { fr.i++; return null; }
        this.pending = { type: 'choice', items, at: { sid: fr.sid, path: fr.path, i: fr.i } };
        return this.pending;
      }
      case 'set': {
        const cur = v[op.var] == null ? 0 : v[op.var]; const val = this.val(op.e);
        v[op.var] = op.op === '=' ? val : op.op === '+=' ? cur + val : cur - val; fr.i++; return null;
      }
      case 'jump': this.frames = []; this.calls = []; this.play(op.id); return null;
      case 'call': fr.i++; this.calls.push(this.frames); this.frames = []; this.play(op.id); return null;
      case 'return': this.frames = []; return null;
      case 'met': v['met_' + op.id] = true; fr.i++; if (this.ui.met) this.ui.met(op.id); return null;
      case 'name': v.names[op.id] = op.label == null ? undefined : op.label; if (op.label == null) delete v.names[op.id]; fr.i++; return null;
      case 'aff': { const id = (op.id[0] === '_' ? v[op.id] : op.id); v['aff_' + id] = (v['aff_' + id] || 0) + op.n; } fr.i++; return null;
      case 'tier': { const id = (op.id[0] === '_' ? v[op.id] : op.id); v['tier_' + id] = Math.max(v['tier_' + id] || 0, op.n); } fr.i++; return null;
      case 'lover': v['lover_' + op.id] = true; v['tier_' + op.id] = Math.max(v['tier_' + op.id], 4); fr.i++; return null;
      case 'load': v.load = Math.max(0, Math.min(130, v.load + op.n)); fr.i++; if (this.ui.hud) this.ui.hud(); return null;
      case 'purify': this.purify(op.ids.map(x => x[0] === '_' ? v[x] : x).filter(Boolean), op.depth); fr.i++; return null;
      case 'intimate': for (const x of op.ids.map(y => y[0] === '_' ? v[y] : y).filter(Boolean)) {
          if (x === 'arno' && !v.a1_arno_truth) this.err('arno intimacy before truth @' + fr.sid);
          if (!v['met_' + x] && !PUBLIC.includes(x)) this.err('intimate with unmet ' + x + ' @' + fr.sid);
          v['sex_' + x] = (v['sex_' + x] || 0) + 1;
        } fr.i++; return null;
      case 'callx': {
        fr.i++; const raw = String(this.val(op.e) || '');
        let id = this.pools[raw] ? this.poolPick(raw) : raw.toUpperCase();
        if (!id || !this.S.scenes[id]) id = op.fb === '-' ? null : op.fb;
        if (id) { this.calls.push(this.frames); this.frames = []; this.play(id); }
        return null;
      }
      case 'jumpx': {
        let id = String(this.val(op.e) || '').toUpperCase();
        if (!this.S.scenes[id]) id = op.fb;
        this.frames = []; this.calls = []; this.play(id); return null;
      }
      case 'color': {
        fr.i++;
        const lead = LEADS.find(x => HEART[x] === op.id);
        if (lead && !v['lover_' + lead]) { this.err('color before lover: ' + op.id + ' @' + fr.sid); return null; }
        if (!v.colors.includes(op.id)) v.colors.push(op.id);
        if (this.ui.color) { this.pending = { type: 'fx', fx: 'color', id: op.id }; return this.pending; }
        return null;
      }
      case 'ending': {
        fr.i++; this.frames = []; this.calls = [];
        this.pending = { type: 'ending', id: op.id, title: op.title }; return this.pending;
      }
      case 'next_day': fr.i++; v.phase = 'night_done'; return null;
      case 'act': v.act = op.n; fr.i++; return null;
      case 'after_end': this.frames = []; this.calls = []; this.pending = { type: 'afterend' }; return this.pending;
      case 'end': this.frames = []; this.calls = []; this.pending = { type: 'tobe' }; return this.pending;
      case 'diary': v.diary.push([v.day, op.text]); fr.i++; return null;
      case 'wait': case 'fade': case 'flash': case 'shake': case 'sfx':
      case 'bg': case 'show': case 'hide': case 'cg': case 'bgm': case 'amb': case 'title': case 'date': case 'chapter':
        fr.i++;
        if (op.t === 'bg') { v._bg = op.id; v._spr = {}; v._cg = null; }
        if (op.t === 'show') { v._spr = v._spr || {}; v._spr[op.id] = [op.outfit, op.pos]; }
        if (op.t === 'hide') { if (op.id === 'all') v._spr = {}; else if (v._spr) delete v._spr[op.id]; }
        if (op.t === 'cg') v._cg = op.id;
        if (op.t === 'bgm') v._bgm = op.id;
        if (op.t === 'date') v._date = op.text;
        if (this.ui.fx) { const r = this.ui.fx(op); if (r) { this.pending = r; return r; } }
        return null;
      default: this.err('op ' + op.t); fr.i++; return null;
    }
  }
  next() { this.pending = null; return this.run(); }
  choose(k) {
    const p = this.pending; if (!p || p.type !== 'choice') return this.run();
    const fr = this.frames[this.frames.length - 1];
    this.pending = null; fr.i++;
    this.frames.push({ sid: fr.sid, path: fr.path.concat([[fr.i - 1, k]]), i: 0 });
    return this.run();
  }
  // ===== 疏導規則：只有嚮導降負荷；一位＝小降；兩位＝完整；哨兵不降
  purify(ids, depth) {
    const v = this.v; const g = ids.filter(x => GUIDES.includes(x));
    if (!g.length) return 0;
    const before = v.load; const floor = Math.max(5, 3 * (v.act || 1));
    if (g.length === 1) v.load = Math.max(floor, v.load - ({ hand: 6, kiss: 8 }[depth] || 10));
    else v.load = (depth === 'hand') ? Math.max(floor, v.load - 25) : (depth === 'kiss') ? Math.max(floor, v.load - 35) : Math.max(floor, Math.min(v.load, 12));
    g.forEach((x, i) => { v['gfat_' + x] = Math.min(100, (v['gfat_' + x] || 0) + (i === 0 ? 12 : 8)); });
    if (g.length >= 2) v.guided_day = v.day;
    if (this.ui.hud) this.ui.hud();
    return before - v.load;
  }
  // ===== 一天的循環
  mainFor(slot) {
    const list = this.byDay[this.v.day + ':' + slot] || [];
    return list.find(id => !this.v.seen[id] && this.ev(this.S.scenes[id].meta.when));
  }
  poolPick(name) {
    const list = this.pools[name]; if (!list || !list.length) return null;
    const ok = list.filter(id => this.ev(this.S.scenes[id].meta.when));
    if (!ok.length) return null;
    const ps = this.v.poolSeen[name] = this.v.poolSeen[name] || [];
    let fresh = ok.filter(id => !ps.includes(id));
    if (!fresh.length) { this.v.poolSeen[name] = []; fresh = ok; }
    const id = fresh[Math.floor(this.rng() * fresh.length)];
    this.v.poolSeen[name].push(id); return id;
  }
  freshPick(name) {
    const list = this.pools[name]; if (!list) return null;
    const ok = list.filter(id => !this.v.seen[id] && this.ev(this.S.scenes[id].meta.when));
    return ok.length ? ok[Math.floor(this.rng() * ok.length)] : null;
  }
  trackNext(lead, at) {
    const list = this.tracks[lead + ':' + at] || [];
    for (const [, id] of list) {
      if (this.v.seen[id]) continue;
      if (this.ev(this.S.scenes[id].meta.when)) return id;
    }
    return null;
  }
  locOpen(x) {
    const L = LOC[x]; if (!L) return false;
    if (this.v.day < L.day) return false;
    if (L.flag && !this.v[L.flag]) return false;
    if (this.v['away_' + x] && this.v['away_' + x] >= this.v.day) return false;
    return true;
  }
  advance() {
    const v = this.v;
    if (v.phase === 'actstart') v.phase = 'night_done';
    if (v.phase === 'prologue' || v.phase === 'night_done') {
      if (v.act && ACT_END[v.act] && v.day >= ACT_END[v.act] && v.phase === 'night_done' && !v._actOpened) {
        const nx = 'ACT' + (v.act + 1) + '_START';
        if (this.S.scenes[nx] && !v.seen[nx]) { v.phase = 'actstart'; v._actOpened = true; this.play(nx); return null; }
        this.pending = { type: 'tobe' }; return this.pending;
      }
      v.day += 1; v._actOpened = false; if (!v.act) v.act = 1; v.phase = 'morning';
      for (const x of GUIDES) v['gfat_' + x] = Math.max(0, (v['gfat_' + x] || 0) - 10);
      v.load = Math.min(130, v.load + DAILY_LOAD);
      for (const k of Object.keys(v)) if (/^(hh_|nh_)/.test(k) || k === 'hub_q' || k === 'night_q' || k === 'eve_q') delete v[k];
      this.autosave();
      const id = this.mainFor('morning') || (v.day % 2 === 0 ? this.trackNext('house', 'morning') : null) || this.poolPick('morning');
      // t388u：前一晚叫了誰進房，隔天早上會有「另一個人」的反應（嫉妒、警告、玩笑、同盟）
      const ln = v._lastNight; delete v._lastNight;
      const rx = (ln && v.day >= 4 && !(v.day >= 43 && v.day <= 46) && v.day < 68) ? this.freshPick('react_' + ln) : null;
      if (rx && id) { const d0 = (this.S.scenes[id].ops || []).find(o => o.t === 'date'); this.tmp = { title: this.S.scenes[id].title, meta: {}, ops: (d0 ? [Object.assign({}, d0)] : []).concat([{ t: 'call', id: rx }, { t: 'call', id }]) }; this.play('_tmp'); return null; }
      if (rx) { this.play(rx); return null; }
      if (id) { this.play(id); return null; }
    }
    if (v.phase === 'morning') {
      v.phase = 'day';
      const id = this.mainFor('day');
      if (id) { this.play(id); v.phase = 'day_done'; return null; }
      if (v.load >= 100 && this.S.scenes.COLLAPSE) { this.play(this.poolPick('collapse') || 'COLLAPSE'); v.phase = 'day_done'; return null; }
      return this.hubMenu();
    }
    if (v.phase === 'day_done' || v.phase === 'day') {
      v.phase = 'evening';
      const id = this.mainFor('evening');
      if (id) { this.play(id); v.phase = 'evening_done'; return null; }
      if (v.load >= 100 && this.S.scenes.COLLAPSE) { this.play(this.poolPick('collapse') || 'COLLAPSE'); v.phase = 'evening_done'; return null; }
      // t388u：燈屋的晚餐桌——兩到四個人同桌的群戲（依旗標與相遇），之後才是疏導
      const sup = this.freshPick('supper');
      if (sup) { v.phase = 'supper'; this.play(sup); return null; }
      return this.purifyMenu();
    }
    if (v.phase === 'supper') { v.phase = 'evening'; return this.purifyMenu(); }
    if (v.phase === 'evening' || v.phase === 'evening_done') {
      v.phase = 'night';
      const id = this.mainFor('night');
      if (id) { this.play(id); v.phase = 'night_done'; return null; }
      return this.nightMenu();
    }
    if (v.phase === 'night') { v.phase = 'night_done'; return null; }
    this.err('phase ' + v.phase); v.phase = 'night_done'; return null;
  }
  hubMenu() {
    const items = [];
    for (const x of LEADS) {
      if (!this.locOpen(x)) continue;
      const known = this.v['met_' + x] || PUBLIC.includes(x);
      const hint = this.v['hh_' + x];
      items.push({ value: x, label: LOC[x].name, sub: hint ? '★ ' + hint : (known ? NAMES[x] : '（好像有人在）'), fresh: !!this.trackNext(x, 'day'), hot: !!hint });
    }
    items.sort((a, b) => (b.hot ? 1 : 0) - (a.hot ? 1 : 0));
    items.push({ value: '_rest', label: '待在燈屋，一個人', sub: '' });
    this.pending = { type: 'menu', kind: 'hub', title: this.v.hub_q ? '白天・' + this.v.hub_q : '白天・要去哪裡？', items }; return this.pending;
  }
  purifyMenu() {
    const items = GUIDES.filter(x => this.v['met_' + x] && !(this.v['away_' + x] >= this.v.day) && !(x === 'arno' && !this.v.a1_arno_truth)).map(x => ({ value: x, label: NAMES[x], sub: '疲勞 ' + (this.v['gfat_' + x] || 0), disabled: (this.v['gfat_' + x] || 0) >= 70, tier: this.v['tier_' + x] }));
    this.pending = { type: 'menu', kind: 'purify', title: '傍晚・' + (this.v.eve_q ? this.v.eve_q + '　' : '') + '疏導（負荷 ' + this.v.load + '）', items, max: 2 }; return this.pending;
  }
  nightMenu() {
    const items = LEADS.filter(x => this.v['met_' + x] && (this.v['tier_' + x] || 0) >= 1 && !(this.v['away_' + x] >= this.v.day)).map(x => ({ value: x, label: NAMES[x], sub: (this.v['nh_' + x] ? '★ ' + this.v['nh_' + x] + '・' : '') + (GUIDES.includes(x) ? '嚮導' : '哨兵'), fresh: !!this.trackNext(x, 'night'), hot: !!this.v['nh_' + x] }));
    const lv = items.filter(i => this.v['lover_' + i.value]);
    if (this.v.poly_ok && lv.length >= 2) items.push({ value: '_two', label: '叫兩個人', sub: '三個人的夜', fresh: lv.some(a => lv.some(b => a.value < b.value && this.trackNext('pair_' + a.value + '_' + b.value, 'night'))) });
    if (this.v.poly_ok && lv.length >= 3 && (this.v.act || 1) >= 4) items.push({ value: '_three', label: '叫三個人', sub: '四個人的夜', fresh: false });
    items.push({ value: '_alone', label: '一個人睡', sub: '點燈' });
    this.pending = { type: 'menu', kind: 'night', title: '夜・' + (this.v.night_q ? this.v.night_q + '　' : '') + '今晚叫誰進房？', items }; return this.pending;
  }
  depthOptions(sel) {
    const all = sel.length && sel.every(x => (this.v['tier_' + x] || 0) >= 3);
    const kiss = sel.length && sel.every(x => (this.v['tier_' + x] || 0) >= 2);
    return [{ value: 'hand', label: '只要手（表層）' }, { value: 'kiss', label: '額頭和吻（中層）', disabled: !kiss }, { value: 'all', label: '全部，皮膚也要（最深）', disabled: !all }];
  }
  pick(menu, value, extra) {
    const v = this.v; this.pending = null;
    if (menu === 'hub') {
      if (value === '_rest') { this.play(this.poolPick('rest') || 'REST'); v.phase = 'day_done'; return this.run(); }
      v._target = value;
      const id = this.trackNext(value, 'day') || this.poolPick('day_' + value) || this.poolPick('day_any');
      v['aff_' + value] += 2;
      const hint = v['hh_' + value];
      if (hint && id) { // t388u：跟著今天的線索去找他——先一句因由，再接他的那一場
        v['aff_' + value] += 1; v['clue_' + value] = (v['clue_' + value] || 0) + 1;
        const bg0 = (this.S.scenes[id].ops || []).find(o => o.t === 'bg');
        this.tmp = { title: this.S.scenes[id].title, meta: {}, ops: (bg0 ? [Object.assign({}, bg0)] : []).concat([{ t: 'mono', text: hint }, { t: 'call', id }]) };
        this.play('_tmp'); v.phase = 'day_done'; return this.run();
      }
      this.play(id); v.phase = 'day_done'; return this.run();
    }
    if (menu === 'purify') {
      const sel = value || []; const depth = extra || 'hand';
      v.phase = 'evening_done';
      if (!sel.length) { this.play(this.poolPick('purify_none') || 'PURIFY_NONE'); return this.run(); }
      for (const x of sel) v['aff_' + x] += sel[0] === x ? 2 : 1;
      if (depth === 'all') {
        const key = sel.length === 2 ? 'pair_' + sel.slice().sort().join('_') : null;
        if (key) { v._target = sel[0]; v._target2 = sel[1]; }
        const id = key ? this.freshPick(key) : this.trackNext(sel[0], 'purify');
        if (id) { v._target = sel[0]; v._target2 = sel[1]; this.play(id); return this.run(); }
      }
      // t384u：兩位嚮導一起疏導的故事場（一次性，先播沒看過的）
      if (sel.length === 2) {
        v._target = sel[0]; v._target2 = sel[1];
        const st = this.freshPick(depth === 'all' ? 'pstory_pair_all' : 'pstory_pair');
        if (st) {
          v._target = sel[0]; v._target2 = sel[1];
          this.tmp = { title: '疏導', meta: {}, ops: [{ t: 'call', id: st }, { t: 'purify', ids: sel, depth: depth === 'all' ? 'skin' : depth }] };
          this.play('_tmp'); return this.run();
        }
      }
      // 個人疏導故事：單一嚮導、非最深層時，優先播放尚未看過的故事場（一次性）
      if (sel.length === 1 && depth !== 'all') {
        const st = this.trackNext(sel[0], 'pstory');
        if (st) {
          v._target = sel[0]; v._target2 = null;
          this.tmp = { title: '疏導', meta: {}, ops: [{ t: 'call', id: st }, { t: 'purify', ids: sel, depth }] };
          this.play('_tmp'); return this.run();
        }
      }
      // 組合式疏導場
      const ops = [];
      const open = this.poolPick('purify_open_' + depth) || this.poolPick('purify_open_hand');
      v._target = sel[0]; v._target2 = sel[1] || null;
      if (open) ops.push({ t: 'call', id: open });
      for (const x of sel) { const s = this.poolPick('purify_' + x); if (s) ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(x) }, { t: 'call', id: s }); }
      const close = this.poolPick(sel.length === 2 ? 'purify_close_pair' : 'purify_close_one');
      ops.push({ t: 'purify', ids: sel, depth: depth === 'all' ? 'skin' : depth });
      if (close) ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(sel[0]) }, { t: 'call', id: close });
      this.tmp = { title: '疏導', meta: {}, ops }; this.play('_tmp'); return this.run();
    }
    if (menu === 'night') {
      v.phase = 'night_done';
      if (value === '_two') {
        v.phase = 'night';
        const items = LEADS.filter(x => v['lover_' + x] && !(v['away_' + x] >= v.day)).map(x => ({ value: x, label: NAMES[x], sub: GUIDES.includes(x) ? '嚮導' : '哨兵' }));
        this.pending = { type: 'menu', kind: 'night2', title: '夜・今晚，叫哪兩個人？', items, max: 2, min: 2 }; return this.pending;
      }
      if (value === '_three') {
        v.phase = 'night';
        const items = LEADS.filter(x => v['lover_' + x] && !(v['away_' + x] >= v.day)).map(x => ({ value: x, label: NAMES[x], sub: GUIDES.includes(x) ? '嚮導' : '哨兵' }));
        this.pending = { type: 'menu', kind: 'night3', title: '夜・今晚，叫哪三個人？', items, max: 3, min: 3 }; return this.pending;
      }
      if (value === '_alone') { this.play(this.poolPick('night_alone') || 'NIGHT_ALONE'); return this.run(); }
      v._target = value; v['aff_' + value] += 2; v._lastNight = value;
      const id = this.trackNext(value, 'night') || this.poolPick('night_' + value) || this.poolPick('night_any');
      this.play(id); return this.run();
    }
    if (menu === 'night2') {
      v.phase = 'night_done';
      const [a, b] = (Array.isArray(value) ? value : []).slice().sort();
      if (!a || !b) { this.play(this.poolPick('night_alone') || 'NIGHT_ALONE'); return this.run(); }
      v._target = a; v._target2 = b; v['aff_' + a] += 2; v['aff_' + b] += 2;
      const id = this.trackNext('pair_' + a + '_' + b, 'night');
      if (id) { this.play(id); return this.run(); }
      // 通用三人夜：開場＋兩人各自的故事片段（依人物）＋收尾
      const open = this.poolPick('trio_any'); const pa = this.poolPick('duo_' + a), pb = this.poolPick('duo_' + b);
      const close = this.poolPick('trio_close');
      const ops = [{ t: 'call', id: open }];
      const tcg = 'cg_end_three_' + a + '_' + b; if (this.S.assets && this.S.assets.cg && this.S.assets.cg[tcg]) ops.push({ t: 'cg', id: tcg });
      if (pa) ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(a) }, { t: 'set', var: '_target2', op: '=', e: JSON.stringify(b) }, { t: 'call', id: pa });
      if (pb) ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(b) }, { t: 'set', var: '_target2', op: '=', e: JSON.stringify(a) }, { t: 'call', id: pb });
      ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(a) }, { t: 'set', var: '_target2', op: '=', e: JSON.stringify(b) });
      if (this.S.assets && this.S.assets.cg && this.S.assets.cg[tcg]) ops.push({ t: 'cg', id: null });
      if (close) ops.push({ t: 'call', id: close });
      this.tmp = { title: '三個人的夜', meta: {}, ops }; this.play('_tmp'); return this.run();
    }
    if (menu === 'night3') {
      v.phase = 'night_done';
      const sel = (Array.isArray(value) ? value : []).slice();
      if (sel.length !== 3) { this.play(this.poolPick('night_alone') || 'NIGHT_ALONE'); return this.run(); }
      const [a, b, c] = sel; v._target = a; v._target2 = b; v._target3 = c; for (const x of sel) v['aff_' + x] += 2;
      const open = this.poolPick('quad_open'); const close = this.poolPick('quad_close');
      const ops = [{ t: 'call', id: open }];
      [[a, b], [b, c], [c, a]].forEach(([x, y]) => { const p = this.poolPick('duo_' + x); if (p) ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(x) }, { t: 'set', var: '_target2', op: '=', e: JSON.stringify(y) }, { t: 'call', id: p }); });
      ops.push({ t: 'set', var: '_target', op: '=', e: JSON.stringify(a) }, { t: 'set', var: '_target2', op: '=', e: JSON.stringify(b) }, { t: 'set', var: '_target3', op: '=', e: JSON.stringify(c) });
      if (close) ops.push({ t: 'call', id: close });
      this.tmp = { title: '四個人的夜', meta: {}, ops }; this.play('_tmp'); return this.run();
    }
    return this.run();
  }
  // ===== 存檔
  snapshot() { return deepClone({ v: this.v, frames: this.frames, calls: this.calls, tmp: this.tmp, pending: this.pending }); }
  // t388u：劇本改版後，舊存檔若停在被改過的場景中間，修正巢狀路徑（插入台詞造成的位移）；修不好就從該場景開頭重播
  repairStack(frames) {
    if (!frames || !frames.length) return frames;
    const sid = frames[0].sid; const sc = this.scene(sid);
    if (!sc) return [];
    const okAt = (ops, oi, b) => { const op = ops && ops[oi]; if (!op) return false; if (op.t === 'if') return b === -1 ? Array.isArray(op.else) : !!op.br[b]; if (op.t === 'choice') return !!op.opts[b]; return false; };
    const sub = (op, b) => op.t === 'if' ? (b === -1 ? op.else : op.br[b][1]) : op.opts[b].ops;
    let ops = sc.ops; const fixed = [];
    const deepest = frames[frames.length - 1].path || [];
    for (let lv = 0; lv < deepest.length; lv++) {
      let [oi, b] = deepest[lv]; let hit = okAt(ops, oi, b) ? 0 : null;
      if (hit === null) for (const d of [1, -1, 2, -2, 3, -3]) if (okAt(ops, oi + d, b)) { hit = d; break; }
      if (hit === null) return [{ sid, path: [], i: 0 }];
      oi += hit; fixed.push([oi, b]);
      const fr = frames.find(f => (f.path || []).length === lv); if (fr && hit) fr.i += hit;
      ops = sub(ops[oi], b);
    }
    for (const fr of frames) { const n = (fr.path || []).length; fr.path = fixed.slice(0, n); fr.sid = sid; }
    return frames;
  }
  restore(s) { const d = deepClone(s); this.v = d.v; this.frames = d.frames; this.calls = d.calls; this.tmp = d.tmp; this.pending = d.pending;
    try { this.frames = this.repairStack(this.frames); this.calls = (this.calls || []).map(c => this.repairStack(c)).filter(c => c && c.length); }
    catch (e) { this.frames = this.frames && this.frames.length ? [{ sid: this.frames[0].sid, path: [], i: 0 }] : []; }
    if (this.pending && this.pending.type === 'choice') { const fr = this.frames[this.frames.length - 1]; let ok = false; try { const op = fr && this.opsAt(fr)[fr.i]; ok = !!(op && op.t === 'choice'); } catch (e) {} if (!ok) this.pending = null; }
    if (this.pending && this.pending.type === 'tobe') this.pending = null; // 舊版「待續」存檔：新幕已上線就接著玩
    return this.pending || this.run(); }
  autosave() { if (this.ui.autosave) this.ui.autosave(); }
}
const api = { Engine, LEADS, GUIDES, SENTINELS, PUBLIC, NAMES, HEART, COLOR_NAME, COLOR_HEX, LOC, ACT_END };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PEngine = api;
})(this);
