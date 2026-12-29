'use strict';
/* 扫描单：拍照 → 发给 ChatGPT、Gemini 或 Claude 读 → 复制答案 → 回来自动填。App 自己不上网。 */
const PH = '请只回复一个代码框';
function prompt() {
  const names = db.custs.map(c => c.name + (c.alias ? `（${c.alias}）` : '')).join('；');
  return `请读这张手写的 JM 单，把手写的数字照抄下来。不要自己计算，不要更正单上的错。
${PH}，里面是 JSON，不要写别的字。格式（这是格式说明，尖括号换成单上的内容）：
{"sd":1,"cust":"<顾客>","cust0":"<单上写的顾客名>","rows":[["<Quantity 数字>","<单位>","<Unit Price 数字>","<Total 数字>","<括号里的重量>","<Item 号>"]],"weight":"<总重量>","sub":"<Subtotal>","gold":[["<Type of Gold>","<Weight>","<Pure Gold>","<Rate>","<金额 RM.仙>"]],"total":"<Total RM>","unsure":["<看不清的格子>"]}
规则：
1. 每一项一行，照单上的顺序。单位只用 gm、pcs、K、尺。数量后面写 gm 就是 gm；写 K 就是 K；写尺就是尺；只写件数（整数）就是 pcs；有两位小数的（如 18.37）一定是 gm。数字照写，9.50 不要写成 9.5。Description 里面用括号写的重量（如 (2.47gm)），是这一项一共的重量，数字写进第 5 格；没有括号的重量（如 2.5gm）不是数量，不要抄，第 5 格留 ""。
2. 数字只写数字，不要单位、逗号或 RM。没写的留 ""。Rounding（如 -0.19、+0.02）不要当成一项。退货那行（写着「退」，或数量、Total 是负数，常在最下面第 20 行）也是一项，一定要抄，数量和 Total 前面都加 -，例如 ["-5.20","gm","10","-52","","20"]。第 6 格是单上最左边印好的 Item 号，照抄。同一个 Item 号里挤了两项的（左上一组、右下一组），一定要拆成两项，先左上、后右下，不要配错：左上的数量配左上的单价和左上的 Total，右下的配右下的；两项的第 6 格写同一个 Item 号。划掉的不要。
3. weight 是整张单的总重量（通常写在 Subtotal 左边）；写成几个数相加或相减的（如 859.34 + 58.58、120.00 - 19.76），整条照抄，不要自己加减，也不要只抄一个数；没写就留 ""。
4. gold 是下面 Type of Gold 那个表，有写的每行都抄。
5. 看不清的照最像的写，再放进 unsure（行用 Item 号；挤两项的写 "7上q"、"7下q"）：第 3 行数量写 "3q"，第 3 行单价写 "3p"，第 3 行括号重量写 "3g"，总重量写 "weight"，gold 第 1 行重量写 "g1w"，Rate 写 "g1r"。
6. cust 从这个名单选最像的，完整照抄（不要抄括号）；名单里没有就照单上写。cust0 一定照单上手写的抄，不要看名单、不要改：${names}`;
}

const AIS = ['ChatGPT', 'Gemini', 'Claude'];
const ai = () => AIS.includes(db.ai) ? db.ai : AIS[0];

