'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { three, goldRate, fmt, rm, sen, P, C } = Calc;
const compute = x => { const c = Calc.compute(x); if (x.tbd) { c.ups.forEach(u => { u.pure = null; }); if (!P(x.total) && !P(x.round)) { c.round = 0n; c.total = c.sum; } } return c; }; // 金未定（x.tbd）：顾客还没决定升足还是结价，升足先空着，也不收尾数，845.80 就写 845.80（照他们手写的单）
const clone = x => JSON.parse(JSON.stringify(x));
const UNITS = ['gm', 'pcs', 'K', '尺'];
const SEED = []; // 网页版谁都打得开，所以不放顾客名单，要在手机上自己贴上
const seedCust = ({ name, alias, rate, up }) => ({ name, alias, rate, up });
const SY = (o, n) => { if (window.SYNC) SYNC.put(o, n); }; // 顾客名单改了，告诉网上（sync.js）

/* ---------- 存取 ---------- */
const N = window.Native;
const store = {
  load() { try { return JSON.parse((N ? N.load() : localStorage.getItem('sd')) || 'null'); } catch (e) { return null; } },
  save(d) { const s = JSON.stringify(d); if (N) return N.save(s); try { localStorage.setItem('sd', s); return true; } catch (e) { return false; } }
};
const today = () => { const d = new Date(); return [d.getDate(), d.getMonth() + 1, d.getFullYear()].map(x => String(x).padStart(2, '0')).join('/'); };
const nRow = u => ({ q: '', u: u || 'gm', p: '', t: '', g: '' });
const nUp = () => ({ k: '', w: '', pct: '', pure: '' });
const nSet = () => ({ k: '', w: '', tael: '', chq: false, pct: '', direct: '', amt: '' });
const blank = () => ({ id: Date.now(), cust: '', rate: '', up: false, no: '', date: today(), rows: [nRow()], W: '', sub: '', ups: [nUp()], sets: [nSet()], round: '', rs: '', total: '', chk: {} });
function up1(v) { // 1.0 版存的单转成新格式
  if (v.ups) return v;
  const n = Object.assign(blank(), { id: v.id, cust: v.cust, rate: v.rate, up: v.up, no: v.no, date: v.date, W: v.W, rows: v.rows.map(r => Object.assign(nRow(), r)) });
  Object.assign(n.sets[0], { w: v.J || '', tael: v.tael || '', pct: v.pct || '' });
  const s = SEED.find(s => s.old && s.old === n.cust && s.old !== 'Kak Eda'); if (s) n.cust = s.name;
  return n;
}
function load() {
  const d = store.load();
  if (!d) return { ver: 2, custs: SEED.map(seedCust), recs: [], cur: blank(), dirty: false };
  if (d.ver !== 2) {
    const custs = d.custs.map(c => { const s = SEED.find(s => s.old === c.name); return s ? Object.assign(seedCust(s), { rate: c.rate, up: c.up }) : Object.assign({ alias: '' }, c); });
    const eda = d.custs.find(c => c.name === 'Kak Eda');
    if (eda) SEED.filter(s => !s.old).forEach(s => custs.push(Object.assign(seedCust(s), { rate: eda.rate, up: eda.up })));
    d.custs = custs; d.recs = d.recs.map(up1); d.cur = up1(d.cur); d.ver = 2;
  }
  return d;
}
let db = load(), v = db.cur;
let cur = { t: 'row', i: 0, f: 'q' };
let mode = null; // null | 'pop' | 'check'
let pop = null, ci = 0, timer;
const persist = () => { clearTimeout(timer); db.cur = v; if (store.save(db) === false) toast('存不到手机，请检查空间'); };
const touch = () => { db.dirty = true; clearTimeout(timer); timer = setTimeout(persist, 250); };
const used = () => !!(v.cust || v.W || v.sub || v.total || v.rows.some(r => r.q || r.p || r.t) || v.ups.some(x => x.w || x.pure) || v.sets.some(x => x.w || x.tael || x.direct || x.amt));

