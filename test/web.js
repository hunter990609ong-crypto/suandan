'use strict';
/* 在浏览器里代替 Android 那一层：存资料、拍照、分享、剪贴板。不会把任何资料传上网。 */
(() => {
  const VER = '1.9'; // 改版时跟 sw.js 一起改
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open('suandan', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = async (mode, f) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => { d.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; }); };
  const mem = {}; // 刚拍的照片，分享时要马上拿得到
  const get = async n => mem[n] || (n ? tx('readonly', s => s.get(n)).then(x => x && new Blob([x], { type: 'image/jpeg' })).catch(() => null) : null);
  const clip = t => { try { return navigator.clipboard.writeText(t).then(() => true, () => false); } catch (e) { return Promise.resolve(false); } };

  async function shrink(file) { // 缩到最长边 2000；浏览器会自动把照片转正
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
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
    send,
    paste() { let p; try { p = navigator.clipboard.readText(); } catch (e) { return askPaste(); } p.then(t => onClip(t), askPaste); },
    photo: async n => { const b = await get(n); return b ? URL.createObjectURL(b) : ''; },
    ver: () => VER,
    update(manual) { // 有网络就拿最新版本，拿到了自动重开
      const sw = navigator.serviceWorker; if (!sw) return manual && onNative('这个浏览器不能更新');
      sw.getRegistration().then(r => {
        if (!r) return manual && onNative('请从桌面的图标打开再更新');
        let done = false; const go = () => { if (done) return; done = true; save(); sessionStorage.setItem('upd', VER); location.reload(); };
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
  addEventListener('load', () => { const u = sessionStorage.getItem('upd'); if (u) { sessionStorage.removeItem('upd'); if (u !== VER) onNative('已经更新到 ' + VER); } });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!app && /iPhone|iPad/.test(navigator.userAgent)) addEventListener('load', () => {
    const d = document.createElement('div'); d.id = 'tip';
    d.innerHTML = '<div>先装到桌面再用：按 Safari 的「分享」，选「<b>添加到主屏幕</b>」。装好后从桌面打开，没有网络也能用。</div><button>知道了</button>';
    d.lastChild.onclick = () => d.remove(); document.body.appendChild(d);
  });
})();
