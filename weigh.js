'use strict';
/* 称重照片：一次选几张 → 发给 ChatGPT、Gemini 或 Claude 读重量和单价 → 复制答案 → 一张照片填一行。
   等答案的照片放在 v.wq，每行的照片名字放在 row.ph。照片只在手机里。 */
const WMAX = 9; // 一次最多几张；再加一张说明图就是 10 张，AI 那边一次通常最多 10 张
const wmax = () => ai() === 'Gemini' ? WMAX - 1 : WMAX; // Gemini 有两张说明图
/* 照片号故意不连续：写 1、2、3 的话，AI 会自己按价钱排好再重新编号，照片就配错（用户遇过） */
const PNO = ['K7', 'R4', 'T2', 'H3', 'P8', 'D5', 'X6', 'F9', 'E1'];
const phNo = (s, n) => { if (n === 1) return 1; const t = String(s == null ? '' : s).trim().toUpperCase(), k = PNO.indexOf(t); return k >= 0 ? k + 1 : +num(t); }; // 第几张；它只写数字的也先收，再叫人对
function wPrompt(n) {
  return `请读这 ${n} 张称重照片，把重量和单价照抄下来。不要计算。
${PH}，里面是 JSON，不要写别的字。格式（尖括号换成照片上的内容）：
{"wt":1,"cust0":"<顾客名>","rows":[["<照片号>","<重量>","<单价>","<单位>","<件数>","<退货的字>"]],"unsure":["<看不清的格子>"]}
规则：
1. ${n > 1 ? `每张照片最上面加了一条白边，里面红底白字的就是照片号：${PNO.slice(0, n).join('、')}。照抄，不要改成 1、2、3。每张称重照片都要有一行，不要漏掉。` : '照片号写 1。'}
2. 重量是电子秤屏幕上的数字（单位 g），小数点后面的也要抄，例如 9.50 不要写成 9.5。算件的也要抄重量。
3. 单价是手写或打字在袋子、纸或照片上的数字，例如 17 或 6.5。款式名字和款号（例如英文名下面的四位数）、尺上的刻度、秤的按键，都不是单价。
4. 单位是单价怎样算：只有一个价钱、没写别的，就是 gm，件数留 ""。写着「几个 x 价钱」或 /pcs、/pc、/piece、只、粒、个、对的，就是 pcs；写 K 就是 K；写尺就是尺。这三种要把数量写进件数。例如照片上写「3 x 12/pcs」，秤是 1.80，就是 ["1","1.80","12","pcs","3",""]。只写「12/pcs」没写几个的，件数一定留 ""，不要自己数照片里有几个，写成 ["1","1.80","12","pcs","",""]。
5. 照片上任何地方写着 return、退、退货、rosak、defect、坏 这类字（大小写都算），把那个字照抄进第 6 格；没有就留 ""。重量和价钱照样写正数。
6. 只写数字，不要 RM。完全看不到的留 ""，不要猜。
7. 看不清的照最像的写，再放进 unsure：照片 T2 的重量写 "T2w"，单价写 "T2p"，件数或单位写 "T2n"。
8. cust0 是顾客的名字：每张照片的袋子、便条纸、标签上都找一找，有写人名或店名（例如 Kedai Emas ABC、ABC Gold）就照抄，不要改。写在哪一张都可以，只抄一个。JM、秤的牌子、款式名字不是顾客。全部照片都没写才留 ""。
9. 一张一张读：同一行的照片号、重量、单价一定是同一张照片上的。不要按价钱或重量重新排。`;
}
/* 单和称重照片可以一起选，由 AI 看是哪一种（用户定的） */
function mixPrompt(n, img) { // img：写在说明图上的那份
  return `${img ? '这张图是说明，不算照片。请照这里写的，读同时发来的其他照片：' : '如果有一张图上面写满说明，那张不算照片。'}
先看这 ${n} 张照片，每一张是哪一种：
甲、单：一张 JM 单的表格，有 Item 或 No.、Description、Quantity、Unit Price、Total 或 Amount 这些栏，里面是手写的货名和数字。
乙、称重照片：电子秤，屏幕上有重量，旁边或袋子上写着价钱。
全部是单：只照【甲】的格式回复。全部是称重照片：只照【乙】的格式回复。
两种都有：把两个 JSON 放在一起，写成 {"both":[<甲的 JSON>,<乙的 JSON>]}；乙里面只写称重照片，单不要写进去。
单只读一张（先发的那张）。甲的 JSON 里多写两样："no":"<这张单的照片号>"，"more":["<其他单的照片号>"]，没有其他单就写 []。
${PH}，不要写别的字。

【甲】
${prompt(!!img)}

【乙】
${wPrompt(n)}`;
}
/* 给 Gemini 的说明图：它会把图缩小来看，字多字小就漏掉单价，所以话要短、字要大（用户试过） */
function bigNote() {
  return `!这张是说明，不算照片
!每张称重照片抄两个数字：重量、单价
重量 = 电子秤屏幕上的数字，小数照抄。
!单价 = 手写的数字，一定要抄
单价写在袋子、纸条或照片上，例如 17，就是 1 gm 工钱 17。四位数的款号不是单价。
红底白字的 ${PNO.slice(0, 3).join('、')} 这些是照片号，照抄，不要改成 1、2、3。一张照片一行，不要漏。
${PH}，照这个格式：
{"wt":1,"cust0":"<顾客名>","rows":[["<照片号>","<重量>","<单价>","<单位>","<件数>","<退货的字>"]],"unsure":[]}
• 顾客名：袋子或纸条上写的人名、店名，照抄；没写就 ""
• 只写一个价钱：单位 gm，件数 ""
• 写 3 x 12/pcs：单价 12，单位 pcs，件数 3
• 只写 12/pcs：单价 12，单位 pcs，件数 ""
• 有写 return、退、rosak、defect：那个字放第 6 格，没有就 ""
• 看不清：写最像的，unsure 加 "T2p"（照片 T2 的单价）或 "T2w"（重量）；完全看不到才写 ""
如果照片是 JM 的表格单，照另一张小字的说明来读。`;
}
/* 有称重照片的行：有问题的最上面 → 工钱小到大（gm）→ 尺、K → /pcs → 退货；没有照片的行留在原位（用户定的）。有动到就回 true */
function sortPh() {
  const at = v.rows.map((r, i) => r.ph ? i : -1).filter(i => i >= 0), grp = r => r.neg ? 3 : r.u === 'gm' ? 0 : r.u === 'pcs' ? 2 : 1, pr = r => num(r.p) === '' ? 1e12 : +num(r.p);
  const bad = new Set([...miss().map(x => x.i), ...asks().map(r => v.rows.indexOf(r))]), ok = i => bad.has(i) ? 0 : 1;
  const to = at.slice().sort((a, b) => ok(a) - ok(b) || grp(v.rows[a]) - grp(v.rows[b]) || pr(v.rows[a]) - pr(v.rows[b]) || a - b);
  if (to.every((x, k) => x === at[k])) return false;
  const rows = v.rows.slice(), mv = {}; to.forEach((x, k) => { rows[at[k]] = v.rows[x]; mv[x] = at[k]; }); v.rows = rows;
  const m = i => i in mv ? mv[i] : i;
  if (v.sc) v.sc.yel = v.sc.yel.map(y => { const [t, i, f] = y.split('.'); return t === 'row' ? `row.${m(+i)}.${f}` : y; });
  const c = {}; for (const k in v.chk) { const q = /^L(\d+)$/.exec(k); c[q ? 'L' + m(+q[1]) : k] = v.chk[k]; } v.chk = c;
  if (cur.t === 'row') cur.i = m(cur.i);
  return true;
}
function parseAns(t) { // → { slip, weigh }，看不懂就 null
  const s = parseScan(t), w = parseWeigh(t); if (s || w) return { slip: s, weigh: w };
  if (!t || t.includes(PH)) return null;
  t = t.replace(/[“”]/g, '"'); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null;
  try {
    const j = JSON.parse(t.slice(a, b + 1).replace(/\u00a0/g, ' ').replace(/,(\s*[}\]])/g, '$1')), L = Array.isArray(j.both) ? j.both.filter(x => x && Array.isArray(x.rows)) : [];
    const slip = L.find(x => x.sd) || null, weigh = L.find(x => x.wt) || null; return slip || weigh ? { slip, weigh } : null;
  } catch (e) { return null; }
}
/* 有单的话先填单，称重照片再接在后面。单会整张换掉，所以已经有数字就先问 */
function applyAns(a) {
  const done = () => { if (N) N.used(); toast('填好了，请对一次'); };
  if (!a.slip) { applyWeigh(a.weigh); return done(); }
  const go = () => {
    const names = v.wq || [], n = names.length, no = phNo(a.slip.no, n), at = no >= 1 && no <= n ? no : 0;
    const more = (Array.isArray(a.slip.more) ? a.slip.more : []).map(x => phNo(x, n)).filter(x => x >= 1 && x <= n && x !== at);
    if (at) v.photo = names[at - 1]; else if (n) v.photo = '';
    applyScan(a.slip);
    if (more.length) v.sc.notes.unshift(`⚠ 选了 ${more.length + 1} 张单，只填第 ${at || 1} 张照片的单，其他的请另外再选`);
    else if (!a.weigh && n > 1) v.sc.notes.unshift(`⚠ 选了 ${n} 张照片，只填了一张单，其他没有填`);
    if (n && !at) v.sc.notes.push('不知道哪一张照片是单，所以没有放照片');
    if (a.weigh) { // 先拿单自己的 Total 来对，再加称重照片，不然一定不一样
      const w = v.chk.tot ? C(v.chk.tot) : null; if (w !== null && !held() && o.has && !o.need && o.total !== w) v.sc.notes.unshift(`✗ Total 单上写 ${fmt(w)}，算出来 ${fmt(o.total)}（还没加称重照片）`);
      delete v.chk.tot; delete v.chk.sub; v.wq = names; applyWeigh(a.weigh, [at, ...more]); } else { persist(); draw(); }
    done();
  };
  if (!filled()) return go();
  menu('读到的是单，可是这张已经有数字', [['存好这张，开新的来填', () => { const q = v.wq; delete v.wq; save(); start(blank()); v.wq = q; go(); }], ['盖掉这张', go, 1], ['取消', () => { close(); draw(); }]]);
}
function parseWeigh(t) {
  if (!t || t.includes(PH)) return null;
  t = t.replace(/[“”]/g, '"');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { const j = JSON.parse(t.slice(a, b + 1).replace(/\u00a0/g, ' ').replace(/,(\s*[}\]])/g, '$1')); return j && j.wt && Array.isArray(j.rows) ? j : null; } catch (e) { return null; }
}
const emptyRow = r => !(r.q || r.p || r.t || r.g || r.ph || r.neg);
function applyWeigh(j, skip = []) { // skip：是单的那几张，不用留一行
  const names = v.wq || [], n = names.length, un = (Array.isArray(j.unsure) ? j.unsure : []).map(String), yel = [], notes = [];
  const two = s => { const p = s.split('.'); return p[1] && p[1].length > 2 ? p[0] + '.' + p[1].slice(0, 2) : s; }, val = x => two(num(x).replace(/^-/, ''));
  let renum = false; const yn = (no, f) => un.includes(no + f) || un.some(x => x.toUpperCase() === PNO[no - 1] + f.toUpperCase());
  const got = j.rows.filter(Array.isArray).map(r => {
    const w = val(r[1]), p = val(r[2]), c = val(r[4]), s = String(r[3] || '').trim(), u = s ? unit(s) : c ? 'pcs' : 'gm'; // 有件数就是算件的
    const mk = String(r[5] || '').trim().slice(0, 20) || ([r[1], r[2], r[4]].some(x => num(x)[0] === '-') ? '负数' : '');
    if (n > 1 && !PNO.includes(String(r[0]).trim().toUpperCase())) renum = true;
    return { no: phNo(r[0], n), u, p, mk, q: u === 'gm' ? w : c, g: u === 'gm' ? '' : w };
  });
  while (v.rows.length && emptyRow(v.rows[v.rows.length - 1])) v.rows.pop(); // 后面的空行不要，接着填
  const at0 = v.rows.length;
  names.forEach((ph, i) => {
    if (skip.includes(i + 1)) return;
    const g = got.filter(x => x.no === i + 1); if (!g.length) g.push({ u: 'gm', q: '', p: '', g: '', mk: '' }); // 漏读的也留一行，照片还在
    g.forEach(x => {
      const k = v.rows.length, gm = x.u === 'gm', row = Object.assign(nRow(x.u), { q: x.q, p: x.p, g: x.g, ph }), no = i + 1;
      // 写退 / return / rosak / defect 的当退货，用减的（用户定的）；别的字不自己减，只提醒
      const ret = /退|坏|return|rtn|rosak|defect|负数/i.test(x.mk); if (ret) row.neg = true;
      v.rows.push(row);
      if (x.mk) row.mk = x.mk; // 提示条会写，按「退货对了」就没有了
      if (!x.q || yn(no, gm ? 'w' : 'n')) yel.push(`row.${k}.q`);
      if (!x.p || yn(no, 'p')) yel.push(`row.${k}.p`);
      if (!gm && x.g && yn(no, 'w')) yel.push(`row.${k}.g`);
    });
    if (g.length > 1) notes.push(`第 ${i + 1} 张照片读到 ${g.length} 行，请对一次`);
  });
  if (renum) notes.push('⚠ 照片号码被 AI 改过，每行的照片可能配错，请按住照片对一次');
  const bad = got.filter(x => !(x.no >= 1 && x.no <= n) || skip.includes(x.no)).length;
  if (bad) notes.push(`答案多了 ${bad} 行对不到照片，没有填`);
  const raw = String(j.cust0 || '').replace(/\s+/g, ' ').trim().slice(0, 60); let like = null, ask = false;
  if (raw && !v.cust && !(v.sc && v.sc.newc)) { // 照片上写的顾客：一样就直接用，有点像就先问，跟扫描单一样
    like = findCust(raw);
    if (like && sameCust(raw, like)) Object.assign(v, { cust: like.name, rate: like.rate, up: like.up }); else { ask = true; if (!like) notes.push(`找不到顾客「${raw}」，是新顾客就按「加新顾客」`); }
  }
  if (v.W) notes.push('总重量是自己填的，没有加进新的，请对一次');
  if (v.sub || v.total) notes.push(`${[v.sub && 'Subtotal', v.total && 'Total'].filter(Boolean).join('、')} 是自己填的，没有加进新的`);
  const s = v.sc || (v.sc = { yel: [], notes: [] });
  if (ask) { s.newc = raw; if (like) s.like = like.name; else delete s.like; }
  s.yel.push(...yel); s.notes.push(...notes); delete v.min;
  delete v.wq; db.wait = false; if (N) N.waiting(false);
  sortPh(); cur = { t: 'row', i: at0, f: 'q' }; ci = 0; db.dirty = true;
  persist(); close(); setPad(false); draw(true); loadThumbs();
}

