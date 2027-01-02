'use strict';
/* 在浏览器里代替 Android 那一层：存资料、拍照、分享、剪贴板。不会把任何资料传上网。 */
(() => {
  const VER = '1.18 测试'; // 改版时跟 sw.js 一起改
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open('suandanT', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (mode, f) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
  const mem = {}; // 刚拍的照片，分享时要马上拿得到
  const get = async n => mem[n] || (n ? tx('readonly', s => s.get(n)).then(x => x && new Blob([x], { type: 'image/jpeg' })).catch(() => null) : null);
  const clip = t => { try { return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };

  async function shrink(file, max = 2000, no = 0, ask = '') { // 缩到最长边 2000；浏览器会自动把照片转正。no：上面加一条白边写号码，给 AI 认是第几张（不盖到照片）
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      if (no) { const h = Math.round(Math.max(c.width, c.height) * .07), bar = Math.round(h * 1.2); c.height += bar; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, bar, c.width, c.height - bar); g.fillStyle = '#d6001c'; g.fillRect(0, 0, h * 1.7, bar); g.fillStyle = '#fff'; g.font = `bold ${h}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(no, h * .85, h * .64); if (ask) { g.fillStyle = '#000'; g.textAlign = 'left'; g.font = `bold ${Math.min(h * .7, (c.width - h * 2.1) / ask.length)}px sans-serif`; g.fillText(ask, h * 1.95, h * .64); } }
      return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
    } finally { URL.revokeObjectURL(url); }
  }
  async function send(name, text) {
    clip(text);
    const b = mem[name] || await get(name); if (!b) return onNative('照片已经不在了');
    const f = new File([b], '单.jpg', { type: 'image/jpeg' });
    if (!navigator.canShare || !navigator.canShare({ files: [f] })) return onNative('这个浏览器不能分享照片，请自己在那个 App 里拍照');
    try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') onNative('分享不到，请再按一次'); }
  }
  function ready(name, text) {
    sheet(`<h3>照片好了</h3><div class="stp"><i>1</i><div>按下面的按钮，选 ${ai()}<small>选单里没有 ${ai()}：先选「存储图像」，再去 ${ai()} 加照片</small></div></div><div class="stp" style="border:0"><i>2</i><div>在 ${ai()} 的输入框长按「粘贴」，再发送<small>要读什么已经复制好了</small></div></div><button class="btn ok" style="height:54px;font-size:18px;margin-top:8px;flex:none" data-x="go">发给 ${ai()}</button><button class="btn" style="margin-top:10px;flex:none" data-x="cp">只复制要读什么</button>`, {
      go: () => { send(name, text); close(); }, cp: async () => toast(await clip(text) ? '已复制' : '复制不到')
    });
  }
  /* 称重照片：手机里存干净的，几张一起发的，发出去的那份上面有号码 */
  const lab = {};
  async function labels(names) { return Promise.all(names.map(async (n, i) => { const G = ai() === 'Gemini', k = n + '#' + (G ? 'g' : '') + (G || names.length > 1 ? i + 1 : 0); if (!lab[k]) { const b = await get(n); if (!b) return null; lab[k] = G || names.length > 1 ? await shrink(b, 2000, PNO[i], G ? '称重照片：抄重量和手写的单价' : '') : b; } return new File([lab[k]], `${i + 1}.jpg`, { type: 'image/jpeg' }); })); }
  /* 说明图：把要读什么写成一张图，跟照片一起发，就不用自己粘贴（用户要的） */
  const note = {};
  const notes = async n => ai() !== 'Gemini' ? [await noteImg(n)] : n > WMAX - 1 ? [await noteImg(n, true)] : [await noteImg(n, true), await noteImg(n)]; // Gemini 先看大字的
  async function noteImg(n, big) {
    const key = (big ? 'b' : '') + n; if (note[key]) return note[key];
    const c = document.createElement('canvas'), g = c.getContext('2d'), W = 1536, F = big ? 'bold 54px sans-serif' : '30px sans-serif', LH = big ? 76 : 42, L = [], red = new Set();
    g.font = F;
    (big ? bigNote() : mixPrompt(n, true)).split('\n').forEach(p => { if (big && p[0] === '!') { p = p.slice(1); red.add(L.length); } let s = ''; for (const ch of p) { if (g.measureText(s + ch).width > W - 80) { L.push(s); s = ''; } s += ch; } L.push(s); });
    c.width = W; c.height = L.length * LH + 80; g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#000'; g.font = F; g.textBaseline = 'top';
    L.forEach((s, i) => { g.fillStyle = red.has(i) ? '#d6001c' : '#000'; g.fillText(s, 40, 40 + i * LH); });
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); return note[key] = new File([b], big ? '00.jpg' : '0.jpg', { type: 'image/jpeg' });
  }
  async function sendW(names) {
    const text = mixPrompt(names.length); clip(text);
    const ph = await labels(names); if (ph.includes(null)) return onNative('照片已经不在了');
    const fs = [...await notes(names.length), ...ph];
    if (!navigator.canShare || !navigator.canShare({ files: fs })) return onNative('这个浏览器不能分享照片，请用手机');
    const d = { files: fs, text }; // 文字也一起带，那个 App 收文字的话就直接在输入框里
    try { await navigator.share(navigator.canShare(d) ? d : { files: fs }); } catch (e) { if (e.name !== 'AbortError') onNative('分享不到，请再按一次'); }
  }
  function readyW(names) {
    sheet(`<h3>${names.length} 张照片好了</h3><div class="stp"><i>1</i><div>按下面的按钮，选 ${ai()}<small>会多${ai() === 'Gemini' && names.length < WMAX ? '两' : '一'}张写满字的说明图，不要删掉</small></div></div><div class="stp" style="border:0"><i>2</i><div>在 ${ai()} 直接按发送，不用粘贴<small>如果它没有照着读，才长按输入框「粘贴」再发一次</small></div></div><button class="btn ok" style="height:54px;font-size:18px;margin-top:8px;flex:none" data-x="go">发给 ${ai()}</button><button class="btn" style="margin-top:10px;flex:none" data-x="cp">只复制要读什么</button>`, {
      go: () => { sendW(names); close(); }, cp: async () => toast(await clip(mixPrompt(names.length)) ? '已复制' : '复制不到')
    });
  }
  function askPaste() { // 剪贴板读不到时，让人自己贴
    sheet(`<h3>贴上答案</h3><label class="lab" for="pa">长按下面的格子，选「粘贴」</label><textarea class="txt" id="pa" style="height:150px;padding:10px 14px;font-size:16px"></textarea><button class="btn ok" style="flex:none" data-x="ok">填进单</button>`, { ok: () => { const t = $('#pa').value; manual = true; onClip(t); } });
  }

  window.Native = {
    load: () => localStorage.getItem('sdT') || '',
    save(s) { try { localStorage.setItem('sdT', s); return true; } catch (e) { return false; } },
    kb() {}, waiting() {}, used() {},
    copy: clip,
    share(t) { if (navigator.share) navigator.share({ text: t }).catch(() => {}); else clip(t); },
    scan(cam, text) {
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.capture = 'environment';
      i.style.display = 'none'; document.body.appendChild(i);
      i.onchange = async () => {
        const f = i.files[0]; i.remove(); if (!f) return;
        try {
          const b = await shrink(f), name = 'p' + Date.now() + '.jpg'; mem[name] = b;
          const buf = await b.arrayBuffer(); tx('readwrite', s => s.put(buf, name)).catch(() => {});
          onPhoto(name); ready(name, text);
        } catch (e) { onNative('这张照片打不开'); }
      };
      i.click();
    },
    async weighIn(all) { // 选好的照片（weigh.js 的选单里直接按到手机的选照片）
        const M = wmax(), fs = all.slice(0, M); if (!fs.length) return onNative('没有选到照片');
        const names = [], t0 = Date.now(), say = s => sheet(`<h3>${s}</h3><div class="lab">等一下，不要关掉</div>`); let bad = 0, lost = false;
        try {
        for (const [n, f] of fs.entries()) {
          say(`照片准备中… ${n + 1} / ${fs.length}`);
          try {
            const b = await shrink(f, fs.length > 3 ? 1600 : 2000), name = `w${t0}_${names.length}.jpg`; mem[name] = b;
            const buf = await b.arrayBuffer(); await tx('readwrite', s => s.put(buf, name)).catch(() => { lost = true; });
            names.push(name);
          } catch (e) { bad++; }
        }
        if (!names.length) { close(); return onNative('照片打不开'); }
        await labels(names); await notes(names.length); onWeigh(names); readyW(names);
        if (all.length > M) onNative(`${ai()} 一次最多 ${M} 张，只拿了前面 ${M} 张`); else if (bad) onNative(`${bad} 张照片打不开，没有放进去`); else if (lost) onNative('手机空间不够，照片可能存不到');
        } catch (e) { sheet(`<h3>照片准备不到</h3><div class="lab">${esc(e && e.message || e)}</div><button class="btn" data-x="x">关掉</button>`, { x: () => { close(); draw(); } }); }
    },
    async slip(b, name, save, text) { // 看单的照片：发出去，或存进手机
      const f = new File([b], name, { type: 'image/jpeg' }), can = navigator.canShare && navigator.canShare({ files: [f] }), ios = /iPhone|iPad/.test(navigator.userAgent);
      if (can && (!save || ios)) { const d = save || !text ? { files: [f] } : { files: [f], text }; if (save) toast('选「存储图像」'); else clip(text); /* 有些手机不带字，先复制好，长按就可以粘贴 */ try { await navigator.share(navigator.canShare(d) ? d : { files: [f] }); } catch (e) { if (e.name !== 'AbortError') onNative('分享不到，请再按一次'); } return; }
      if (!save) return onNative('这个浏览器不能分享照片，请按「存成照片」');
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('已存到手机');
    },
    sendW,
    send,
    paste() { let p; try { p = navigator.clipboard.readText(); } catch (e) { return askPaste(); } p.then(t => onClip(t), askPaste); },
    photo: async n => { const b = await get(n); return b ? URL.createObjectURL(b) : ''; },
    ver: () => VER,
    update(manual) { // 有网络就拿最新版本，拿到了自动重开
      const sw = navigator.serviceWorker; if (!sw) return manual && onNative('这个浏览器不能更新');
      sw.getRegistration().then(r => {
        if (!r) return manual && onNative('请从桌面的图标打开再更新');
        let done = false; const go = () => { if (done) return; done = true; save(); sessionStorage.setItem('updT', VER); location.reload(); };
        sw.addEventListener('controllerchange', go);
        if (manual) onNative('检查中…');
        r.update().then(() => {
          const w = r.installing || r.waiting;
          if (!w) return manual && onNative('已经是最新版 ' + VER);
          onNative('有新版本，正在更新…');
          if (w.state === 'activated') go(); else w.addEventListener('statechange', () => { if (w.state === 'activated') go(); });
        }, () => manual && onNative('没有网络，等一下再试'));
      });
    },
    keep(names) { const k = JSON.parse(names); tx('readonly', s => s.getAllKeys()).then(all => all.filter(n => !k.includes(n)).forEach(n => tx('readwrite', s => s.delete(n)))).catch(() => {}); }
  };

  const save = () => window.onPause && onPause();
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
  document.addEventListener('gesturestart', e => e.preventDefault());
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
  addEventListener('load', () => { const u = sessionStorage.getItem('updT'); if (u) { sessionStorage.removeItem('updT'); if (u !== VER) onNative('已经更新到 ' + VER); } });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!app && /iPhone|iPad/.test(navigator.userAgent)) addEventListener('load', () => {
    const d = document.createElement('div'); d.id = 'tip';
    d.innerHTML = '<div>先装到桌面再用：按 Safari 的「分享」，选「<b>添加到主屏幕</b>」。装好后从桌面打开，没有网络也能用。</div><button>知道了</button>';
    d.lastChild.onclick = () => d.remove(); document.body.appendChild(d);
  });
})();
