// 顾客名单放在网上（JM 工钱的 Firebase），JMA、JMB 各一份，谁改了大家一有网络就更新。
// 没有网络时用手机里上次存的名单，照样可以算单。单本身不会传上网。
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const CFG = { apiKey: 'AIzaSyD_18Dj8h9FjtYkdK4ElmVxYdHEI8rDevk', authDomain: 'jm-gongqian.firebaseapp.com', projectId: 'jm-gongqian' };
const A = window.APP, $ = s => document.querySelector(s), esc = A.esc, three = A.three;
const LS = { get: k => localStorage.getItem(k) || '', set: (k, v) => localStorage.setItem(k, v), del: k => localStorage.removeItem(k) };
const GN = g => g === 'B' ? 'JMB' : 'JMA';
let F, auth, fs, off = null, G = LS.get('sdg'), me = LS.get('sdn'), state = '', first = true;
const keyOf = n => n.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\//g, '∕').slice(0, 100);
const idOf = (g, n) => g + '_' + keyOf(n);
const plain = c => c ? { n: c.name, a: c.alias || '', r: String(c.rate), u: !!c.up } : null;
const hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const say = s => { state = s; const e = $('#sgs'); if (e) e.textContent = s; };

window.SYNC = {
  on: () => !!(G && auth && auth.currentUser),
  group: () => G ? GN(G) : '',
  state: () => state,
  put: (o, n) => many([[o, n]]),
  many,
  log: showLog,
  pick: () => join(true)
};

async function many(list, k) { // list: [[旧, 新], …]，旧 null = 新加，新 null = 删除
  if (!window.SYNC.on()) return;
  const { writeBatch, doc, collection, serverTimestamp } = F;
  try {
    const b = writeBatch(fs), now = serverTimestamp();
    for (const [o, n] of list) {
      if (o && (!n || idOf(G, o.name) !== idOf(G, n.name))) { const p = plain(o); b.set(doc(fs, 'sdc', idOf(G, o.name)), { g: G, n: p.n, a: p.a, r: p.r, u: p.u, x: true, by: me, at: now }); }
      if (n) { const p = plain(n); b.set(doc(fs, 'sdc', idOf(G, n.name)), { g: G, n: p.n, a: p.a, r: p.r, u: p.u, x: false, by: me, at: now }); }
      b.set(doc(collection(fs, 'sdlog')), { uid: auth.currentUser.uid, name: me, g: G, t: now, c: (n || o).name.slice(0, 100), k: k || (!o ? 'add' : !n ? 'del' : 'edit'), b: plain(o), f: plain(n) });
    }
    await b.commit(); // 没网络时会等有网络才送出去
  } catch (e) { A.toast('改不到网上的名单（' + (e.code || e.message) + '）'); }
}

function listen() {
  if (off) off();
  names();
  const { collection, query, where, onSnapshot } = F;
  say('同步中…');
  off = onSnapshot(query(collection(fs, 'sdc'), where('g', '==', G)), { includeMetadataChanges: true }, s => {
    const cs = s.docs.map(d => d.data()).filter(d => !d.x).map(d => ({ name: d.n, alias: d.a || '', rate: d.r, up: !!d.u })).sort((x, y) => x.name.localeCompare(y.name));
    if (s.metadata.fromCache && !cs.length && first) return say('离线，用手机里的名单');
    const local = A.db.custs.filter(c => !cs.some(k => k.name.toLowerCase() === c.name.toLowerCase()));
    if (first && !s.metadata.fromCache) { first = false; if (local.length) askUpload(local); }
    A.setCusts(cs);
    say(s.metadata.fromCache ? '离线，用上次的名单' : '✓ 已同步 ' + hm(new Date()));
  }, e => {
    if (e.code === 'permission-denied') { say('不能拿名单'); A.toast('你已经不能用网上的名单，请问管理员'); }
    else say('同步不到');
  });
}

// 款式名字：工钱网页放的名单（sdn/main，只有名字）。读不到就用手机里上次的
let offN = null;
function names() {
  if (offN) offN();
  offN = F.onSnapshot(F.doc(fs, 'sdn', 'main'), s => { const d = s.data(); if (d && Array.isArray(d.n)) LS.set('sdst', JSON.stringify(d.n)); }, () => {});
}