/* ---------- 读答案 ---------- */
const num = x => { const s = String(x == null ? '' : x).replace(/[−–—－]/g, '-').replace(/[,\s()（）]|RM|gms?|pcs/gi, ''); return /^-?\d*\.?\d+$|^-?\d+\.$/.test(s) ? s.replace(/\.$/, '').replace(/^\./, '0.') : ''; };
function parseScan(t) {
  if (!t || t.includes(PH)) return null; // 这是我们自己写的问题，不是答案
  t = t.replace(/[“”]/g, '"');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { const j = JSON.parse(t.slice(a, b + 1).replace(/\u00a0/g, ' ').replace(/,(\s*[}\]])/g, '$1')); return j && j.sd && Array.isArray(j.rows) ? j : null; } catch (e) { return null; }
}
// 总重量写成「859.34 + 58.58」或「120.00gm - 19.76gm (退)」：[加的, 减的]；只有一个数或看不懂就 null
function sumW(x) {
  const s = String(x == null ? '' : x).split(/[=＝]/)[0].replace(/＋/g, '+').replace(/[−–—－]/g, '-').replace(/[,\s()（）退]|gms?|g/gi, '');
  if (!/^\d+(\.\d+)?([+-]\d+(\.\d+)?)+$/.test(s)) return null;
  const t = s.match(/[+-]?[\d.]+/g), get = m => t.filter(y => (y[0] === '-') === m).map(y => y.replace(/^[+-]/, ''));
  return [get(false), get(true)];
}
function findCust(s) {
  const norm = x => String(x).toLowerCase().replace(/s\/b|sdn\.?|bhd\.?|kedai|emas|gold|jewell?e?ry|&/g, ' ').split(/[^a-z0-9\u4e00-\u9fff]+/).filter(w => w.length > 1);
  const raw = String(s || '').trim().toLowerCase(); if (!raw) return null;
  const ex = db.custs.find(c => c.name.toLowerCase() === raw); if (ex) return ex;
  const w = norm(raw), sc = db.custs.map(c => { const k = norm(c.name + ' ' + (c.alias || '')); return [w.filter(x => k.includes(x)).join('').length, c]; }).sort((a, b) => b[0] - a[0]);
  if (!sc.length || sc[0][0] < 2) return null;
  const top = sc.filter(x => x[0] === sc[0][0]).map(x => x[1]); if (top.length === 1) return top[0];
  const has = top.filter(c => ['gold', 'jewel', 'trading'].some(k => raw.includes(k) && c.name.toLowerCase().includes(k)));
  return has.length === 1 ? has[0] : null;
}
// 名字（或简称）跟单上写的一样，才直接用；只是有点像的要问
function sameCust(s, c) {
  const kind = x => ['gold', 'jewel', 'trading'].filter(k => x.toLowerCase().includes(k)).join(), key = x => String(x || '').toLowerCase().replace(/s\/b|sdn\.?|bhd\.?|kedai|emas|gold|jewell?e?ry|&/g, ' ').split(/[^a-z0-9\u4e00-\u9fff]+/).filter(Boolean).sort().join(' ');
  if (c.alias && key(s) && String(c.alias).split(/[,，、\/]/).some(a => key(a) === key(s))) return true;
  const a = kind(s), b = kind(c.name);
  return !!key(s) && key(s) === key(c.name) && (!a || !b || a === b);
}
function unit(u) { u = String(u || '').trim().toLowerCase(); return /^g/.test(u) ? 'gm' : u === 'k' ? 'K' : /尺|^ch/.test(u) ? '尺' : 'pcs'; }
function realUnit(q, u) { // 件数不会有小数；K 和尺最多一位小数，所以两位小数一定是 gm
  const n = (q.split('.')[1] || '').length;
  return n >= 2 || (n === 1 && u === 'pcs') ? 'gm' : u;
}
function applyScan(j) {
  const keep = { id: v.id, photo: v.photo, date: v.date }, n = Object.assign(blank(), keep), yel = [], notes = [];
  const un = (Array.isArray(j.unsure) ? j.unsure : []).map(String), chk = {};
  const raw = String(j.cust0 || j.cust || '').trim(), like = findCust(raw) || findCust(j.cust), c = like && sameCust(raw, like) ? like : null;
  if (c) Object.assign(n, { cust: c.name, rate: c.rate, up: c.up }); else if (!like) notes.push(raw ? `找不到顾客「${raw}」，是新顾客就按「加新顾客」` : '没读到顾客名，请自己选');
  const two = s => { const p = s.split('.'); return p[1] && p[1].length > 2 ? p[0] + '.' + p[1].slice(0, 2) : s; };
  n.rows = [];
  // 单上的 Item 号：全部都有、由小到大才用，不然照顺序 1、2、3
  const its = j.rows.filter(r => Array.isArray(r) && [r[0], r[2], r[3]].some(num)).map(r => +num(r[5])), okN = its.every((x, i) => Number.isInteger(x) && x > 0 && x < 100 && x >= (its[i - 1] || 0)), at0 = [];
  j.rows.forEach((r, i) => {
    if (!Array.isArray(r)) return;
    let [q, p, t] = [num(r[0]), num(r[2]), num(r[3])];
    if (!q && !p && !t) return;
    const neg = [q, p, t].some(x => x[0] === '-') || r.some(x => /退/.test(x)), abs = x => x.replace(/^-/, '');
    [q, p, t] = [q, p, t].map(abs);
    if (!q && !p && +t < 1) return; // 单独一个几仙的数是尾数，不是一项
    const k = n.rows.length, row = Object.assign(nRow(realUnit(q, unit(r[1]))), { q: two(q), p: two(p) });
    if (neg) row.neg = true;
    if (!(q && p) && t) row.t = two(t); else if (t) chk['L' + k] = t;
    const g = abs(num(r[4])); if (g && row.u !== 'gm') row.g = two(g);
    if (okN) row.n = +num(r[5]);
    n.rows.push(row); at0[k] = i + 1;
  });
  const lb = rowLabs(n.rows);
  n.rows.forEach((row, k) => ['q', 'g', 'p'].forEach(f => { if ((f !== 'g' || row.g) && (okN ? [lb[k].t, row.n] : [at0[k]]).some(x => un.includes(x + f))) yel.push(`row.${k}.${f}`); }));
  const twos = [...new Set(lb.filter(x => x.two).map(x => x.n))]; if (twos.length) notes.push(`一行挤两个的：第 ${twos.join('、')} 行，请对一次`);
  if (!n.rows.length) n.rows.push(nRow());

  // 金：有 Rate 或金额的是结价，其他是升足
  const ups = [], sets = [];
  (Array.isArray(j.gold) ? j.gold : []).forEach((g, i) => {
    if (!Array.isArray(g)) return;
    const [w, pure, rate, amt] = [1, 2, 3, 4].map(x => num(g[x])); if (![w, pure, rate, amt].some(Boolean)) return;
    const k = num(g[0]); const x = { w, pure, rate, amt, k: k && k !== '916' ? k : '', yw: un.includes(`g${i + 1}w`), yr: un.includes(`g${i + 1}r`) };
    (rate || amt ? sets : ups).push(x);
  });
  if (sets.length) n.sets = sets.slice(0, 3).map((x, i) => {
    if (x.yw) yel.push(`set.${i}.w`); if (x.yr) yel.push(`set.${i}.R`);
    if (x.amt && x.rate) chk['sa' + i] = x.amt;
    return Object.assign(nSet(), { k: x.k, w: two(x.w), direct: two(x.rate), amt: x.rate ? '' : two(x.amt) });
  });
  if (ups.length) n.ups = ups.slice(0, 5 - n.sets.length).map((x, i) => {
    const u = Object.assign(nUp(), { k: x.k });
    if (x.w) chk['uw' + i] = x.w; if (x.pure) chk['up' + i] = x.pure;
    if (ups.length > 1 && i > 0) { u.w = two(x.w); if (x.yw) yel.push(`up.${i}.w`); }
    if (ups.length > 1 && +x.w && +x.pure) { // 两行升足：% 从 纯金 ÷ 重量 看出来
      const mine = Calc.r2([P(x.w)[0] * P(n.rate || '0')[0], P(x.w)[1] + P(n.rate || '0')[1] + 2]);
      if (mine !== C(x.pure)) { u.pct = String(Math.round(+x.pure / +x.w * 1000)); yel.push(`up.${i}.P`); }
    }
    return u;
  });
  // 总重量：全部 gm 时由 App 加；有按件又没写重量的才照单上填
  const m = sumW(j.weight), add = l => l.reduce((a, b) => a + C(b), 0n), c0 = compute(n), ret = c0.ret, allGm = c0.autoW !== null, plain = c => fmt(c).replace(/,/g, '');
  let w = m ? plain(add(m[0]) - (ret ? 0n : add(m[1]))) : num(j.weight); // 有退货行的，减的由退货行来减
  const parts = [...ups, ...sets].map(x => C(x.w)), net = parts.length && parts.every(x => x !== null) ? parts.reduce((a, b) => a + b, 0n) : null;
  if (ret && w && !(m && m[1].length) && C(w) === (allGm ? c0.autoW - ret : net)) w = plain(C(w) + ret); // 抄到的是减了退货的，加回去
  if (!allGm) {
    if (w) n.W = two(w);
    const sh = m && m[0].join(' + ') + (ret ? '' : m[1].map(x => ' − ' + x).join(''));
    if (sh && sh !== m[0][0] && C(w) === add(m[0]) - (ret ? 0n : add(m[1]))) n.Wx = [sh, n.W]; // 画面写出是怎样加的
    else if (net !== null) n.W = plain(net + ret);
    if (un.includes('weight')) yel.push('x.0.W');
  } else if (w) { const a = compute(n).autoW; if (a !== C(w)) notes.push(`总重量单上写 ${w}，加起来是 ${fmt(a)}`); }
  if (!c && raw) n.sc0 = raw;
  if (num(j.sub)) chk.sub = num(j.sub);
  if (num(j.total)) chk.tot = num(j.total);
  n.chk = chk; n.sc = { yel, notes, tot: !!chk.tot }; if (n.sc0) { n.sc.newc = n.sc0; delete n.sc0; if (like) n.sc.like = like.name; }
  db.wait = false; if (N) N.waiting(false);
  v = n; db.dirty = true; cur = { t: 'x', i: 0, f: 'total' }; ci = 0;
  persist(); close(); draw(); setPad(false);
}
const unYel = id => { if (v.sc && v.sc.yel.includes(id)) { v.sc.yel = v.sc.yel.filter(x => x !== id); touch(); } };

