// 算单的全部算法。全部用整数算，不用浮点数，避免差一仙。
(function (g) {
  function P(s) { // "147.35" -> [14735n, 2]
    s = String(s == null ? '' : s).replace(/,/g, '');
    if (!/\d/.test(s)) return null;
    const [a, b = ''] = s.split('.');
    return [BigInt((a || '0') + b), b.length];
  }
  function mul(...xs) {
    let n = 1n, s = 0;
    for (const x of xs) { if (!x) return null; n *= x[0]; s += x[1]; }
    return [n, s];
  }
  function r2(x) { // 四舍五入到两位小数，返回「仙」(BigInt)
    if (!x) return null;
    const [n, s] = x;
    if (n < 0n) return -r2([-n, s]);
    if (s <= 2) return n * 10n ** BigInt(2 - s);
    const d = 10n ** BigInt(s - 2);
    return (n * 2n + d) / (2n * d);
  }
  const C = s => r2(P(s));
  // 折算率写三位数：930 = 0.930，935 = 0.935。写 93 或 93.5 也认得（100 以下当百分比）
  const small = x => x[0] <= 100n * 10n ** BigInt(x[1]);
  const pct = s => { const x = P(s); return x && [x[0], x[1] + (small(x) ? 2 : 3)]; };
  function three(s) { // 93 / 93.5 / 935 -> "930" / "935"
    const x = P(s); if (!x) return '';
    let n = x[0] * (small(x) ? 10n : 1n), d = x[1];
    while (d > 0 && n % 10n === 0n) { n /= 10n; d--; }
    const t = n.toString().padStart(d + 1, '0');
    return d ? t.slice(0, -d) + '.' + t.slice(-d) : t;
  }
  const TAEL = [2646n, 5];
  const cheque = t => t && [t[0] + 30n * 10n ** BigInt(t[1]), t[1]];
  // 每克 = (Tael，支票加 30) × % × 0.02646，最后才取两位小数
  function goldRate(tael, p, chq) { const t = P(tael); return r2(mul(chq ? cheque(t) : t, pct(p), TAEL)); }

  function rounding(c, up) {
    if (c < 0n) return -rounding(-c, up);
    const r = c % 100n;
    if (r === 0n) return 0n;
    return (up || r >= 90n) ? 100n - r : -r;
  }

  function compute(v) {
    const o = { lines: [], sub: 0n, any: false, ups: [], sets: [], gold: 0n, need: false, warn: '' };
    let allGm = true, w = 0n, hasQ = false;
    o.ret = 0n; o.back = false; o.retMiss = false; // 退货：重量加起来、有没有退、有没有漏填重量
    for (const r of v.rows) {
      const q = P(r.q), p = P(r.p);
      let t = P(r.t) ? C(r.t) : q && p ? r2(mul(q, p)) : null;
      if (r.neg && t !== null) t = -t; // 退货那行：数字照填，工钱用减的
      o.lines.push(t);
      if (t !== null) { o.sub += t; o.any = true; }
      if (r.neg) { // 退的重量另外加，最后从总重量减掉
        const g = r.u === 'gm' ? q : P(r.g);
        if (g) { o.ret += r2(g); o.back = true; } else if (q || t !== null) o.back = o.retMiss = true;
      } else if (q) { // 按件、K、尺算的行，另外填了重量也加进总重
        hasQ = true;
        if (r.u === 'gm') w += r2(q); else if (P(r.g)) w += C(r.g); else allGm = false;
      }
    }
    if (P(v.sub)) { o.sub = C(v.sub); o.any = true; }
    o.autoW = hasQ && allGm ? w : null;
    o.gross = P(v.W) ? C(v.W) : o.autoW; // 没减退货的总重量
    o.W = o.gross === null ? null : o.gross - o.ret;

    // 重量分配：填了的照填；没填的那一行升足拿剩下的；升足都填了，就由空的结价拿剩下的
    const U = v.ups.map(x => C(x.w)), S = v.sets.map(x => C(x.w));
    if (o.W !== null) {
      const typed = [...U, ...S].reduce((a, b) => a + (b || 0n), 0n), rest = o.W - typed;
      const iu = U.indexOf(null), is = S.indexOf(null);
      if (rest < 0n) o.warn = '多 ' + fmt(-rest);
      else if (iu >= 0) U[iu] = rest;
      else if (rest > 0n && is >= 0) S[is] = rest;
      else if (rest > 0n) o.warn = '差 ' + fmt(rest);
    }
    v.ups.forEach((x, i) => {
      const p = x.pct || v.rate;
      o.ups.push({ w: U[i], pct: p, pure: P(x.pure) ? C(x.pure) : U[i] === null ? null : r2(mul([U[i], 2], pct(p))) });
    });
    v.sets.forEach((x, i) => {
      const w = S[i] === 0n ? null : S[i];
      const rate = P(x.direct) ? C(x.direct) : goldRate(x.tael, x.pct || v.rate, x.chq);
      const amt = P(x.amt) ? C(x.amt) : w !== null && rate !== null ? r2([w * rate, 4]) : null;
      if (w !== null && amt === null) o.need = true;
      if (amt !== null) o.gold += amt;
      o.sets.push({ w, rate, amt });
    });
    o.hasGold = o.sets.some(x => x.amt !== null);
    o.sum = o.sub + o.gold;
    o.has = o.any || o.hasGold;
    if (P(v.total)) { o.total = C(v.total); o.round = o.total - o.sum; o.has = true; o.need = false; }
    else {
      o.round = P(v.round) ? C(v.round) * (v.rs === '+' ? 1n : -1n) : rounding(o.sum, v.up);
      o.total = o.sum + o.round;
    }
    return o;
  }

  function fmt(c) { // 仙 -> "1,178.80"
    if (c === null || c === undefined) return '';
    const neg = c < 0n; if (neg) c = -c;
    return (neg ? '−' : '') + rm(c) + '.' + sen(c);
  }
  const rm = c => (c < 0n ? '−' : '') + ((c < 0n ? -c : c) / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sen = c => ((c < 0n ? -c : c) % 100n).toString().padStart(2, '0');

  g.Calc = { three, P, C, r2, compute, goldRate, fmt, rm, sen };
})(typeof window === 'undefined' ? globalThis : window);