/* ---------- 画面 ---------- */
let o;
/* 每行左边写什么：扫描的单跟纸上的 Item 号；同一行挤两个的写 7上、7下 */
function rowLabs(rows) {
  if (!rows.some(r => r.n)) return rows.map((r, i) => ({ t: '' + (i + 1), n: i + 1 }));
  let last = 0; rows.forEach((r, i) => { if (r.n) last = i; });
  let p = 0;
  return rows.map((r, i) => {
    if (!r.n) return i > last ? { t: '' + ++p, n: p } : { t: '新', n: 0 }; // 自己插进去的
    p = r.n;
    const g = rows.map((x, k) => x.n === r.n ? k : -1).filter(k => k >= 0), a = g.indexOf(i), L = g.length;
    return L < 2 ? { t: '' + r.n, n: r.n } : { t: r.n + (L === 2 ? '上下' : L === 3 ? '上中下' : '①②③④⑤⑥⑦⑧⑨')[a], n: r.n, two: true, a: a === 0, z: a === L - 1 };
  });
}
const lineNo = i => { const t = rowLabs(v.rows)[i].t; return t === '新' ? '新加的行' : `第 ${t} 行`; };
const commas = s => { const [a, ...b] = String(s).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (b.length ? '.' + b[0] : ''); };
const at = (t, i, f) => cur.t === t && cur.i === i && cur.f === f;
const cents = c => fmt(c).replace(/\.\d\d$/, x => `<i${x === '.00' ? ' class="z0"' : ''}>${x}</i>`); // 仙写小一点，.00 再淡一点
const hint = s => `<span class="hint">${s}</span>`;
/* 还没解决的问题：[格子, 要写什么]。照片那几行缺数量、单价、重量，或看不清的格子 */
const CELL = { q: '数量', p: '单价', g: '重量' };
function miss(x = v) {
  const L = [], add = (i, f, s) => { if (!L.some(y => y.i === i && y.f === f)) L.push({ i, f, s }); };
  x.rows.forEach((r, i) => { if (!r.ph || r.t) return; if (!r.q) add(i, 'q', '缺数量'); if (!r.p) add(i, 'p', '缺单价'); if (r.u !== 'gm' && !r.g) add(i, 'g', '缺重量'); });
  if (x.sc) x.sc.yel.forEach(y => { const [t, i, f] = y.split('.'); if (t === 'row' && x.rows[i]) add(+i, f, CELL[f] + '看不清'); });
  return L.sort((a, b) => a.i - b.i);
}
const asks = (x = v) => x.rows.filter(r => r.mk); // 写着退货的字，等人按「对了」
const held = (x = v) => miss(x).length + asks(x).length; // 还有几个问题；总数照样写，中间划一条线就是还不准（用户定的）
function draw(scroll) {
  o = compute(v);
  $('#cust').innerHTML = `<b>${v.cust ? esc(v.cust) : '填顾客名'}</b>`;
  $('#meta').innerHTML = v.rate ? `<em>× ${three(v.rate)}%</em>` : '';
  const lab = rowLabs(v.rows), wp = v.rows.some(r => r.ph); // 有称重照片的单，多一格小照片（weigh.js）；要一眼看整张就按「看单」（slip.js）
  document.body.classList.toggle('wp', wp); if (wp) loadThumbs();
  $('#rows').innerHTML = v.rows.map((r, i) => {
    const l = lab[i];
    const mi = r.neg ? '−' : '';
    const on = cur.t === 'row' && cur.i === i;
    const c = f => `<div class="cell${at('row', i, f) ? ' cur' : ''}" data-i="${i}" data-f="${f}">${f === 'q' && r.u !== 'gm' ? `<span class="pg${r.g ? '' : ' no'}${at('row', i, 'g') ? ' on' : ''}" data-i="${i}" data-f="g">${r.g || at('row', i, 'g') ? `(${esc(r.g || '')}gm)` : '＋重量'}</span>` : ''}<span>${f === 'q' && r.q ? mi : ''}${esc(r[f])}</span></div>`;
    const half = !r.t && ((r.q && !r.p) || (!r.q && r.p));
    const t = r.t ? (at('row', i, 't') ? mi + commas(r.t) : cents(o.lines[i])) : o.lines[i] !== null ? cents(o.lines[i]) : half && !on ? (r.q ? '缺单价' : '缺数量') : '';
    return `<div class="r${on ? ' on' : ''}${r.neg ? ' neg' : ''}${l.two ? ' two' + (l.a ? ' ta' : '') + (l.z ? ' tz' : '') : lab[i + 1] && lab[i + 1].two ? ' ptw' : ''}"><button class="no" data-row="${i}" aria-label="第${l.t}行${r.neg ? '退货' : ''}选项">${r.neg ? '退' : l.two ? l.n + `<small>${l.t.slice(-1)}</small>` : l.t}</button>${wp ? thumb(r, i) : ''}${c('q')}<button class="u" data-u="${i}">${r.u}</button>${c('p')}<div class="cell t${o.lines[i] === null && !r.t ? ' miss' : ''}${r.t ? ' man' : ''}${at('row', i, 't') ? ' cur' : ''}" data-i="${i}" data-f="t"><span>${t}</span></div></div>`;
  }).join('');

  const no = held(); document.body.classList.toggle('iss', !!no); document.body.classList.toggle('inrow', cur.t === 'row');
  const D = (t, i, f) => `data-c="${t}.${i}.${f}"`, K = (t, i, f) => at(t, i, f) ? ' cur' : '';
  // 可以手动改的两格金额（RM + 仙）
  const money = (raw, c, t, i, f, dash, cls = '') => {
    const ed = raw && at(t, i, f), m = raw ? ' man' : '';
    return `<div class="rt o${m}${K(t, i, f)}${cls}" ${D(t, i, f)}>${ed ? commas(raw) : c === null ? '' : rm(c)}</div><div class="z o${m}${cls}" ${D(t, i, f)}>${ed || c === null ? '' : dash && c % 100n === 0n ? '–' : sen(c)}</div>`;
  };
  const kk = (x, t, i) => `<div class="${x.k ? 'man' : ''}${K(t, i, 'k')}" ${D(t, i, 'k')}>${esc(x.k || '916')}</div>`;
  const S = x => no ? `<s>${x}</s>` : x; // 还有问题：数字划一条线
  const W = v.W ? S(esc(v.W) + ' gm') : o.autoW !== null ? S(fmt(o.autoW) + ' gm') : hint('输入总重量');
  const showT = o.has && !o.need;
  const gm = s => s ? `<span${s.length > 7 ? ' class="lo"' : ''}>${s}<i>gm</i></span>` : ''; // 重量后面的小 gm
  const ups = v.ups.map((x, i) => {
    const u = o.ups[i];
    return kk(x, 'up', i) + `<div class="uw${x.w ? '' : ' o'}${K('up', i, 'w')}" ${D('up', i, 'w')}>${gm(x.w ? commas(x.w) : fmt(u.w)) || (i ? hint('重量') : '')}</div><div class="st pu o${x.pure ? ' man' : ''}${K('up', i, 'P')}" ${D('up', i, 'P')}>${v.tbd ? '<b class="tbd">金未定</b>' : u.pure !== null ? gm(fmt(u.pure)) : ''}${v.tbd ? '' : `<small>${u.pct ? '× ' + three(u.pct) + '%' : '填 %'}</small>`}</div><div></div><div></div><div class="z"></div>`;
  }).join('');
  const sets = v.sets.map((x, i) => {
    const s = o.sets[i], r = s.w !== null && s.amt === null;
    return kk(x, 'set', i) + `<div class="${x.w ? '' : 'o'}${K('set', i, 'w')}" ${D('set', i, 'w')}>${gm(x.w ? commas(x.w) : fmt(s.w)) || hint('结价')}</div><div class="l st ch">${s.w !== null || s.rate !== null ? '结价' : ''}${x.chq && !x.direct && x.tael ? '<small>支票</small>' : ''}</div><div class="o${x.direct ? ' man' : ''}${K('set', i, 'R')}" ${D('set', i, 'R')}>${s.rate !== null ? fmt(s.rate) : hint('算金价')}</div>` +
      (r ? `<div class="rt${K('set', i, 'amt')}" ${D('set', i, 'amt')}><span class="warn">缺 Rate</span></div><div class="z"></div>` : money(x.amt, s.amt, 'set', i, 'amt'));
  }).join('');
  const neg = o.round < 0n, ab = neg ? -o.round : o.round, rm2 = v.round ? ' man' : '';
  const re = v.round && at('x', 0, 'round');
  const w0 = v.gm && v.W0 && o.autoW !== null && C(v.W0) !== o.autoW ? `<span class="warn">单上写 ${esc(v.W0)}</span>` : '', ww = o.warn ? `<span class="warn">重量${o.warn}</span>` : '';
  const wx = v.W && v.Wx && v.Wx[1] === v.W ? `<em>${esc(v.Wx[0])} = </em>` : ''; // 单上写成几个数相加的；手改了重量就不写
  // 有退货：总重量 − 退 = 剩下，自己一行
  const top = o.back ? `<div class="bk"><span class="g${K('x', 0, 'W')}${!v.W && o.autoW !== null ? ' o' : ''}" ${D('x', 0, 'W')}><small>总重量</small>${wx}${o.gross !== null ? S(v.W ? esc(v.W) : fmt(o.gross)) : hint('输入')}</span><span class="rb">− <small>退</small>${o.ret ? fmt(o.ret) : ''}</span>${o.retMiss ? '<span class="warn">退货缺重量</span>' : `<span>= <b>${o.W !== null ? S(fmt(o.W) + ' gm') : '?'}</b></span>`}${w0}${ww}</div><div class="l" style="grid-column:1/5;justify-content:flex-end;padding-right:10px">Subtotal</div>`
    : wx ? `<div class="bk"><span class="g${K('x', 0, 'W')}" ${D('x', 0, 'W')}><small>总重量</small>${wx}<b>${S(esc(v.W) + ' gm')}</b></span>${w0}${ww}</div><div class="l" style="grid-column:1/5;justify-content:flex-end;padding-right:10px">Subtotal</div>`
    : `<div class="wt${K('x', 0, 'W')}${!v.W && o.autoW !== null ? ' o' : ''}" ${D('x', 0, 'W')}>${W}${w0}${ww}</div><div class="l">Subtotal</div>`;
  $('#tot').innerHTML = `
${top}<div class="rt o${v.sub ? ' man' : ''}${K('x', 0, 'sub')}" style="grid-column:5/7;padding-right:12px;border-right:0" ${D('x', 0, 'sub')}>${v.sub && at('x', 0, 'sub') ? commas(v.sub) : o.any ? fmt(o.sub) : ''}</div>
<div class="l hd">成色</div><div class="l hd">重量</div><div class="l hd">升足</div><div class="l hd">Rate</div><div class="l hd">RM</div><div class="l hd" style="border-right:0">仙</div>
${ups}${sets}
<button class="add" data-add>＋ 加一行</button><div class="l">Rounding</div><div class="rt o${rm2}${K('x', 0, 'round')}" ${D('x', 0, 'round')}>${re ? (v.rs === '+' ? '+' : '−') + commas(v.round) : showT ? (o.round === 0n ? '0' : (neg ? '−' : '+') + rm(ab)) : ''}</div><div class="z o${rm2}" ${D('x', 0, 'round')}>${showT && !re ? sen(ab) : ''}</div>
<div class="l T rt" style="grid-column:1/4"><button class="ksl" data-slip><svg width="19" height="19" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/></svg>看单</button>Total</div>${money(v.total, showT ? o.total : null, 'x', 0, 'total', true, ' T')}`;
  const kid = [...$('#tot').children]; kid.slice(kid.findIndex(e => e.classList.contains('hd')), kid.findIndex(e => e.classList.contains('T'))).forEach(e => e.classList.add('md')); // 中间那几行：填有问题的格子时先收起来，让出位子
  if (scroll) { const e = $('#rows .on'); if (e) e.scrollIntoView({ block: 'nearest' }); const c = $('#tot .cur'); if (c) c.scrollIntoView({ block: 'nearest' }); }
  $('#gm').textContent = v.gm ? '✓ 全部算 gm' : '全部算 gm'; $('#gm').className = v.gm ? 'on' : ''; $('#gm').setAttribute('aria-pressed', !!v.gm);
  const T = $('#tot'); T.classList.toggle('scr', T.scrollHeight > T.clientHeight + 1);
  if (window.scanReady) banner();
  if (mode) drawLayer();
  fit();
}