/* ---------- 上面的提示条 ---------- */
function banner() {
  const B = $('#ban');
  if (db.wait) {
    B.innerHTML = `<div><b>等 ${ai()} 的答案</b><br>在 ${ai()} 按「复制」，回来按「贴上」</div><button data-s="paste">贴上</button><button data-s="again">再发一次</button><button data-s="x" class="xx" aria-label="关掉">✕</button>`;
  } else if (v.sc) {
    const it = items(), tot = it.find(x => x[0] === 'tot'), L = [];
    const bad = it.filter(([k, , c]) => v.chk[k] && C(v.chk[k]) !== c && k !== 'tot' && !(k === 'sub' && !o.hasGold && C(v.chk.sub) === o.total));
    const wt = v.chk.tot ? C(v.chk.tot) : null;
    if (!tot || wt === null) L.push(`<b class="q">${wt === null ? '单上没写 Total，没得比' : '还没算到 Total'}</b>`);
    else L.push(wt === tot[2] ? `<b>✓ Total ${rm(wt)} 跟单上一样</b>` : `<b class="q">✗ Total 单上写 ${fmt(wt).replace(/\.00$/, '')}，算出来 ${fmt(tot[2]).replace(/\.00$/, '')}</b>`);
    v.sc.notes.forEach(n => L.push(esc(n)));
    bad.forEach(([k, n, c]) => { const w = C(v.chk[k]), d = w - c; L.push(`${n} 单上写 ${fmt(w).replace(/\.00$/, '')}，${d > 0n ? '多' : '少'} ${fmt(d < 0n ? -d : d)}`); });
    if (v.sc.yel.length) L.push(`黄色 ${v.sc.yel.length} 格看不清楚，请对一次`);
    const more = L.length - 4, lk = v.sc.like && !v.cust && db.custs.find(c => c.name === v.sc.like);
    B.innerHTML = (lk ? `<div class="ask"><div>单上写<b>${esc(v.sc.newc)}</b></div><div>是不是这个旧顾客？<b>${esc(lk.name)}　× ${three(lk.rate)}%</b></div><p><button data-s="yes">是，就是他</button><button data-s="addc" class="nw">不是，加新顾客</button></p><button data-s="oth" class="ot">选别的顾客</button></div>` : '') + `<div data-s="chk">${L.slice(0, more > 0 ? 3 : 4).join('<br>')}${more > 0 ? `<br>还有 ${more + 1} 个，按这里看` : ''}</div>${v.sc.newc && !v.cust && !lk ? '<button data-s="addc">加新顾客</button>' : ''}${v.photo ? '<button data-s="photo">看照片</button>' : ''}<button data-s="x" class="xx" aria-label="关掉">✕</button>`;
  } else B.innerHTML = '';
  B.style.display = B.innerHTML ? 'flex' : 'none';
  if (v.sc) v.sc.yel.forEach(id => {
    const [t, i, f] = id.split('.'), e = t === 'row' ? $(`#rows [data-i="${i}"][data-f="${f}"]`) : $(`#tot [data-c="${id}"]`);
    if (e) e.classList.add('yl');
  });
}
$('#ban').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  const s = b.dataset.s;
  if (s === 'photo') photo();
  if (s === 'yes') { const c = db.custs.find(c => c.name === v.sc.like); if (c) useCust(c); }
  if (s === 'oth') pickCust();
  if (s === 'addc') editCust(null, false, v.sc.newc);
  if (s === 'paste') paste();
  if (s === 'again') { if (v.photo) N && N.send(v.photo, prompt(), ai()); else scanMenu(); }
  if (s === 'x') { if (db.wait) { db.wait = false; if (N) N.waiting(false); } else v.sc = null; touch(); draw(); }
  if (s === 'chk') { const all = v.sc.notes; if (all.length > 3) return menu('要看的地方', all.map(n => [n, close])); if (items().length) { setPad(true); mode = 'check'; ci = 0; drawLayer(); } }
});