function askUpload(local) {
  const names = local.slice(0, 5).map(c => c.name).join('、') + (local.length > 5 ? ' …' : '');
  A.menu(`手机里有 ${local.length} 个顾客，${GN(G)} 的名单里没有（${names}）`, [
    [`放上去 ${GN(G)} 的名单`, () => { A.close(); many(local.map(c => [null, c]), 'add'); A.toast('放上去了'); }],
    ['不用，删掉手机里的', () => { A.close(); A.toast('现在用 ' + GN(G) + ' 的名单'); }]
  ]);
}

/* 第一次打开：选 JMA / JMB、名字、公司密码 */
function join(change) {
  const joined = !!(auth && auth.currentUser && me);
  let g = G || 'A';
  const html = () => `<div class="full" style="bottom:0;z-index:9;background:#f3f5f4"><div class="bar"><span>${change ? '换 JMA / JMB' : '算单'}</span><button data-x="no">${change ? '返回' : '先不用'}</button></div>
<div class="scroll" style="padding:18px 20px"><h3 style="text-align:center;font-size:22px;margin:6px 0 2px">你是哪一组？</h3><div style="text-align:center;color:#5b6a64;font-size:14px;margin-bottom:16px">选了就用这一组的顾客名单</div>
<div class="jg"><button class="${g === 'A' ? 'on' : ''}" data-x="ga">JMA<small>JMA 的顾客</small></button><button class="${g === 'B' ? 'on' : ''}" data-x="gb">JMB<small>JMB 的顾客</small></button></div>
${joined ? '' : `<label class="lab" for="jn">你的名字（改动记录用）</label><input class="txt" id="jn" autocomplete="off" value="${esc(me)}"><label class="lab" for="jp">公司密码（跟 JM 工钱网页一样）</label><input class="txt" id="jp" type="password" autocomplete="off">`}
<button class="btn ok" style="height:52px;font-size:19px;margin-top:8px" data-x="go">${change ? '换过去' : '进去'}</button>
<div id="je" style="text-align:center;color:#a3150f;font-size:15px;margin-top:10px;font-weight:600"></div><div style="text-align:center;color:#5b6a64;font-size:13px;margin-top:6px">${navigator.onLine ? (change ? '' : '之后打开直接进去，不会再问') : '第一次要有网络才进得去'}</div></div></div>`;
  const draw = () => { $('#jl').innerHTML = html(); };
  let box = $('#jl'); if (!box) { box = document.createElement('div'); box.id = 'jl'; document.body.appendChild(box); }
  box.onclick = async e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    const a = x.dataset.x;
    if (a === 'ga' || a === 'gb') { const n = $('#jn') && $('#jn').value, p = $('#jp') && $('#jp').value; g = a === 'ga' ? 'A' : 'B'; draw(); if ($('#jn')) { $('#jn').value = n; $('#jp').value = p; } return; }
    if (a === 'no') { box.remove(); return; }
    if (a !== 'go') return;
    if (joined) { if (g !== G) { G = g; LS.set('sdg', G); first = true; listen(); } box.remove(); A.toast('现在用 ' + GN(G) + ' 的名单'); return; }
    const name = $('#jn').value.trim(), code = $('#jp').value.trim();
    if (!name) return A.toast('还没写名字'); if (name.length > 40) return A.toast('名字太长');
    if (!code) return A.toast('还没写公司密码');
    if (!navigator.onLine) return A.toast('没有网络，等一下再试');
    x.disabled = true; x.textContent = '进去中…'; $('#je').textContent = '';
    try { await signUp(name, code); G = g; me = name; LS.set('sdg', G); LS.set('sdn', me); box.remove(); first = true; listen(); A.toast('好了，现在用 ' + GN(G) + ' 的名单'); }
    catch (err) { x.disabled = false; x.textContent = '进去'; const m = /permission/.test(err.code || '') ? '公司密码不对，请再检查一次' : '进不去：' + (err.code || err.message); $('#je').textContent = m; A.toast(m); }
  };
  draw();
}