/* 弹窗：算金价 / 升足 */
function popFields() { return pop.t === 'set' ? ['tael', 'pct', 'direct'] : ['pct', 'pure']; }
function drawLayer() {
  const L = $('#layer');
  if (mode === 'pop') {
    const d = pop.d, bx = (f, w) => `<div class="in${pop.f === f ? ' cur' : ''}" data-g="${f}"${w ? ' style="width:48%"' : ''}>${esc(commas(d[f]))}</div>`;
    let h, res, del;
    if (pop.t === 'set') {
      const g = P(d.direct) ? C(d.direct) : goldRate(d.tael, d.pct, d.chq), t = C(d.tael);
      h = `<div class="fr">Tael${bx('tael')}</div><button class="fr ck2" data-x="chq" role="switch" aria-checked="${d.chq}"><span>支票 +30${d.chq && t !== null ? `<small>用 ${fmt(t + 3000n).replace(/\.00$/, '')} 来算</small>` : ''}</span><i class="sw${d.chq ? ' on' : ''}"></i></button><div class="fr">%${bx('pct')}</div><div class="fr">或直接填每克${bx('direct', 1)}</div>`;
      res = `<span>每克</span><b${d.direct ? ' class="man"' : ''}>${g !== null ? 'RM ' + fmt(g) + ' /gm' : ''}</b>`;
      del = v.sets.length > 1 || v.sets[0].w || v.sets[0].tael || v.sets[0].direct || v.sets[0].amt;
    } else {
      const w = o.ups[pop.i].w, x = clone(v); Object.assign(x.ups[pop.i], d);
      const ci = custOf(), can = pop.i === 0 && ci >= 0 && !d.pure && d.pct && three(d.pct) !== three(db.custs[ci].rate);
      h = `<div class="fr">%${bx('pct')}</div>${can ? `<button class="fr ck2" data-x="sv" role="switch" aria-checked="${!!d.sv}"><span>以后这个顾客都用 ${three(d.pct)}%<small>原本 ${three(db.custs[ci].rate)}%</small></span><i class="sw${d.sv ? ' on' : ''}"></i></button>` : ''}<div class="fr">或直接填纯金${bx('pure', 1)}</div><button class="btn tb" data-x="gtbd">金未定</button>`;
      const p = compute(x).ups[pop.i].pure;
      res = `<span>${w !== null ? fmt(w) + ' gm' : '纯金'}</span><b${d.pure ? ' class="man"' : ''}>${p !== null ? fmt(p) + ' gm' : ''}</b>`;
      del = v.ups.length > 1;
    }
    L.innerHTML = `<div class="veil gold" style="bottom:${base()}px"><div class="card"><div class="hh2"><h3>${pop.t === 'set' ? '算金价' : '升足'}</h3>${del ? `<button data-x="pdel">${(pop.t === 'set' ? v.sets : v.ups).length > 1 ? '删除这行' : '清掉结价'}</button>` : ''}</div>${h}
<div class="res">${res}</div><div class="bt"><button class="btn" data-x="gx">取消</button><button class="btn ok" data-x="gok">${pop.t === 'set' ? '用这个价' : '好'}</button></div></div></div>`;
  } else if (mode === 'check') {
    const it = items();
    L.innerHTML = `<div class="full" style="bottom:${base()}px"><div class="bar"><span>检查单</span><button data-x="cx">完成</button></div>
<div class="c hh"><div class="a1">项目</div><div>应该是</div><div>单上写的</div><div></div></div>
<div class="scroll">${it.map(([k, n, c], i) => {
      const w = C(v.chk[k]), d = w === null ? null : w - c;
      return `<div class="c"><div class="a1">${n}</div><div class="o">${fmt(c)}</div><div class="i${i === ci ? ' cur' : ''}" data-ci="${i}">${esc(v.chk[k] || '')}</div>${d === null ? '<div></div>' : d === 0n ? '<div class="y">✓ 对</div>' : `<div class="w">${d > 0n ? '多' : '少'} ${fmt(d < 0n ? -d : d)}</div>`}</div>`;
    }).join('')}</div></div>`;
    const e = L.querySelector('.i.cur'); if (e) e.scrollIntoView({ block: 'nearest' });
  }
}
function items() {
  const a = [], n = (l, i, t) => l.length > 1 ? t + ' ' + (i + 1) : t;
  o.lines.forEach((t, i) => { if (t !== null) a.push(['L' + i, `${lineNo(i)}${v.rows[i].neg ? ' 退' : ''}`, v.rows[i].neg ? -t : t]); });
  if (o.any) a.push(['sub', 'Subtotal', o.sub]);
  o.ups.forEach((u, i) => { if (u.w !== null) a.push(['uw' + i, n(o.ups, i, '重量'), u.w]); if (u.pure !== null) a.push(['up' + i, n(o.ups, i, '升足'), u.pure]); });
  o.sets.forEach((s, i) => { if (s.w !== null && s.rate !== null) a.push(['sr' + i, n(o.sets, i, 'Rate'), s.rate]); if (s.amt !== null) a.push(['sa' + i, n(o.sets, i, '结价'), s.amt]); });
  if (o.has && !o.need) a.push(['tot', 'Total', o.total]);
  return a;
}
const custOf = () => v.cust ? db.custs.findIndex(c => c.name === v.cust) : -1;
// 金未定的单，顾客决定了：升足就照平时算；结价就把重量全部搬去结价那行，再填 Tael（一半一半的，自己改结价的重量，剩下的自己算升足）
function decide() {
  menu('顾客决定了？', [
    ['全部升足', () => { delete v.tbd; touch(); close(); draw(true); }],
    ['全部结价', () => { delete v.tbd; if (!v.sets[0].w && o.W) v.sets[0].w = fmt(o.W).replace(/,/g, ''); touch(); close(); draw(true); openPop('set', 0); }],
    ['一半升足，一半结价', () => { delete v.tbd; touch(); close(); cur = { t: 'set', i: 0, f: 'w' }; setPad(true); draw(true); toast('填结价的重量，剩下的自动算升足'); }],
    ['还没决定', close]
  ]);
}
function openPop(t, i) {
  if (v.tbd) return decide();
  setPad(true);
  cur = { t, i, f: t === 'set' ? 'R' : 'P' };
  if (t === 'set') {
    const x = v.sets[i], pre = v.sets.find(s => s.tael);
    pop = { t, i, f: x.direct ? 'direct' : 'tael', d: { tael: x.tael || (x.direct || !pre ? '' : pre.tael), chq: x.chq, pct: three(x.pct || v.rate), direct: x.direct } };
  } else { const x = v.ups[i]; pop = { t, i, f: x.pure ? 'pure' : 'pct', d: { pct: three(x.pct || v.rate), pure: x.pure } }; }
  mode = 'pop'; draw(); 
}
function popOk() {
  const d = pop.d, i = pop.i;
  if (d.pct && +d.pct > 1000) return toast('% 不能超过 1000');
  const own = three(d.pct) === three(v.rate) ? '' : d.pct;
  if (pop.t === 'set') {
    if (d.tael && !d.pct && !d.direct) return toast('还没输入 %');
    Object.assign(v.sets[i], { tael: d.tael, chq: d.chq, pct: d.tael ? own : '', direct: d.direct });
    if (o.sets[i].w === null) cur = { t: 'set', i, f: 'w' };
  } else {
    const ci = custOf();
    if (d.sv && i === 0 && ci >= 0 && d.pct && !d.pure) { // 存进顾客资料
      const o0 = clone(db.custs[ci]); db.custs[ci].rate = three(d.pct); v.rate = db.custs[ci].rate; SY(o0, db.custs[ci]);
      Object.assign(v.ups[i], { pct: '', pure: '' }); toast(`以后 ${v.cust} 都用 ${three(d.pct)}%`);
    } else Object.assign(v.ups[i], { pct: own, pure: d.pure });
  }
  touch(); close(); draw(true);
}
function popDel() {
  const L = pop.t === 'set' ? v.sets : v.ups;
  if (L.length > 1) L.splice(pop.i, 1); else L[0] = nSet();
  v.chk = {}; cur = { t: pop.t, i: 0, f: 'w' }; touch(); close(); draw();
}

