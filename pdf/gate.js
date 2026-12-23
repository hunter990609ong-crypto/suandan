// 进门密码：对不对由网上的规则核对
const FB = 'https://www.gstatic.com/firebasejs/12.19.0/';
const CFG = { apiKey: 'AIzaSyD_18Dj8h9FjtYkdK4ElmVxYdHEI8rDevk', authDomain: 'jm-gongqian.firebaseapp.com', projectId: 'jm-gongqian' };
const $ = id => document.getElementById(id);
const LS = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const open = () => { LS.set('jmpdfin', '1'); document.documentElement.classList.remove('locked'); };
const lock = m => { LS.set('jmpdfin', ''); document.documentElement.classList.add('locked'); err(m || ''); };
const err = m => { $('gerr').textContent = m; };
let F, auth, fs, busy = false;
$('gn').value = LS.get('sdn');

const load = async () => {
  const [app, au, st] = await Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore-lite.js'].map(f => import(FB + f)));
  F = { ...au, ...st };
  const a = app.initializeApp(CFG, 'suandan');
  auth = au.getAuth(a); fs = st.getFirestore(a);
  await auth.authStateReady();
};
const mine = async () => { const s = await F.getDoc(F.doc(fs, 'sdm', auth.currentUser.uid)); return s.exists() ? s.data() : null; };
const ready = load();

// 打开时核对一次。没有网络而以前进过的，照样可以用
ready.then(async () => {
  if (!auth.currentUser) return lock();
  const m = await mine(); if (busy) return;
  if (!m) return lock();
  if (m.removed) return lock('你已经不能用，请问管理员');
  LS.set('sdn', m.name); open();
}).catch(() => {});

$('gate').addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  const name = $('gn').value.trim(), code = $('gp').value.trim();
  if (!name) return err('还没写名字'); if (!code) return err('还没写公司密码');
  busy = true; $('gb').disabled = true; $('gb').textContent = '进去中…'; err('');
  try {
    await ready;
    if (!auth.currentUser) await F.signInAnonymously(auth);
    const m = await mine();
    if (m && m.removed) throw { say: '你已经不能用，请问管理员' };
    if (!m) await F.setDoc(F.doc(fs, 'sdm', auth.currentUser.uid), { name, code, removed: false, at: F.serverTimestamp() });
    LS.set('sdn', m ? m.name : name); $('gp').value = ''; open();
  } catch (x) {
    err(x.say || (/permission/.test(x.code || '') ? '公司密码不对，请再检查一次' : navigator.onLine && F ? '进不去：' + (x.code || x.message) : '没有网络，连上后重新打开这一页'));
  }
  busy = false; $('gb').disabled = false; $('gb').textContent = '进去';
});
