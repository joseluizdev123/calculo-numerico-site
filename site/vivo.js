// Blocos interativos da página inicial. Cada desenho faz a conta do método.
const Vivo = (() => {
  const V = '#1e5a38', Y = '#f0a202', R = '#d8382f', B = '#1f69c9', T = '#1e1e1e', G = '#66707a';
  const fnt = (c, s, w = 600) => { c.font = `${w} ${s}px "JetBrains Mono", Consolas, monospace`; };
  const num = (v, k) => v.toFixed(k).replace('-', '−').replace('.', ',');
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const malha = (c, w, h, p = 28) => { c.strokeStyle = '#1f69c917'; c.lineWidth = 1; c.beginPath(); for (let x = p; x < w; x += p) { c.moveTo(x + .5, 0); c.lineTo(x + .5, h); } for (let y = p; y < h; y += p) { c.moveTo(0, y + .5); c.lineTo(w, y + .5); } c.stroke(); };
  const curva = (c, a, b, f, X, Y_, cor, lw = 2.5) => { c.strokeStyle = cor; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 220; i++) { const t = a + (b - a) * i / 220, y = lim(Y_(f(t)), -4000, 4000); i ? c.lineTo(X(t), y) : c.moveTo(X(t), y); } c.stroke(); };
  const bola = (c, x, y, r, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const COR = Array.from({ length: 256 }, (_, i) => { const t = i / 255, P = [[255, 255, 255], [255, 226, 150], [247, 150, 60], [214, 56, 47], [110, 16, 40]], k = Math.min(3, Math.floor(t * 4)), f = t * 4 - k; return P[k].map((v, j) => v + (P[k + 1][j] - v) * f); });

  const CENAS = {
    // equação do calor com estêncil de 5 pontos
    estencil() {
      let N = 0, M = 0, u, v, img, off;
      return (c, w, h, p) => {
        const n = Math.max(24, Math.round(w / 7)), m = Math.max(16, Math.round(h / 7));
        if (n !== N || m !== M) { N = n; M = m; u = new Float32Array(N * M); v = new Float32Array(N * M); off = document.createElement('canvas'); off.width = N; off.height = M; img = off.getContext('2d').createImageData(N, M); }
        const px = lim(Math.round(p.x * N), 2, N - 3), py = lim(Math.round(p.y * M), 2, M - 3);
        for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = py + j, b = px + i; if (a > 0 && b > 0 && a < M - 1 && b < N - 1) u[a * N + b] = Math.min(1, u[a * N + b] + .22 * Math.exp(-(i * i + j * j) / 4)); }
        for (let s = 0; s < 3; s++) { for (let j = 1; j < M - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; v[k] = (u[k] + .22 * (u[k - 1] + u[k + 1] + u[k - N] + u[k + N] - 4 * u[k])) * .9985; } [u, v] = [v, u]; }
        for (let k = 0; k < N * M; k++) { const q = COR[Math.round(255 * lim(Math.sqrt(u[k]), 0, 1))]; img.data[4 * k] = q[0]; img.data[4 * k + 1] = q[1]; img.data[4 * k + 2] = q[2]; img.data[4 * k + 3] = 255; }
        off.getContext('2d').putImageData(img, 0, 0);
        c.imageSmoothingEnabled = true; c.drawImage(off, 1, 1, N - 2, M - 2, 0, 0, w, h); malha(c, w, h);
        const X = p.x * w, Yy = p.y * h, d = 28; c.strokeStyle = T; c.lineWidth = 2.5; c.beginPath(); c.moveTo(X - d, Yy); c.lineTo(X + d, Yy); c.moveTo(X, Yy - d); c.lineTo(X, Yy + d); c.stroke();
        for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d]]) bola(c, X + a, Yy + b, 6, B); bola(c, X, Yy, 8, R);
        fnt(c, Math.min(15, w / 34)); c.fillStyle = '#ffffffe0'; c.fillRect(14, h - 44, c.measureText('u ← u + r(u₁ + u₂ + u₃ + u₄ − 4u)').width + 20, 30); c.fillStyle = T; c.fillText('u ← u + r(u₁ + u₂ + u₃ + u₄ − 4u)', 24, h - 24);
      };
    },
    // Newton: o ponto inicial segue o mouse
    newton() {
      const f = x => x ** 3 - 2 * x - 1, df = x => 3 * x * x - 2;
      return (c, w, h, p) => {
        const a = -2, b = 2.4, X = x => (x - a) / (b - a) * w, Z = y => h * .62 - y * h / 11;
        malha(c, w, h); c.strokeStyle = '#00000066'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, Z(0)); c.lineTo(w, Z(0)); c.stroke(); curva(c, a, b, f, X, Z, B, 3);
        let x = a + p.x * (b - a), k = 0; const x0 = x;
        for (; k < 30; k++) {
          const d = df(x); if (Math.abs(d) < 1e-6) break;
          const n = x - f(x) / d;
          if (k < 5) { c.globalAlpha = 1 - k * .16; c.setLineDash([4, 4]); c.strokeStyle = G; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(x), Z(0)); c.lineTo(X(x), Z(f(x))); c.stroke(); c.setLineDash([]); c.strokeStyle = Y; c.lineWidth = 2; c.beginPath(); c.moveTo(X(x), Z(f(x))); c.lineTo(X(n), Z(0)); c.stroke(); bola(c, X(x), Z(f(x)), k ? 4 : 7, k ? Y : R); c.globalAlpha = 1; }
          if (Math.abs(n - x) < 1e-10) { x = n; k++; break; }
          x = n;
        }
        const ok = Math.abs(f(x)) < 1e-8; if (ok) bola(c, X(x), Z(0), 6, V);
        fnt(c, Math.max(14, Math.min(19, w / 40))); c.fillStyle = T; c.fillText(`x₀ = ${num(x0, 2)}`, 18, 32); c.fillStyle = R; c.fillText(ok ? `raiz ${num(x, 6)} em ${k} passos` : 'não convergiu', 18, 60);
      };
    },
    // truncamento de pi
    erros() {
      const D = '3,141592653589';
      return (c, w, h, p) => {
        malha(c, w, h); const n = lim(Math.floor(p.x * 10), 0, 9), s = Math.min(52, w / 9); fnt(c, s); const L = c.measureText('0').width, x0 = (w - L * 11) / 2;
        for (let i = 0; i < 11; i++) { const on = i < (n ? 2 + n : 1); c.fillStyle = on ? (i === (n ? 1 + n : 0) ? Y : T) : '#00000030'; c.fillText(D[i], x0 + i * L, h * .4); }
        const tr = Math.trunc(Math.PI * 10 ** n) / 10 ** n, e = Math.PI - tr, q = lim(-Math.log10(e) / 10, 0, 1), W = w - 40;
        c.fillStyle = '#0000001c'; c.fillRect(20, h * .56, W, 10); c.fillStyle = e < 1e-5 ? V : e < 1e-2 ? Y : R; c.fillRect(20, h * .56, Math.max(6, W * (1 - q)), 10);
        fnt(c, Math.max(14, Math.min(19, w / 40))); c.fillStyle = T; c.fillText(`${n} ${n === 1 ? 'casa' : 'casas'}`, 20, h * .56 + 42); c.fillStyle = G; c.fillText(`erro ${e.toExponential(1).replace('.', ',').replace('-', '−')}`, 20, h * .56 + 70);
      };
    },
    // eliminação de Gauss por etapas
    sistemas() {
      const n = 6; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, A = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j ? 4 + r() : r() * 2 - 1))), E = [A];
      for (let k = 0; k < n - 1; k++) for (let i = k + 1; i < n; i++) { const M = E[E.length - 1].map(l => l.slice()), m = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= m * M[k][j]; M[i][k] = 0; M.op = [k, i]; E.push(M); }
      return (c, w, h, p) => {
        malha(c, w, h); const k = lim(Math.floor(p.x * E.length), 0, E.length - 1), M = E[k], t = Math.min((w - 40) / (n + 1.4), (h - 60) / n), x0 = (w - t * (n + 1.3)) / 2, y0 = 16;
        for (let i = 0; i < n; i++) for (let j = 0; j <= n; j++) { const v = M[i][j], z = v === 0, X = x0 + j * t + (j === n ? t * .3 : 0); c.fillStyle = z ? '#0000000f' : M.op && M.op[1] === i ? Y : M.op && M.op[0] === i && j === M.op[0] ? R : j === n ? B : i === j ? V : '#8fb3dd'; c.globalAlpha = z ? 1 : lim(.35 + Math.abs(v) / 4, .35, 1); c.beginPath(); c.roundRect(X + 2, y0 + i * t + 2, t - 4, t - 4, 5); c.fill(); } c.globalAlpha = 1;
        fnt(c, Math.max(14, Math.min(19, w / 40))); c.fillStyle = T; c.fillText(M.op ? `L${M.op[1] + 1} ← L${M.op[1] + 1} − m·L${M.op[0] + 1}` : '[A | b]', 18, h - 16);
      };
    },
    // interpolação: o ponto mais próximo acompanha o mouse
    interp() {
      const P = [[.06, .55], [.22, .3], [.38, .62], [.54, .36], [.7, .64], [.82, .4], [.94, .55]], base = P.map(q => q[1]);
      return (c, w, h, p) => {
        malha(c, w, h); let k = 0; P.forEach((q, i) => { if (Math.abs(q[0] - p.x) < Math.abs(P[k][0] - p.x)) k = i; });
        P.forEach((q, i) => { q[1] += ((i === k ? lim(p.y, .12, .88) : base[i]) - q[1]) * .16; });
        const X = P.map(q => q[0]), Yy = P.map(q => q[1]); curva(c, X[0], X[6], Num.spline(X, Yy), x => x * w, y => y * h, B); curva(c, X[0], X[6], Num.lagrange(X, Yy), x => x * w, y => y * h, R);
        P.forEach((q, i) => bola(c, q[0] * w, q[1] * h, i === k ? 9 : 6, i === k ? Y : T)); fnt(c, Math.max(14, Math.min(19, w / 40))); c.fillStyle = '#ffffffe6'; c.fillRect(8, h - 40, c.measureText('Lagrange   spline').width + 22, 32); c.fillStyle = R; c.fillText('Lagrange', 18, h - 18); c.fillStyle = B; c.fillText('spline', 18 + c.measureText('Lagrange   ').width, h - 18);
      };
    },
    // trapézios: o mouse escolhe n
    integral() {
      const f = x => Math.sin(x);
      return (c, w, h, p) => {
        malha(c, w, h); const n = Math.max(1, Math.round(1 + p.x * 39)), X = x => 24 + x / Math.PI * (w - 48), Z = y => h - 22 - y * (h - 70), d = Math.PI / n; let s = 0;
        for (let i = 0; i < n; i++) { const a = i * d, b = a + d; s += (f(a) + f(b)) / 2 * d; c.fillStyle = i % 2 ? '#1f69c938' : '#1f69c924'; c.strokeStyle = B; c.lineWidth = 1; c.beginPath(); c.moveTo(X(a), Z(0)); c.lineTo(X(a), Z(f(a))); c.lineTo(X(b), Z(f(b))); c.lineTo(X(b), Z(0)); c.closePath(); c.fill(); c.stroke(); }
        curva(c, 0, Math.PI, f, X, Z, R, 3); fnt(c, Math.max(14, Math.min(19, w / 40))); c.fillStyle = T; c.fillText(`n = ${n}`, 18, 32); c.fillStyle = V; c.fillText(`T = ${num(s, 5)}`, 18, 60); c.fillStyle = G; c.fillText(`erro ${(2 - s).toExponential(1).replace('.', ',').replace('-', '−')}`, 18, 88);
      };
    }
  };

  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  function ligar(cv) {
    const pinta = CENAS[cv.dataset.cena](), c = cv.getContext('2d'), p = { x: .62, y: .45 };
    let dentro = false, t0 = 0, ativo = false, vis = false, fase = Math.random() * 6;
    const quadro = () => {
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1);
      if (!w || !h) return;
      if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.globalAlpha = 1; pinta(c, w, h, p);
    };
    const laco = t => {
      if (!cv.isConnected || !vis) { ativo = false; return; }
      // sem o mouse, o desenho se move sozinho
      if (!dentro) { fase += Math.min(50, t - t0) / 2600; const ax = .5 + .42 * Math.sin(fase), ay = .5 + .28 * Math.sin(fase * 1.7); p.x += (ax - p.x) * .05; p.y += (ay - p.y) * .05; }
      t0 = t; quadro(); requestAnimationFrame(laco);
    };
    const iniciar = () => { if (parado.matches) { quadro(); return; } if (!ativo && vis) { ativo = true; t0 = performance.now(); requestAnimationFrame(laco); } };
    const mover = e => { const b = cv.getBoundingClientRect(); p.x = lim((e.clientX - b.left) / b.width, 0, 1); p.y = lim((e.clientY - b.top) / b.height, 0, 1); dentro = true; if (parado.matches) quadro(); };
    cv.onpointermove = cv.onpointerdown = mover;
    cv.onpointerleave = cv.onpointercancel = () => { dentro = document.activeElement === cv && cv.matches(':focus-visible'); };
    cv.onkeydown = e => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!s) return; e.preventDefault(); dentro = true; p.x = lim(p.x + s[0] * .03, 0, 1); p.y = lim(p.y + s[1] * .05, 0, 1); if (parado.matches) quadro(); };
    cv.onblur = () => { dentro = false; };
    quadro();
    new IntersectionObserver(l => { vis = l[l.length - 1].isIntersecting; if (vis) iniciar(); }, { rootMargin: '80px' }).observe(cv);
    new ResizeObserver(() => { if (!ativo) quadro(); }).observe(cv);
    return p;
  }
  return { ligar: raiz => { for (const cv of raiz.querySelectorAll('canvas[data-cena]')) cv._p = ligar(cv); }, CENAS };
})();