/* ---------- 键盘 ---------- */
const ar = d => `<svg width="24" height="24" viewBox="0 0 24 24" style="transform:rotate(${d}deg)"><path d="M12 20V5M5 11l7-7 7 7"/></svg>`;
$('#pad').innerHTML = `<div class="n">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button class="k" data-k="${k}">${k}</button>`).join('')}<button class="k nx" data-k="next">下一格</button><button class="k" data-k="0">0</button><button class="k" data-k=".">.</button></div>
<div class="a"><button class="k del" data-k="del" aria-label="删除"><svg width="32" height="32" viewBox="0 0 24 24"><path d="M8 5h13v14H8l-6-7zM12 9.5l5 5M17 9.5l-5 5"/></svg></button><button class="k v" data-k="up" aria-label="上">${ar(0)}</button><button class="k" data-k="left" aria-label="左">${ar(-90)}</button><button class="k" data-k="right" aria-label="右">${ar(90)}</button><button class="k v" data-k="down" aria-label="下">${ar(180)}</button></div>`;

/* 收起 / 打开键盘：收起后行高自动缩小，尽量一页看完整张单 */
let kb = true;
function setPad(on) { if (on && !kb && held()) { v.min = true; setTimeout(banner); } /* 要填了，提示收成一行 */ kb = on; document.body.classList.toggle('nokb', !on); $('#kbar').setAttribute('aria-label', on ? '收起键盘' : '打开键盘'); fit(); }
function fit() {
  if (kb) return;
  if (document.body.classList.contains('wp')) { $('#rows').style.setProperty('--rh', '52px'); $('#rows').style.setProperty('--rf', '18px'); return; } // 有照片的行不缩小，不然看不到
  let h = Math.min(40, Math.floor(($('#rows').clientHeight - 26) / v.rows.length)); if (h < 23) h = 30; // 反正一页放不下，就不要挤
  $('#rows').style.setProperty('--rh', h + 'px'); $('#rows').style.setProperty('--rf', (h < 28 ? 16 : h < 34 ? 17 : 18) + 'px');
}
$('#kbar').innerHTML = '<svg width="190" height="30" viewBox="0 0 190 30"><defs><linearGradient id="hg" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="30"><stop offset="0" stop-color="#555c59"/><stop offset=".55" stop-color="#8b918f"/><stop offset="1" stop-color="#e6e8e7"/></linearGradient><linearGradient id="hs" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="27"><stop offset="0" stop-color="#e4e7e6"/><stop offset="1" stop-color="#a3a9a7"/></linearGradient></defs><path fill="url(#hg)" stroke="none" d="M0 26C43 26 55 3 95 3S147 26 190 26V30H0Z"/><path fill="none" stroke="url(#hs)" stroke-width="2.4" d="M-900 26H0C43 26 55 3 95 3S147 26 190 26H1090"/><path class="ch" fill="none" stroke="#fff" stroke-width="2.8" d="M88 18l7-6.5 7 6.5"/></svg>';
/* 从「全部算 gm」到键盘整块都可以拉：往下滑收键盘，往上滑打开，跟着手指走；按中间鼓起来的箭头也可以（用户定的） */
(() => {
  const P = $('#pad'); let g = null, slid = false;
  ['#gmb', '#tot', '#two', '#pad'].forEach(s => {
    const b = $(s), pad = s === '#pad';
    b.addEventListener('pointerdown', e => {
      if (mode || e.button || !e.isPrimary || g && g.on) return;
      if (s === '#tot' && b.scrollHeight > b.clientHeight + 1) return; // 总数太多行要自己拉来看的时候，不抢
      slid = false; g = { id: e.pointerId, x: e.clientX, y: e.clientY, min: pad ? 24 : 10, old: pad ? [clone(v), Object.assign({}, cur)] : null };
    }, true);
    b.addEventListener('click', e => { if (slid) { slid = false; e.stopPropagation(); e.preventDefault(); } }, true); // 滑的不算按
  });
  addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.hypot(dx, dy) < g.min) return;
      if (Math.abs(dy) < Math.abs(dx) * 1.3 || dy > 0 !== kb) { g = null; return; }
      g.on = true; clearTimeout(hold);
      if (g.old) { close(); v = g.old[0]; cur = g.old[1]; touch(); draw(); } // 手指放在数字上才开始滑的，那个数字不算
      document.body.classList.remove('nokb'); g.h = P.offsetHeight; g.y = e.clientY;
    }
    const d = e.clientY - g.y; g.m = Math.max(0, Math.min(g.h, kb ? d : g.h + d)); P.style.marginBottom = -g.m + 'px';
  });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => {
    if (!g || e.pointerId !== g.id) return;
    const q = g; g = null; if (!q.on) return;
    slid = true; setTimeout(() => { slid = false; }, 60);
    const far = Math.min(50, q.h / 4), open = kb ? q.m < far : q.h - q.m > far;
    P.style.transition = 'margin-bottom .16s ease-out'; P.style.marginBottom = (open ? 0 : -q.h) + 'px';
    setTimeout(() => { P.style.transition = P.style.marginBottom = ''; if (open !== kb) $('#kbar').onclick(); else setPad(kb); }, 170);
  }));
})();
$('#kbar').onclick = () => { if (kb) { const L = v.rows.length - 1, r = v.rows[L]; if (L && !r.q && !r.p && !r.t && !r.ph) { v.rows.pop(); if (cur.t === 'row' && cur.i === L) cur.i--; touch(); draw(); } if (sortPh()) { touch(); draw(); } } setPad(!kb); if (kb) draw(true); }; // 收键盘时才排，打字时行不会跑掉
const base = () => $('#pad').offsetHeight;
const showKb = el => { el.focus(); if (N && N.kb) setTimeout(() => N.kb(), 80); }; // 叫手机打开自己的键盘

function field() { // [放在哪里, 名字, 现在自动算的数]
  if (mode === 'pop') return [pop.d, pop.f, null];
  if (mode === 'check') { const it = items()[ci]; return it ? [v.chk, it[0], null] : null; }
  const { t, i, f } = cur;
  if (t === 'row') return [v.rows[i], f, f === 't' ? o.lines[i] : null];
  if (t === 'up') return f === 'P' ? null : [v.ups[i], f, f === 'w' ? o.ups[i].w : null];
  if (t === 'set') return f === 'R' ? null : [v.sets[i], f, f === 'w' ? o.sets[i].w : f === 'amt' ? o.sets[i].amt : null];
  if (f === 'W') return [v, 'W', o.autoW];
  if (f === 'sub') return [v, 'sub', o.any ? o.sub : null];
  const ok = o.has && !o.need;
  if (f === 'round') return [v, 'round', ok ? (o.round < 0n ? -o.round : o.round) : null];
  return [v, 'total', ok ? o.total : null];
}
function put(f, s) {
  const [obj, k] = f;
  if (obj === v && k === 'round') { if (!v.round) v.rs = o.round > 0n ? '+' : '-'; v.total = ''; }
  if (obj === v && k === 'total') v.round = '';
  if (mode === 'pop') { // 直接填的数和自动算的，以最后填的为准
    if (k === 'tael' && s) obj.direct = '';
    if (k === 'pct' && pop.t === 'up' && s) obj.pure = '';
  }
  if (!mode && cur.t === 'row') unYel(`row.${cur.i}.${k}`); // 自己填了，就不算看不清
  obj[k] = s; touch(); draw(true);
}
let hold;
$('#pad').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  e.preventDefault(); press(b.dataset.k);
  if (b.dataset.k === 'del') { clearTimeout(hold); hold = setTimeout(() => { const f = field(); if (f) put(f, ''); }, 500); }
});
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, () => clearTimeout(hold)));

function press(k) {
  if (/^[\d.]$/.test(k)) {
    const f = field(); if (!f) { openPop(cur.t, cur.i); return press(k); }
    let s = f[0][f[1]] || '';
    if (mode === 'pop' && pop.f === 'pct' && pop.old !== false) s = '';
    if (mode === 'pop') pop.old = pop.f === 'pct' ? false : pop.old;
    if (k === '.' && s.includes('.')) return;
    if (k === '.' && !s) s = '0';
    if (k !== '.' && s === '0') s = '';
    if ((s.split('.')[1] || '').length >= 2 || s.length >= 10) return;
    return put(f, s + k);
  }
  if (k === 'del') {
    const f = field(); if (!f) return openPop(cur.t, cur.i);
    const s = f[0][f[1]];
    if (mode === 'pop' && pop.f === 'pct') pop.old = false;
    if (s) put(f, s.slice(0, -1));
    else if (f[2] !== null) put(f, fmt(f[2]).replace(/[,−]/g, '').replace(/\.00$/, '').slice(0, -1)); // 从自动算的数开始改
    return;
  }
  if (mode === 'pop') {
    const F = popFields(), i = F.indexOf(pop.f);
    if (k === 'next' && (pop.f === 'pct' || i === F.length - 1)) return popOk();
    pop.old = true; pop.f = F[Math.max(0, Math.min(F.length - 1, i + (k === 'up' || k === 'left' ? -1 : 1)))]; return drawLayer();
  }
  if (mode === 'check') {
    const n = items().length;
    ci = k === 'up' || k === 'left' ? Math.max(0, ci - 1) : Math.min(n - 1, ci + 1);
    return drawLayer();
  }
  move(k);
}
const addRow = () => v.rows.push(nRow(v.rows[v.rows.length - 1].u));
function move(k) {
  const L = v.rows.length - 1;
  if (cur.t === 'row') {
    const { i, f } = cur, r = v.rows[i], has = r.q || r.p || r.t, F = r.u === 'gm' ? ['q', 'p', 't'] : ['g', 'q', 'p', 't'], down = { t: 'x', i: 0, f: 'W' };
    if ((k === 'up' || k === 'down') && f === 'g') cur.f = 'q';
    if (k === 'next') {
      if (f === 'g') cur = { t: 'row', i, f: 'q' };
      else if (f === 'q' && !(i === L && !has && L > 0)) cur = { t: 'row', i, f: 'p' };
      else if (i === L && !has) cur = down;
      else { if (i === L) addRow(); cur = { t: 'row', i: i + 1, f: 'q' }; }
    } else if (k === 'left' || k === 'right') cur.f = F[Math.max(0, Math.min(F.length - 1, F.indexOf(f) + (k === 'left' ? -1 : 1)))];
    else if (k === 'up') cur.i = Math.max(0, i - 1);
    else if (i < L) cur.i++;
    else if (has) { addRow(); cur.i++; }
    else cur = down;
    return draw(true);
  }
  if (k === 'next') { // 总重量 → 结价重量 → Rate → 下一个结价
    if (cur.t === 'x') cur = { t: 'set', i: 0, f: 'w' };
    else if (cur.t === 'set' && cur.f === 'w') return openPop('set', cur.i);
    else if (cur.t === 'set' && v.sets[cur.i + 1]) cur = { t: 'set', i: cur.i + 1, f: 'w' };
    else if (cur.t === 'up' && v.ups[cur.i + 1]) cur = { t: 'up', i: cur.i + 1, f: 'w' };
    else if (cur.t === 'up') cur = { t: 'set', i: 0, f: 'w' };
    else cur = { t: 'x', i: 0, f: 'total' };
    return draw(true);
  }
  const G = [['x.0.W', 'x.0.sub'], ...v.ups.map((_, i) => ['k', 'w', 'P'].map(f => `up.${i}.${f}`)), ...v.sets.map((_, i) => ['k', 'w', 'R', 'amt'].map(f => `set.${i}.${f}`)), ['x.0.round'], ['x.0.total']];
  const id = [cur.t, cur.i, cur.f].join('.'), y = G.findIndex(g => g.includes(id)), x = G[y].indexOf(id);
  if (k === 'up' && y === 0) cur = { t: 'row', i: L, f: 'q' };
  else {
    const ny = k === 'up' ? y - 1 : k === 'down' ? Math.min(G.length - 1, y + 1) : y;
    const nx = k === 'left' ? Math.max(0, x - 1) : k === 'right' ? Math.min(G[y].length - 1, x + 1) : Math.min(G[ny].length - 1, y === 0 ? 1 : x);
    go(G[ny][nx]);
  }
  draw(true);
}
const go = id => { const [t, i, f] = id.split('.'); cur = { t, i: +i, f }; };

/* 全部算 gm：所有行都当 gm，总重量由 App 加；再按一次变回原本的单位 */
function gmOff(back) {
  v.rows.forEach(r => { if (back && r.u0) r.u = r.u0; delete r.u0; });
  if (!v.W && v.W0) v.W = v.W0;
  delete v.W0; delete v.gm;
}
$('#gm').onclick = () => {
  if (v.gm) gmOff(true);
  else { v.rows.forEach(r => { if (r.u !== 'gm' && P(r.g)) return; r.u0 = r.u; r.u = 'gm'; }); /* 已经填了重量的行照旧按件算 */ v.W0 = v.W; v.W = ''; v.gm = true; }
  touch(); draw();
};

/* 手动加退货：最后一行是空的就用它，不然在最下面加一行 */
$('#bkb').onclick = () => {
  const e = v.rows[v.rows.length - 1];
  if (e.q || e.p || e.t || e.g || e.ph) v.rows.push(nRow());
  const i = v.rows.length - 1; if (!v.rows[i].neg) v.rows[i] = Object.assign(nRow(), { neg: true });
  setPad(true); cur = { t: 'row', i, f: 'q' }; touch(); draw(true);
};

/* ---------- 点击 ---------- */
$('#rows').addEventListener('click', e => {
  const c = e.target.closest('[data-f]'), u = e.target.closest('[data-u]'), n = e.target.closest('[data-row]');
  if (c) { unYel(`row.${c.dataset.i}.${c.dataset.f}`); setPad(true); cur = { t: 'row', i: +c.dataset.i, f: c.dataset.f }; draw(true); }
  else if (u) { const r = v.rows[+u.dataset.u]; if (v.gm) gmOff(false); r.u = UNITS[(UNITS.indexOf(r.u) + 1) % UNITS.length]; if (r.u === 'gm' && cur.t === 'row' && cur.f === 'g') cur.f = 'q'; touch(); draw(); }
  else if (n) rowMenu(+n.dataset.row);
});
$('#tot').addEventListener('click', e => {
  if (e.target.closest('[data-add]')) return addMenu();
  if (e.target.closest('[data-slip]')) return openSlip();
  const c = e.target.closest('[data-c]'); if (!c) return;
  unYel(c.dataset.c); setPad(true);
  const again = c.dataset.c === [cur.t, cur.i, cur.f].join('.');
  go(c.dataset.c);
  if (cur.f === 'R' || cur.f === 'P') return openPop(cur.t, cur.i);
  if (cur.f === 'round') {
    if (again && v.round) { v.rs = v.rs === '+' ? '-' : '+'; touch(); }
    else toast('填好数字后，再按这格换 + 或 −');
  }
  draw();
});
function addMenu() {
  setPad(true);
  if (v.ups.length + v.sets.length >= 5) return toast('最多 5 行');
  menu('加一行', [
    ['升足（可以不同 %）', () => { v.ups.push(nUp()); cur = { t: 'up', i: v.ups.length - 1, f: 'w' }; v.chk = {}; touch(); close(); draw(true); toast('填重量，再按升足那格改 %'); }],
    ['结价', () => { v.sets.push(nSet()); cur = { t: 'set', i: v.sets.length - 1, f: 'w' }; v.chk = {}; touch(); close(); draw(true); }]
  ]);
}
function close() { mode = null; $('#layer').innerHTML = ''; if (document.activeElement) document.activeElement.blur(); }

/* 通用底部选单 */
let acts = {};
function sheet(html, a) { acts = a || {}; $('#layer').innerHTML = `<div class="veil" data-x="bg"><div class="sheet">${html}</div></div>`; }
function menu(title, list) {
  const a = {};
  sheet(`<h3>${esc(title)}</h3>` + list.map(([t, f, s], i) => { a['m' + i] = f; return `<button class="li" data-x="m${i}"${s ? ' style="color:#a3150f"' : ''}>${esc(t)}</button>`; }).join(''), a);
}
$('#layer').addEventListener('click', e => {
  const g = e.target.closest('[data-g]'); if (g) { pop.f = g.dataset.g; pop.old = true; return drawLayer(); }
  const c = e.target.closest('[data-ci]'); if (c) { ci = +c.dataset.ci; return drawLayer(); }
  const b = e.target.closest('[data-x]'); if (!b) return;
  const x = b.dataset.x;
  if (x === 'bg') { if (e.target === b) close(); return; }
  if (x === 'gx' || x === 'cx') { close(); return draw(); }
  if (x === 'gok') return popOk();
  if (x === 'gtbd') { v.tbd = 1; v.ups.forEach(u => { u.pure = ''; }); touch(); close(); draw(true); return toast('升足先空着，单上只写重量'); }
  if (x === 'pdel') return popDel();
  if (x === 'chq') { pop.d.chq = !pop.d.chq; return drawLayer(); }
  if (x === 'sv') { pop.d.sv = !pop.d.sv; return drawLayer(); }
  if (acts[x]) acts[x]();
});
function shift(i, d) { // 插入或删除一行后，单上写的工钱和黄色格跟着移
  const c = {}; for (const k in v.chk) { const m = /^L(\d+)$/.exec(k); if (!m) { c[k] = v.chk[k]; continue; } const n = +m[1]; if (n < i) c[k] = v.chk[k]; else if (d > 0 || n > i) c['L' + (n + d)] = v.chk[k]; }
  v.chk = c;
  if (v.sc) v.sc.yel = v.sc.yel.flatMap(y => { const [t, n, f] = y.split('.'); return t !== 'row' || +n < i ? [y] : d < 0 && +n === i ? [] : [`row.${+n + d}.${f}`]; });
}
function rowMenu(i) {
  menu(lineNo(i), [
    [v.rows[i].neg ? '改回普通（不是退货）' : '这行是退货（用减的）', () => { delete v.rows[i].mk; if (v.rows[i].neg) delete v.rows[i].neg; else v.rows[i].neg = true; touch(); close(); draw(true); }],
    ['在上面插入一行', () => { v.rows.splice(i, 0, nRow(v.rows[i].u)); shift(i, 1); cur = { t: 'row', i, f: 'q' }; touch(); close(); draw(true); }],
    ['删除这一行', () => { v.rows.splice(i, 1); if (!v.rows.length) v.rows.push(nRow()); shift(i, -1); cur = { t: 'row', i: Math.min(i, v.rows.length - 1), f: 'q' }; touch(); close(); draw(true); }, 1]
  ]);
}

/* 顾客 */
$('#nm').onclick = () => pickCust();
const useCust = c => {
  if (v.sc) { v.sc.notes = v.sc.notes.filter(n => !/^(找不到顾客|没读到顾客名)/.test(n)); delete v.sc.newc; }
  Object.assign(v, { cust: c.name, rate: c.rate, up: c.up }); db.dirty = true; persist(); close(); draw(); };
function pickCust(edit) {
  mode = null;
  $('#layer').innerHTML = `<div class="full" style="bottom:0;z-index:6"><div class="bar"><input class="txt" id="cq" autocomplete="off" autocapitalize="words" placeholder="${edit ? '找顾客' : '填顾客名'}" aria-label="顾客名"><button data-x="back">返回</button></div>${window.SYNC && SYNC.on() ? `<div class="sgb"><b>${SYNC.group()}</b><span id="sgs">${esc(SYNC.state())}</span></div>` : ''}<div class="scroll sheet cl" id="cl"></div></div>`;
  const q = $('#cq');
  const list = () => {
    const s = q.value.trim(), k = s.toLowerCase(), a = { back: () => { close(); draw(); }, add: () => editCust(null, edit, s) };
    const cs = db.custs.map((c, i) => ({ c, i })).filter(({ c }) => (c.name + ' ' + (c.alias || '')).toLowerCase().includes(k)).sort((x, y) => x.c.name.localeCompare(y.c.name));
    cs.forEach(({ c, i }) => { a['c' + i] = () => edit ? editCust(i, true) : useCust(c); });
    $('#cl').innerHTML = cs.map(({ c, i }) => `<button class="li" data-x="c${i}"><span class="x">${esc(c.name)}${c.alias || c.up ? `<small>${esc([c.alias, c.up ? '尾数一律 +' : ''].filter(Boolean).join('　'))}</small>` : ''}</span><b>× ${three(c.rate)}%</b></button>`).join('') + `<button class="li new" data-x="add">＋ 加新顾客${s ? `「${esc(s)}」` : ''}</button>`;
    acts = a;
  };
  q.oninput = list;
  q.onkeydown = e => { if (e.key === 'Enter') { const f = $('#cl .li'); if (f && q.value.trim()) f.click(); } };
  list(); if (!edit) showKb(q);
}
function editCust(i, edit, name0) {
  const c = i === null ? { name: name0 || '', alias: '', rate: '', up: false } : db.custs[i];
  sheet(`<h3>${i === null ? '加新顾客' : '改顾客'}</h3><label class="lab" for="cn">完整名字</label><input class="txt" id="cn" autocapitalize="words" value="${esc(c.name)}"><label class="lab" for="ca">简称或中文名（可以不填）</label><input class="txt" id="ca" value="${esc(c.alias || '')}"><label class="lab" for="cr">折算率 %</label><input class="txt" id="cr" inputmode="decimal" placeholder="例如 935" value="${three(c.rate)}"><label class="ck"><input type="checkbox" id="cu"${c.up ? ' checked' : ''}>尾数一律进位（+）</label>
