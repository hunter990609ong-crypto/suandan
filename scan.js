'use strict';
/* 扫描单：拍照 → 发给 ChatGPT、Gemini 或 Claude 读 → 复制答案 → 回来自动填。App 自己不上网。 */
const PH = '请只回复一个代码框';
function prompt(short) { // short：写在说明图上的，不放顾客名单（字太多会看不清），名字回来 App 自己对
  const names = db.custs.map(c => c.name + (c.alias ? `（${c.alias}）` : '')).join('；');
  return `请读这张手写的 JM 单（有两种纸：一种写 INVOICE，一种是中文的，有 品名、數量、單價、工銀），把顾客名、每一行的货名（Description）和数字都照抄下来，三样都不可以漏。不要自己计算，不要更正单上的错。
${PH}，里面是 JSON，不要写别的字。格式（这是格式说明，尖括号换成单上的内容）：
{"sd":1,"cust":"<顾客>","cust0":"<单上写的顾客名>","inv":"<单号>","date":"<日/月/年>","rows":[["<Quantity 数字>","<单位>","<Unit Price 数字>","<Total 数字>","<括号里的重量>","<Item 号>","<货名>"]],"weight":"<总重量>","sub":"<Subtotal>","gold":[["<Type of Gold>","<Weight>","<Pure Gold>","<Rate>","<金额 RM.仙>"]],"total":"<Total RM>","unsure":["<看不清的格子>"]}
规则：
1. 每一项一行，照单上的顺序。单位只用 gm、pcs、K、尺。数量后面写 gm 就是 gm；写 K 就是 K；写尺就是尺；只写件数（整数）就是 pcs；有两位小数的（如 18.37）一定是 gm。数字照写，9.50 不要写成 9.5。Description 里面用括号写的重量（如 (2.47gm)），是这一项一共的重量，数字写进第 5 格；没有括号的重量（如 2.5gm、3-5.5gm）是一个的大小，不是数量，第 5 格留 ""，把它写在货名后面。
2. 数字只写数字，不要单位、逗号或 RM。没写的留 ""。Rounding（如 -0.19、+0.02）不要当成一项。货的下面画一条线、写着全部加起来的数（如 845.80），也不是一项，写进 sub。退货那行（写着「退」，或数量、Total 是负数，常在最下面第 20 行）也是一项，一定要抄，数量和 Total 前面都加 -，例如 ["-5.20","gm","10","-52","","20","Return"]。第 6 格是单上最左边印好的 Item 号，照抄。同一个 Item 号里挤了两项的（左上一组、右下一组），一定要拆成两项，先左上、后右下，不要配错：左上的数量配左上的单价和左上的 Total，右下的配右下的；两项的第 6 格写同一个 Item 号。划掉的不要。
3. weight 是整张单的总重量（通常写在 Subtotal 左边）；写成几个数相加或相减的（如 859.34 + 58.58、120.00 - 19.76），整条照抄，不要自己加减，也不要只抄一个数；没写就留 ""。
4. gold 是下面 Type of Gold 那个表，有写的每行都抄；只写 916、别的格子都空的，就是 ["916","","","",""]。中文那种纸没有这个表，会在空的行写「916: 158.48gm → 148.18gm」，就是 ["916","158.48","148.18","",""]，不要当成一项。
5. 看不清的照最像的写，再放进 unsure（行用 Item 号；挤两项的写 "7上q"、"7下q"）：第 3 行数量写 "3q"，第 3 行单价写 "3p"，第 3 行括号重量写 "3g"，第 3 行货名写 "3d"，总重量写 "weight"，gold 第 1 行重量写 "g1w"，Rate 写 "g1r"。
6. ${short ? 'cust 和 cust0 都照单上手写的顾客名抄，不要改。' : `cust 从这个名单选最像的，完整照抄（不要抄括号）；名单里没有就照单上写。cust0 一定照单上手写的抄，不要看名单、不要改：${names}`}
7. 顾客名在 Customer Name 或 M/S 那里。inv 是右上角 No: JM (A) 或 No: A 旁边的单号，只抄数字；date 是 Date 那里的日期，照 日/月/年 写。没写就留 ""；看不清的把 "inv" 或 "date" 放进 unsure。
8. 第 7 格是 Description 那里手写的货名，每一行都要看、都要抄，例如 ["7.78","gm","13","101.14","","1","RT COCO KING 手 2.6gm"]。最左边的种类（RT、Cincin、Loket、Subang 等）、中间的名字、右边的大小（2.6gm）都连在一起写。单上手写像 Cow King、Coco King 的，一律写 COCO KING。其他照抄：中文、马来文、简写都照样写，不要翻译、不要改成别的字。括号里的重量不用再写。画 " 或一条直线表示跟上面一样的，写 〃，后面再写这一行自己的，例如 "〃 3.5gm"、"〃 (B) 10gm"。那一行真的没写货名，就写 "-"，不要留空，也不要自己猜。看不清的写最像的，再放进 unsure。`;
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
// 货名对工钱 App 的款式名字（sync.js 存在 sdst）。很像、而且只有一个最像的，才换成那边的写法；数字、1C/2C 不同就不换；拿不准就照手写的
const ckKey = s => String(s).toLowerCase().replace(/手链/g, '手').replace(/项链/g, '链').replace(/[\s()（）\[\]\-–—.,·/／]+/g, '');
const ckHan = s => s.replace(/[^\u2e80-\u9fff]/g, '').length; // 中文字数要一样，才不会把「轻装」这种字弄丢
const ckNum = s => (String(s).toLowerCase().match(/\d+(?:\.\d+)?c?/g) || []).sort().join();
function near(a, b, max) { // 改几个字才一样；超过 max 就不用算下去
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return p[b.length];
}
let ckRaw = '', ckL = [], ckW = [];
function styles() {
  let raw = ''; try { raw = localStorage.getItem('sdst') || ''; } catch (e) {}
  if (raw !== ckRaw) {
    ckRaw = raw; let n = []; try { n = JSON.parse(raw || '[]'); } catch (e) {}
    const m = new Map(), w = new Map();
    n.forEach(x => { const k = ckKey(x); if (k.length > 1 && !m.has(k)) m.set(k, x); (String(x).match(/[A-Za-z]{2,}(?: [A-Za-z]{2,})*/g) || []).forEach(t => { if (t.length > 4 && !w.has(t.toLowerCase())) w.set(t.toLowerCase(), t); }); });
    ckL = [...m].map(([k, x]) => ({ k, x, n: ckNum(x) })); ckW = [...w].map(([k, x]) => ({ k, x }));
  }
  return ckL;
}
const best = (L, k, max) => { let b = max + 1, r = []; L.forEach(o => { const d = near(k, o.k, max); if (d < b) { b = d; r = [o]; } else if (d === b && d <= max) r.push(o); }); return r.length === 1 ? r[0] : null; };
function fixName(d) {
  d = d.replace(/\bco(?:w|co|c|o)\s*king\b/gi, 'COCO KING');
  if (!styles().length || /^[〃"]/.test(d)) return d;
  const { cat, nm, sz } = nameParts(d); if (!nm) return d;
  const t = /^(.*?)((?:\s*[（(]\s*[A-Z]{1,2}\s*[）)])?)$/i.exec(nm), k = ckKey(t[1]), nu = ckNum(t[1]), join = x => [cat, x + (t[2] ? ' ' + t[2].trim() : ''), sz].filter(Boolean).join(' ');
  if (k.length < 2) return d;
  const same = ckL.find(o => o.k === k); if (same) return join(same.x);
  const b = k.length > 3 ? best(ckL.filter(o => o.n === nu && ckHan(o.k) === ckHan(k)), k, Math.floor(k.length / 5) || 1) : null; if (b) return join(b.x);
  // 整个名字对不到，就只改里面的英文名（Cow King → COCO KING）
  return join(t[1].replace(/[A-Za-z]{2,}(?: [A-Za-z]{2,})*/g, w => { const l = w.toLowerCase(); if (l.length < 5 || ckW.some(o => o.k === l && o.x === w)) return w; const e = ckW.find(o => o.k === l) || best(ckW, l, Math.floor(l.length / 5)); return e ? e.x : w; }));
}
function applyScan(j) {
  const keep = { id: v.id, photo: v.photo, date: v.date }, n = Object.assign(blank(), keep), yel = [], notes = [];
  const un = (Array.isArray(j.unsure) ? j.unsure : []).map(String), chk = {};
  const raw = String(j.cust0 || j.cust || '').trim(), like = findCust(raw) || findCust(j.cust), c = like && sameCust(raw, like) ? like : null;
  if (c) Object.assign(n, { cust: c.name, rate: c.rate, up: c.up }); else if (!like) notes.push(raw ? `找不到顾客「${raw}」，是新顾客就按「加新顾客」` : '没读到顾客名，请自己选');
  const two = s => { const p = s.split('.'); return p[1] && p[1].length > 2 ? p[0] + '.' + p[1].slice(0, 2) : s; };
  // 单号和日期：照纸上的；日期不合理（将来的、超过一年前的、没有这一天的）就不用
  n.no = (/\d{1,8}/.exec(String(j.inv || '')) || [''])[0];
  const dm = /^\s*(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4}|\d{2})\s*$/.exec(String(j.date || ''));
  if (dm) { const y = +dm[3] % 100 + 2000, d = new Date(y, dm[2] - 1, +dm[1]), ago = (Date.now() - d) / 864e5; if (d.getMonth() === dm[2] - 1 && ago >= 0 && ago < 366) { n.date = [dm[1], dm[2]].map(x => x.padStart(2, '0')).join('/') + '/' + y; n.pd = 1; } }
  if (n.no && un.includes('inv')) notes.push(`单号 ${n.no} 看不清，请对一次`);
  if (n.pd && un.includes('date')) notes.push(`日期 ${n.date} 看不清，请对一次`);
  n.rows = []; let seen = false; const fixed = [];
  // 单上的 Item 号：全部都有、由小到大才用，不然照顺序 1、2、3
  const its = j.rows.filter(r => Array.isArray(r) && [r[0], r[2], r[3]].some(num)).map(r => +num(r[5])), okN = its.every((x, i) => Number.isInteger(x) && x > 0 && x < 100 && x >= (its[i - 1] || 0)), at0 = [];
  j.rows.forEach((r, i) => {
    if (!Array.isArray(r)) return;
    let [q, p, t] = [num(r[0]), num(r[2]), num(r[3])];
    if (!q && !p && !t) return;
    if (!q && !p && t && n.rows.length > 1) { const z = Calc.compute(n); if (C(t) === z.sub) { if (!num(j.sub)) j.sub = t; return; } } // 画线加起来的数，不是一项
    const neg = [q, p, t].some(x => x[0] === '-') || r.some(x => /退/.test(x)), abs = x => x.replace(/^-/, '');
    [q, p, t] = [q, p, t].map(abs);
    if (!q && !p && +t < 1) return; // 单独一个几仙的数是尾数，不是一项
    const k = n.rows.length, row = Object.assign(nRow(realUnit(q, unit(r[1]))), { q: two(q), p: two(p) });
    if (neg) row.neg = true;
    if (!(q && p) && t) row.t = two(t); else if (t) chk['L' + k] = t;
    const g = abs(num(r[4])); if (g && row.u !== 'gm') row.g = two(g);
    if (okN) row.n = +num(r[5]);
    const nm = String(r[6] == null ? '' : r[6]).replace(/\s+/g, ' ').trim().slice(0, 60); if (nm) seen = true; if (nm && !/^[-–—]+$/.test(nm)) { row.d = fixName(nm).slice(0, 60); if (row.d !== nm) { row.d0 = nm; const han = x => ckKey(x).replace(/[^\u2e80-\u9fff]/g, ''); if (han(nm) !== han(row.d)) fixed.push(`${okN ? row.n : k + 1}.「${nameParts(nm).nm}」→「${nameParts(row.d).nm}」`); } } // d0：单上原本的字 // 「-」是单上真的没写
    n.rows.push(row); at0[k] = i + 1;
  });
  const lb = rowLabs(n.rows);
  n.rows.forEach((row, k) => ['q', 'g', 'p'].forEach(f => { if ((f !== 'g' || row.g) && (okN ? [lb[k].t, row.n] : [at0[k]]).some(x => un.includes(x + f))) yel.push(`row.${k}.${f}`); }));
  const bad = n.rows.map((row, k) => row.d && (okN ? [lb[k].t, row.n] : [at0[k]]).some(x => un.includes(x + 'd')) ? (okN ? lb[k].t : k + 1) : '').filter(Boolean); if (bad.length) notes.push(`货名看不清：第 ${[...new Set(bad)].join('、')} 行，按「看单」可以改`);
  if (fixed.length) notes.push(`货名照工钱 App 改了，请看对不对：${fixed.slice(0, 3).join('，')}${fixed.length > 3 ? ' …' : ''}`);
  if (n.rows.length && !seen) notes.push(`${ai()} 没有读货名。单上有写的话，按「看单」→「货名 改」来填`);
  const twos = [...new Set(lb.filter(x => x.two).map(x => x.n))]; if (twos.length) notes.push(`一行挤两个的：第 ${twos.join('、')} 行，请对一次`);
  if (!n.rows.length) n.rows.push(nRow());

  // 金：有 Rate 或金额的是结价，其他是升足
  const ups = [], sets = [], G = (Array.isArray(j.gold) ? j.gold : []).filter(Array.isArray);
  if (G.some(g => num(g[0])) && !G.some(g => [1, 2, 3, 4].some(x => num(g[x]))) && !num(j.total)) { // 下面只写 916、Total 空着：顾客还没决定升足还是结价
    n.tbd = 1; const k = num(G[0][0]); if (k && k !== '916') n.ups = [Object.assign(nUp(), { k })];
    notes.push('单上还没写升足或结价，先当「金未定」');
  }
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
/* 跳去第一个有问题的格子 */
function toIssue() { const m = miss()[0]; if (m) { setPad(true); cur = { t: 'row', i: m.i, f: m.f }; } else { const i = v.rows.findIndex(r => r.mk); if (i >= 0) cur = { t: 'row', i, f: 'q' }; } draw(true); }
function banner() {
  const B = $('#ban');
  if (db.wait) {
    B.className = 'y'; B.innerHTML = `<div><b>⏳ 等 ${ai()} 的答案${v.wq ? `（${v.wq.length} 张照片）` : ''}</b><br>在 ${ai()} 按「复制」，回来按「贴上」</div><button data-s="paste">贴上</button><button data-s="again">再发一次</button><button data-s="x" class="xx" aria-label="关掉">✕</button>`;
  } else if (miss().length + asks().length) { // 一开始全部写出来，按一下或按 ✕ 就收成一行；打开键盘也会收，不挡住要填的格子（用户定的）
    // 每个问题自己有按钮：缺的「去填」，看不清的「去改」或「✓ 对了」，退货「✓ 对了」（用户说找不到，所以做大、做绿色）
    const Q = [...miss().map(x => ({ i: x.i, f: x.f, s: x.s, w: v.rows[x.i][x.f] })), ...asks().map(r => ({ i: v.rows.indexOf(r), f: '', s: `写「${esc(r.mk)}」，${r.neg ? '当退货减' : '还没有减'}` }))].sort((a, b) => a.i - b.i), n = Q.length, left = n > 1 ? `<small>还有 ${n - 1} 个</small>` : '';
    const say = x => `${lineNo(x.i)}${x.s}${x.f && x.w ? `：${esc(x.w)}` : ''}`, bt = (x, s, t, c = '') => `<button data-s="${s}" data-i="${x.i}" data-f="${x.f}"${c}>${t}</button>`;
    const act = (x, one) => (x.f && !(one && x.w) ? bt(x, 'go', x.w ? '去改' : '去填') : '') + (!x.f || x.w ? bt(x, 'ok', '✓ 对了', ' class="okb"') : '');
    const col = asks().length ? 'x' : 'y';
    if (!v.min) { B.className = col + ' all'; B.innerHTML = `<div data-s="min"><b>有 ${n} 个问题</b>${Q.map(x => `<p><span>${say(x)}</span>${act(x)}</p>`).join('')}</div><button data-s="min" class="xx" aria-label="收成一行">✕</button>`; }
    else { B.className = (Q[0].f ? 'y' : 'x') + ' one'; B.innerHTML = `<div data-s="max"><b>${say(Q[0])}</b>${left}</div>${act(Q[0], true)}`; }
  } else if (v.sc) {
    const it = items(), tot = it.find(x => x[0] === 'tot'), L = [];
    const bad = it.filter(([k, , c]) => v.chk[k] && C(v.chk[k]) !== c && k !== 'tot' && !(k === 'sub' && !o.hasGold && C(v.chk.sub) === o.total));
    const wt = v.chk.tot ? C(v.chk.tot) : null;
    // 没问题就不写，问题解决了整条自己消失（用户定的）
    if (wt === null) ;
    else if (!tot) L.push('<b>还没算到 Total</b>');
    else if (wt !== tot[2]) L.push(`<b class="q">✗ Total 单上写 ${fmt(wt).replace(/\.00$/, '')}，算出来 ${fmt(tot[2]).replace(/\.00$/, '')}</b>`);
    v.sc.notes.forEach(n => L.push(n[0] === '⚠' ? `<b class="q">${esc(n)}</b>` : esc(n)));
    bad.forEach(([k, n, c]) => { const w = C(v.chk[k]), d = w - c; L.push(`${n} 单上写 ${fmt(w).replace(/\.00$/, '')}，${d > 0n ? '多' : '少'} ${fmt(d < 0n ? -d : d)}`); });
    const y2 = v.sc.yel.filter(y => y.slice(0, 4) !== 'row.').length; if (y2) L.push(`👉 下面黄色 ${y2} 格看不清，请对一次`);
    B.className = /✗|⚠/.test(L.join('')) || bad.length ? 'x' : 'y';
    if (kb) { // 打开键盘时只留一行，按一下就收键盘看全部
      if (v.sc.newc && !v.cust) L.unshift(`单上写「${esc(v.sc.newc)}」，还没选顾客`);
      B.className += ' one'; B.innerHTML = L.length ? `<div data-s="all">${L[0]}${L.length > 1 ? `<small>还有 ${L.length - 1} 个</small>` : ''}</div><button data-s="all">看</button>` : '';
    } else {
    const more = L.length - 7, lk = v.sc.like && !v.cust && db.custs.find(c => c.name === v.sc.like);
    B.innerHTML = (lk ? `<div class="ask"><div>单上写<b>${esc(v.sc.newc)}</b></div><div>是不是这个旧顾客？<b>${esc(lk.name)}　× ${three(lk.rate)}%</b></div><p><button data-s="yes">是，就是他</button><button data-s="addc" class="nw">不是，加新顾客</button></p><button data-s="oth" class="ot">选别的顾客</button></div>` : '') + `<div data-s="chk">${L.slice(0, more > 0 ? 6 : 7).join('<br>')}${more > 0 ? `<br>还有 ${more + 1} 个，按这里看` : ''}</div>${v.sc.newc && !v.cust && !lk ? '<button data-s="addc">加新顾客</button>' : ''}${v.photo ? '<button data-s="photo">看照片</button>' : ''}<button data-s="x" class="xx" aria-label="关掉">✕</button>`;
    if (!L.length && !lk && !(v.sc.newc && !v.cust)) B.innerHTML = '';
    }
  } else B.innerHTML = '';
  B.style.display = B.innerHTML ? 'flex' : 'none';
  [...new Set([...(v.sc ? v.sc.yel : []), ...miss().map(x => `row.${x.i}.${x.f}`)])].forEach(id => {
    const [t, i, f] = id.split('.'), e = t === 'row' ? $(`#rows [data-i="${i}"][data-f="${f}"]`) : $(`#tot [data-c="${id}"]`);
    if (e) e.classList.add('yl');
  });
}
let okAt = 0;
$('#ban').addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  const s = b.dataset.s;
  if (s === 'photo') photo();
  if (s === 'yes') { const c = db.custs.find(c => c.name === v.sc.like); if (c) useCust(c); }
  if (s === 'oth') pickCust();
  if (s === 'addc') editCust(null, false, v.sc.newc);
  if (s === 'paste') paste();
  if (s === 'again') { if (v.wq) N.sendW(v.wq, ai()); else if (v.photo) N && N.send(v.photo, prompt(), ai()); else scanMenu(); }
  if (s === 'x') { if (db.wait) { db.wait = false; delete v.wq; if (N) N.waiting(false); } else v.sc = null; touch(); draw(); }
  if (s === 'ok') {
    if (Date.now() - okAt < 350) return; okAt = Date.now(); // 按一下，下一个会补上来，连按两下不要算两个
    const { i, f } = b.dataset; if (f) unYel(`row.${i}.${f}`); else delete v.rows[i].mk;
    if (!kb) sortPh(); touch(); draw(); if (!held()) toast('✓ 全部对好了');
  }
  if (s === 'go') { setPad(true); cur = { t: 'row', i: +b.dataset.i, f: b.dataset.f }; draw(true); }
  if (s === 'min') { v.min = true; touch(); draw(); }
  if (s === 'max') { delete v.min; if (kb) setPad(false); touch(); draw(); }
  if (s === 'all') { setPad(false); draw(); }
  if (s === 'chk') { const all = v.sc.notes; if (all.length > 3) return menu('要看的地方', all.map(n => [n, close])); if (items().length) { setPad(true); mode = 'check'; ci = 0; drawLayer(); } }
});

/* ---------- 按钮 ---------- */
/* 照相机按钮：扫描单（打开相机）或从照片选几张。照片是单还是称重，由 AI 分 */
function scanMenu() {
  const n = ai(), nat = !(N && N.weighIn), a = {
    cam: () => N && N.scan(true, prompt(), n), pick: () => N && N.scan(false, prompt(), n), paste,
    see: () => photo(),
    same: () => { const p = v.photo; if (nat) { delete v.wq; db.wait = true; N.waiting(true); touch(); N.send(p, prompt(), n); } else { v.wq = [p]; db.wait = true; N.waiting(true); touch(); N.sendW(v.wq); } close(); draw(); }
  };
  AIS.forEach((x, i) => { a['ai' + i] = () => { db.ai = x; persist(); scanMenu(); }; });
  const big = (x, id, t, s, svg, at) => nat ? `<button class="btn ok cho" data-x="${x}">${svg}<span>${t}<small>${s}</small></span></button>` : `<div class="btn ok cho fi">${svg}<span>${t}<small>${s}</small></span><input type="file" id="${id}" accept="image/*" ${at} aria-label="${t}"></div>`;
  sheet(`<h3>照片</h3><div class="lab">用哪个来读</div><div class="ai">${AIS.map((x, i) => `<button data-x="ai${i}" class="${x === n ? 'on' : ''}" aria-pressed="${x === n}">${x}</button>`).join('')}</div>
${big('cam', 'wc', '扫描单', '打开相机来拍', '<svg width="30" height="30" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>', 'capture="environment"')}
${big('pick', 'wf', '从照片中选择', `单或称重照片都可以，自己会分`, '<svg width="30" height="30" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4 3 2 4-4 5 5"/></svg>', 'multiple')}
${v.photo ? `<button class="btn" style="flex:none;margin-top:10px;color:var(--go);font-weight:600" data-x="same">用刚才的照片，再发去 ${n}</button>` : ''}${v.photo ? '<button class="btn" style="flex:none;margin-top:10px" data-x="see">看这张单的照片</button>' : ''}<button class="btn" style="flex:none;margin-top:10px" data-x="paste">贴上答案</button><div class="lab" id="wsay" role="status" style="margin:8px 0 0;min-height:20px"></div>`, a);
  if (nat) return;
  // 手指直接按到透明的选照片格子，不靠程序代按（有的手机、有的 App 里面会挡）
  const say = t => { const e = $('#wsay'); if (e) e.textContent = t; };
  ['#wf', '#wc'].forEach(s => {
    const e = $(s); let away = false, tm;
    const gone = () => { away = true; };
    e.onclick = () => {
      away = false; say('按到了，等手机打开…'); addEventListener('blur', gone, { once: true }); document.addEventListener('visibilitychange', gone, { once: true });
      clearTimeout(tm); tm = setTimeout(() => { if (!away && !document.hidden && document.hasFocus()) say(s === '#wc' ? '手机没有打开相机，请再按一次' : '手机没有打开相册，请再按一次'); }, 3000);
    };
    e.oncancel = () => { clearTimeout(tm); say('没有选照片就回来了'); };
    e.onchange = () => { clearTimeout(tm); N.weighIn([...e.files]); };
  });
}
const filled = () => used() && v.rows.some(r => r.q || r.p || r.t) || !!(v.W || v.total);
$('#scan').onclick = scanMenu;
let manual = false;
function paste() { manual = true; if (N) N.paste(); else navigator.clipboard.readText().then(onClip); }
window.onClip = t => {
  const m = manual; manual = false;
  const a = parseAns(t);
  if (a) { if (a.weigh && !v.wq) return m && toast('没有在等的称重照片'); return applyAns(a); }
  if (m) toast(t && /"(sd|wt|both)"/.test(t) && !t.includes(PH) ? '答案不完整，请再复制一次' : '还没有复制到答案');
};
window.onFocusApp = () => { if (db.wait && N) N.paste(); };
window.onPhoto = name => { if (!name) return toast('没有照片'); v.photo = name; delete v.wq; db.wait = true; N.waiting(true); db.dirty = true; persist(); close(); draw(); };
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
if (N && N.keep) N.keep(JSON.stringify([v, ...db.recs].flatMap(r => [r.photo, ...(r.wq || []), ...(r.rows || []).map(x => x.ph)]).filter(Boolean)));
if (N && db.wait) N.waiting(true);
draw(true);