window.onWeigh = names => { v.wq = names; db.wait = true; N.waiting(true); db.dirty = true; persist(); close(); setPad(false); draw(); };

/* ---------- 每行的小照片 ---------- */
const thumbs = {}, busy = {};
const thumb = (r, i) => r.ph ? `<button class="th" data-ph="${i}" aria-label="${lineNo(i)}的照片，按住放大"${thumbs[r.ph] ? ` style="background-image:url(${thumbs[r.ph]})"` : ''}></button>` : '<div></div>';
async function loadThumbs() { // 只做小小一张来显示，免得很多张大照片拖慢手机
  for (const r of v.rows.slice()) {
    const n = r.ph; if (!n || thumbs[n] || busy[n]) continue; busy[n] = true;
    const src = await N.photo(n).catch(() => ''); if (!src) continue; // 照片不在了就留空格
    try {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'), k = Math.max(108 / im.naturalWidth, 120 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      c.width = 108; c.height = 120; c.getContext('2d').drawImage(im, (108 - w) / 2, (120 - h) / 2, w, h);
      thumbs[n] = c.toDataURL('image/jpeg', .75);
      v.rows.forEach((x, i) => { const e = x.ph === n && $(`#rows [data-ph="${i}"]`); if (e) e.style.backgroundImage = `url(${thumbs[n]})`; });
    } catch (e) { } finally { if (src.startsWith('blob:')) URL.revokeObjectURL(src); busy[n] = false; }
  }
}
/* 按住照片放大，放手就收（跟工钱一样）；收了以后那一行闪 3 下，知道刚刚看的是哪一张 */
(() => {
  let p = null;
  const shut = () => {
    if (!p) return; const q = p; p = null; clearTimeout(q.t);
    if (q.box) { q.box.remove(); if (q.src && q.src.startsWith('blob:')) URL.revokeObjectURL(q.src); flash(q.i); }
  };
  const flash = i => {
    const e = $('#rows').children[i]; if (!e) return;
    document.querySelectorAll('#rows .fl').forEach(x => x.classList.remove('fl')); void e.offsetWidth; e.classList.add('fl');
    setTimeout(() => e.classList.remove('fl'), 1600); // 3 下 × 0.5 秒
  };
  $('#rows').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-ph]'); if (!b || e.button) return;
    shut(); const i = +b.dataset.ph, me = p = { i, x: e.clientX, y: e.clientY };
    me.t = setTimeout(async () => {
      const box = me.box = document.createElement('div'); box.id = 'wz'; box.innerHTML = '<img alt="放大的照片">'; document.body.appendChild(box);
      const src = await N.photo(v.rows[i].ph).catch(() => '');
      if (p !== me) { if (src && src.startsWith('blob:')) URL.revokeObjectURL(src); return; }
      if (!src) { box.innerHTML = '<b>照片已经不在了</b>'; return; }
      me.src = src; box.firstChild.src = src;
    }, 130);
  });
  addEventListener('pointermove', e => { if (p && !p.box && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) { clearTimeout(p.t); p = null; } }); // 是要拉名单，不是要看照片
  addEventListener('pointerup', () => { if (p && !p.box) { clearTimeout(p.t); p = null; return toast('按住照片才放大'); } shut(); });
  addEventListener('pointercancel', shut); addEventListener('blur', shut);
  $('#rows').addEventListener('touchmove', e => { if (p && p.box) e.preventDefault(); }, { passive: false }); // 放大时手指动一点，不要收掉
  $('#rows').addEventListener('contextmenu', e => { if (e.target.closest('[data-ph]')) e.preventDefault(); });
})();