<div class="bt"><button class="btn${i === null ? '' : ' bad'}" data-x="l">${i === null ? '取消' : '删除'}</button><button class="btn ok" data-x="s">保存</button></div>`, {
    l: () => { if (i !== null) { if (acts.sure) { db.custs.splice(i, 1); SY(c, null); persist(); return pickCust(edit); } acts.sure = 1; $('[data-x=l]').textContent = '再按一次删除'; } else pickCust(edit); },
    s: () => {
      const name = $('#cn').value.trim(), rate = $('#cr').value.trim().replace(',', '.');
      if (!name) return toast('还没写名字');
      if (!/^\d{1,4}(\.\d{1,2})?$/.test(rate) || +rate <= 0 || +rate > 1000) return toast('折算率写三位数，例如 935');
      if (db.custs.some((k, j) => j !== i && k.name.toLowerCase() === name.toLowerCase())) return toast('已经有这个顾客');
      const n = { name, alias: $('#ca').value.trim(), rate, up: $('#cu').checked };
      if (i === null) db.custs.push(n); else db.custs[i] = n;
      SY(i === null ? null : c, n);
      if (i === null && !edit) return useCust(n);
      if (i !== null && v.cust === c.name) { Object.assign(v, { cust: name, rate, up: n.up }); db.dirty = true; }
      persist(); draw(); pickCust(true);
    }
  });
  if (i === null) showKb($(name0 ? '#cr' : '#cn'));
}
/* 清空、下一张、记录 */
function save() {
  const c = clone(v), i = db.recs.findIndex(r => r.id === v.id);
  if (i >= 0) db.recs[i] = c; else db.recs.unshift(c);
  db.dirty = false;
}
function start(n) { v = n; db.wait = false; if (N && N.waiting) N.waiting(false); db.dirty = false; cur = { t: 'row', i: 0, f: 'q' }; ci = 0; persist(); close(); setPad(true); draw(true); }
$('#clear').onclick = () => {
  if (!used()) return toast('已经是空的');
  menu('清空这张单？', [['清空，重新填', () => start(blank()), 1], ['取消', close]]);
};
$('#next').onclick = () => { if (!used()) return toast('这张还是空的'); save(); start(blank()); toast('已保存，开新的一张'); };
const keep = () => { if (db.dirty && used()) save(); };
let onlyT = false;
function records(q = '') {
  mode = null;
  const a = { back: () => { onlyT = false; close(); draw(); }, tbd: () => { onlyT = !onlyT; records(q); } }, nT = db.recs.filter(r => r.tbd).length; if (!nT) onlyT = false;
  const chip = nT ? `<button class="tbf${onlyT ? ' on' : ''}" data-x="tbd" aria-pressed="${onlyT}">${onlyT ? '✓ ' : ''}只看金未定（${nT}）</button>` : '';
  const list = db.recs.filter(r => (!onlyT || r.tbd) && (r.cust + ' ' + r.no + ' ' + r.date).toLowerCase().includes(q.toLowerCase()));
  const rows = list.map(r => {
    const c = compute(r), pure = c.ups.reduce((s, u) => s + (u.pure || 0n), 0n);
    a['o' + r.id] = () => { keep(); start(clone(db.recs.find(z => z.id === r.id))); };
    a['d' + r.id] = () => menu(`删除 ${r.cust || '没写顾客'} ${r.no}？`, [['删除，不能恢复', () => { db.recs = db.recs.filter(z => z.id !== r.id); persist(); records(q); }, 1], ['取消', () => records(q)]]);
    return `<div class="li" style="padding:0 6px 0 14px"><button class="x" style="text-align:left;min-height:56px" data-x="o${r.id}">${esc(r.cust || '没写顾客')} ${esc(r.no)}<small>${esc(r.date)}${r.tbd ? `　<i class="tbd">金未定</i>${c.W ? '　' + fmt(c.W) + 'gm' : ''}` : pure ? '　纯金 ' + fmt(pure) : ''}</small></button><b${held(r) ? ' style="text-decoration:line-through"' : ''}>${c.has && !c.need ? 'RM ' + (r.tbd ? fmt(c.total) : rm(c.total)) : ''}</b><button style="width:44px;height:44px;color:#5b6a64" data-x="d${r.id}" aria-label="删除">✕</button></div>`;
  }).join('') || `<div class="empty">${db.recs.length ? '找不到' : '还没有记录。算好后按「下一张」，这张单就会存在这里。'}</div>`;
  if ($('#rq')) { $('#rl').innerHTML = rows; $('#rt').innerHTML = chip; acts = a; return; }
  $('#layer').innerHTML = `<div class="full" style="bottom:0;z-index:6"><div class="bar"><span>记录</span><button data-x="back">返回</button></div><div style="padding:12px 14px 0"><input class="txt" id="rq" placeholder="找顾客" aria-label="找顾客" value="${esc(q)}"><div id="rt">${chip}</div></div><div class="scroll sheet cl" id="rl" style="padding:0">${rows}</div></div>`;
  acts = a; $('#rq').oninput = e => records(e.target.value);
}
function text() {
  o = compute(v);
  const s = [v.cust || '', ''];
  v.rows.forEach((r, i) => { if (o.lines[i] !== null) s.push(r.t || !r.q || !r.p ? `${i + 1}. ${r.q ? r.q + r.u + ' ' : ''}= ${fmt(o.lines[i])}` : `${i + 1}. ${r.q}${r.u}${r.u !== 'gm' && r.g ? `(${r.g}gm)` : ''} × ${r.p} = ${fmt(o.lines[i])}`); });
  if (o.back && !o.retMiss && o.gross !== null) s.push('', `总重量 ${fmt(o.gross)}gm − 退 ${fmt(o.ret)}gm = ${fmt(o.W)}gm`);
  s.push('', `Subtotal: ${fmt(o.sub)}`);
  o.ups.forEach((u, i) => { if (u.w) s.push(`${v.ups[i].k || 916} ${fmt(u.w)}gm` + (u.pure !== null ? `，Pure Gold ${fmt(u.pure)}gm` : v.tbd ? '（金未定）' : '')); });
  o.sets.forEach((x, i) => { if (x.amt !== null) s.push(`${v.sets[i].k || 916} ${x.w !== null ? fmt(x.w) + 'gm ' : ''}${x.rate !== null ? '@ ' + fmt(x.rate) + '/gm ' : ''}= ${fmt(x.amt)}`); });
  if (o.round) s.push(`Rounding: ${o.round > 0n ? '+' : ''}${fmt(o.round)}`);
  s.push(`Total: RM ${o.total % 100n ? fmt(o.total) : rm(o.total)}`);
  return s.filter((x, i) => x || i > 0).join('\n');
}
$('#menu').onclick = () => {
  const need = f => () => { if (o.has && !o.need && held()) return menu(`还有 ${held()} 个问题，总数还不准`, [['先去解决', () => { close(); toIssue(); }], ['不管，照样继续', f, 1]]); if (!o.has || o.need) { close(); return toast(o.need ? '还缺 Rate' : '还没有算好的数'); } f(); };
  const S = window.SYNC, on = S && S.on();
  menu('菜单' + (on ? '　' + S.group() : '') + (N && N.ver ? '　版本 ' + N.ver() : ''), [
    ['记录', () => { close(); records(); }],
    ['检查单（对单上写的数字）', need(() => { close(); setPad(true); mode = 'check'; ci = 0; drawLayer(); })],
    ['发去 WhatsApp 或其他 App', need(() => { close(); if (N) N.share(text()); })],
    ['复制结果', need(() => { close(); if (N) N.copy(text()); else if (navigator.clipboard) navigator.clipboard.writeText(text()); toast('已复制'); })],
    ['顾客折算率', () => pickCust(true)],
    ['贴上顾客名单', importCust],
    ...(S ? [['换 JMA / JMB', () => { close(); S.pick(); }]] : []),
    ...(on ? [['改动记录', () => { close(); S.log(); }]] : []),
    ['检查更新', () => { close(); if (N && N.update) N.update(true); }]
  ]);
};
/* 贴上顾客名单：一行一个，用 | 分开：名字 | 简称 | 折算率 | + */
function importCust() {
  sheet(`<h3>贴上顾客名单</h3><label class="lab" for="il">一行一个：名字 | 简称 | 折算率 | +（尾数一律进位才写 +）</label><textarea class="txt" id="il" style="height:190px;padding:10px 14px;font-size:16px"></textarea><div class="bt"><button class="btn" data-x="c">取消</button><button class="btn ok" data-x="s">加进去</button></div>`, {
    c: close,
    s: () => {
      let n = 0, bad = 0; const ch = [];
      $('#il').value.split('\n').map(x => x.trim()).filter(Boolean).forEach(l => {
        const [name, alias = '', rate = '', up = ''] = l.split('|').map(x => x.trim());
        if (!name || !/^\d{1,4}(\.\d{1,2})?$/.test(rate) || +rate <= 0 || +rate > 1000) { bad++; return; }
        const c = { name, alias, rate, up: up === '+' }, i = db.custs.findIndex(k => k.name.toLowerCase() === name.toLowerCase());
        ch.push([i >= 0 ? db.custs[i] : null, c]); if (i >= 0) db.custs[i] = c; else db.custs.push(c); n++;
      });
      if (!n) return toast('没有读到顾客');
      if (window.SYNC) SYNC.many(ch); persist(); close(); draw(); toast(`加了 ${n} 个顾客` + (bad ? `，${bad} 行看不懂` : ''));
    }
  });
}
let tt;
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1800); }
window.onBack = () => { if ($('#layer').innerHTML) { close(); draw(); return true; } if (kb && used()) { $('#kbar').click(); return true; } return false; };
window.onPause = () => persist();
window.addEventListener('resize', () => { if (mode) drawLayer(); fit(); });
setPad(true);
window.APP = {
  get db() { return db; }, esc, three, toast, menu, close, sheet,
  setCusts(cs) { db.custs = cs; persist(); const q = $('#cq'); if (q && q.oninput) q.oninput(); }, // 开着的单不改，免得数字自己变
  full(title, html, a) { mode = null; $('#layer').innerHTML = `<div class="full" style="bottom:0;z-index:6"><div class="bar"><span>${esc(title)}</span><button data-x="back">返回</button></div><div class="scroll sheet cl" style="padding:0">${html}</div></div>`; acts = Object.assign({ back: () => { close(); draw(); } }, a || {}); }
};
window.scanReady = true;
(() => { // 转去工钱：Android 有加到主画面就开那个，没有就开网站（Main.java 的 gong）；iPhone、电脑开网站
  const o = $('#zgq'), U = 'https://jm-gongqian.web.app/';
  o.href = U; o.target = '_blank'; o.rel = 'noopener'; o.oncontextmenu = o.ondragstart = e => e.preventDefault();
  o.onclick = e => { if (N && N.gong) { e.preventDefault(); N.gong(); } };
})();