/* ---------- 按钮 ---------- */
function scanMenu() {
  const n = ai(), a = {
    cam: () => N && N.scan(true, prompt(), n), pick: () => N && N.scan(false, prompt(), n), paste,
    same: () => { db.wait = true; N.waiting(true); touch(); N.send(v.photo, prompt(), n); close(); draw(); }
  };
  AIS.forEach((x, i) => { a['ai' + i] = () => { db.ai = x; persist(); scanMenu(); }; });
  sheet(`<h3>扫描单</h3><div class="lab">用哪个来读</div><div class="ai">${AIS.map((x, i) => `<button data-x="ai${i}" class="${x === n ? 'on' : ''}" aria-pressed="${x === n}">${x}</button>`).join('')}</div><div class="stp"><i>1</i><div>拍单，发去 ${n}<small>要读什么，App 会帮你写好、复制好</small></div></div><div class="stp"><i>2</i><div>${n} 读好后，按「复制」</div></div><div class="stp" style="border:0"><i>3</i><div>回到算单，按「贴上」<small>iPhone 会问你一次，再按「粘贴」</small></div></div>
${v.photo ? `<button class="btn" style="flex:none;margin-top:4px;color:var(--go);font-weight:600" data-x="same">用刚才的照片，发去 ${n}</button>` : ''}<button class="btn ok" style="height:54px;font-size:18px;margin-top:8px;flex:none" data-x="cam">拍照</button><div class="bt" style="grid-template-columns:1fr 1fr;margin-top:10px"><button class="btn" data-x="pick">从相册选</button><button class="btn" data-x="paste">贴上答案</button></div>`, a);
}
const filled = () => used() && (v.rows.some(r => r.q || r.p || r.t) || v.W || v.total);
$('#scan').onclick = () => {
  if (db.wait || !filled()) return scanMenu();
  menu('这张单已经有数字', [['存好这张，开新的来扫描', () => { save(); start(blank()); scanMenu(); }], ['扫描，盖掉这张', scanMenu, 1], ['取消', close]]);
};
let manual = false;
function paste() { manual = true; if (N) N.paste(); else navigator.clipboard.readText().then(onClip); }
window.onClip = t => {
  const m = manual; manual = false;
  const j = parseScan(t);
  if (j) { if (N) N.used(); applyScan(j); return toast('填好了，请对一次'); }
  if (m) toast(t && t.includes('"sd"') && !t.includes(PH) ? '答案不完整，请再复制一次' : '还没有复制到答案');
};
window.onFocusApp = () => { if (db.wait && N) N.paste(); };
window.onPhoto = name => { if (!name) return toast('没有照片'); v.photo = name; db.wait = true; N.waiting(true); db.dirty = true; persist(); close(); draw(); };
window.onNative = s => toast(s);

async function photo() {
  const src = await N.photo(v.photo); if (!src) return toast('照片已经不在了');
  $('#layer').innerHTML = `<div class="full pv" style="bottom:0;z-index:7"><div class="bar"><span>照片</span><button data-x="back">返回</button></div><div class="pw"><img id="pi" alt="单的照片" src="${src}"></div></div>`;
  acts = { back: () => { close(); draw(); } };
  const im = $('#pi'), w = im.parentNode; let z = 1; // 按一下放大，再按一下缩小
  im.onclick = e => {
    const r = im.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, b = w.getBoundingClientRect();
    z = z === 1 ? 2.4 : 1; im.style.width = z * 100 + '%';
    w.scrollLeft = fx * im.offsetWidth - (e.clientX - b.left); w.scrollTop = fy * im.offsetHeight - (e.clientY - b.top);
  };
}
if (N && N.keep) N.keep(JSON.stringify([v.photo, ...db.recs.map(r => r.photo)].filter(Boolean)));
if (N && db.wait) N.waiting(true);
draw(true);