async function signUp(name, code) { // 用公司密码进来（JMA 或 JMB 的密码都可以），对不对由网上的规则核对；不占工钱网页的名字
  const { signInAnonymously, setDoc, doc, serverTimestamp } = F;
  const u = auth.currentUser || (await signInAnonymously(auth)).user;
  await setDoc(doc(fs, 'sdm', u.uid), { name, code, removed: false, at: serverTimestamp() });
}

/* 改动记录 */
async function showLog() {
  if (!window.SYNC.on()) return A.toast('还没有连上网上的名单');
  const { collection, query, orderBy, limit, getDocs } = F;
  A.full('改动记录　' + GN(G), '<div class="empty">读取中…</div>');
  let s; try { s = await getDocs(query(collection(fs, 'sdlog'), orderBy('t', 'desc'), limit(300))); } catch (e) { return A.full('改动记录', `<div class="empty">读不到（${esc(e.code || '')}）</div>`); }
  const L = s.docs.map(d => d.data()).filter(d => d.g === G && d.t);
  const acts = {}; let day = '';
  const desc = d => {
    const p = x => x ? three(x.r) + '%' + (x.u ? '　尾数 +' : '') : '';
    if (d.k === 'add' || (!d.b && d.f)) return `加新顾客：${esc(d.c)}<br><b>${p(d.f)}</b>`;
    if (!d.f) return `删除顾客：${esc(d.c)}<br><s>${p(d.b)}</s>`;
    const ch = [];
    if (d.b.n !== d.f.n) ch.push(`名字 ${esc(d.b.n)} → <b>${esc(d.f.n)}</b>`);
    if (d.b.r !== d.f.r) ch.push(`${three(d.b.r)}% → <b>${three(d.f.r)}%</b>`);
    if (d.b.u !== d.f.u) ch.push(`尾数 → <b>${d.f.u ? '一律进位 +' : '照常'}</b>`);
    if (d.b.a !== d.f.a) ch.push(`简称 → <b>${esc(d.f.a || '（空）')}</b>`);
    return `${esc(d.c)}${d.k === 'undo' ? '（改回去）' : ''}<br>${ch.join('<br>') || '没有改变'}`;
  };
  const rows = L.map((d, i) => {
    const t = d.t.toDate(), dd = (t.getMonth() + 1) + '-' + t.getDate();
    const head = dd !== day ? `<div class="lgd">${dd}</div>` : ''; day = dd;
    acts['u' + i] = () => A.menu(`把 ${d.c} 改回去？`, [['改回去', () => { A.close(); undo(d); }], ['取消', A.close]]);
    return head + `<div class="lg"><div class="lgt"><b>${esc(d.name)}</b><span>${hm(t)}</span></div><div class="lgc">${desc(d)}</div><button data-x="u${i}">${d.f && !d.b ? '删掉' : '改回去'}</button></div>`;
  }).join('') || '<div class="empty">还没有人改过</div>';
  A.full('改动记录　' + GN(G), rows, acts);
}
function undo(d) {
  const cur = A.db.custs.find(c => c.name.toLowerCase() === (d.f ? d.f.n : d.b.n).toLowerCase()) || null;
  const back = d.b ? { name: d.b.n, alias: d.b.a, rate: d.b.r, up: d.b.u } : null;
  if (!cur && !back) return A.toast('已经没有这个顾客');
  many([[cur, back]], 'undo'); A.toast('改回去了');
}

(async () => {
  try {
    const [app, au, st] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => import(FB + f)));
    F = Object.assign({}, au, st);
    const a = app.initializeApp(CFG, 'suandan');
    auth = au.getAuth(a);
    try { fs = st.initializeFirestore(a, { localCache: st.persistentLocalCache({ tabManager: st.persistentMultipleTabManager() }) }); } catch (e) { fs = st.getFirestore(a); }
    au.onAuthStateChanged(auth, u => {
      if (u && me && G) { if (first) listen(); }
      else if (!$('#jl')) join(false);
    });
  } catch (e) { // 没网络，拿不到 Firebase：照样用手机里的名单
    say('离线，用手机里的名单');
    if (!G) addEventListener('online', () => location.reload(), { once: true });
  }
})();
