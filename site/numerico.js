// Métodos numéricos, separados da tela
const Num = (() => {
  // Lagrange na forma baricêntrica
  const lagrange = (X, Y) => {
    const w = X.map((x, i) => 1 / X.reduce((p, z, j) => (j === i ? p : p * (x - z)), 1));
    return t => {
      let n = 0, d = 0;
      for (let i = 0; i < X.length; i++) {
        if (t === X[i]) return Y[i];
        const k = w[i] / (t - X[i]);
        n += k * Y[i]; d += k;
      }
      return n / d;
    };
  };
  const seg = (X, t) => { let i = 0; while (i < X.length - 2 && t > X[i + 1]) i++; return i; };
  const linear = (X, Y) => t => { const i = seg(X, t); return Y[i] + (Y[i + 1] - Y[i]) * (t - X[i]) / (X[i + 1] - X[i]); };
  // spline cúbica natural (algoritmo de Thomas)
  const spline = (X, Y) => {
    const n = X.length, M = Array(n).fill(0), c = Array(n).fill(0), d = Array(n).fill(0), h = i => X[i + 1] - X[i];
    for (let i = 1; i < n - 1; i++) {
      const a = h(i - 1), b = 2 * (h(i - 1) + h(i)), q = 6 * ((Y[i + 1] - Y[i]) / h(i) - (Y[i] - Y[i - 1]) / h(i - 1));
      const m = b - a * c[i - 1];
      c[i] = h(i) / m; d[i] = (q - a * d[i - 1]) / m;
    }
    for (let i = n - 2; i > 0; i--) M[i] = d[i] - c[i] * M[i + 1];
    return t => {
      const i = seg(X, t), k = h(i), a = (X[i + 1] - t) / k, b = (t - X[i]) / k;
      return a * Y[i] + b * Y[i + 1] + ((a ** 3 - a) * M[i] + (b ** 3 - b) * M[i + 1]) * k * k / 6;
    };
  };

  // frações exatas com BigInt
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a || 1n; };
  const F = (n, d = 1n) => {
    if (d === 0n) throw Error('há uma divisão por zero');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  };
  const parse = s => {
    const m = /^([+-]?)(\d{1,12})(?:[.,](\d{1,12}))?(?:\/(\d{1,12}))?$/.exec(s);
    if (!m) throw Error(`não entendi "${s}"`);
    const f = m[3] || '';
    return F(BigInt(m[2] + f) * (m[1] === '-' ? -1n : 1n), 10n ** BigInt(f.length) * BigInt(m[4] || 1));
  };
  const sub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d), mul = (a, b) => F(a.n * b.n, a.d * b.d), div = (a, b) => F(a.n * b.d, a.d * b.n);
  const str = a => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`), abs = a => (a.n < 0n ? F(-a.n, a.d) : a), gt = (a, b) => a.n * b.d > b.n * a.d;
  const ler = t => {
    const M = t.trim().split(/\n+/).map(l => l.replace('|', ' ').replace(/−/g, '-').trim().split(/\s+/).map(parse)), n = M.length;
    if (n > 6) throw Error('use no máximo 6 equações');
    if (M.some(l => l.length !== n + 1)) throw Error(`com ${n} linha(s), cada uma precisa de ${n} coeficiente(s) e 1 termo independente`);
    return M;
  };
  function gauss(M0, pivotar) {
    const n = M0.length, M = M0.map(l => l.slice()), P = [], cp = () => M.map(l => l.slice());
    P.push({ t: 'Matriz aumentada inicial [A | b].', M: cp(), ch: [] });
    for (let k = 0; k < n - 1; k++) {
      if (pivotar) {
        let p = k;
        for (let i = k + 1; i < n; i++) if (gt(abs(M[i][k]), abs(M[p][k]))) p = i;
        if (p !== k) {
          [M[k], M[p]] = [M[p], M[k]];
          P.push({ t: `Pivoteamento: troca L${k + 1} ↔ L${p + 1}, para usar o maior valor em módulo da coluna ${k + 1}.`, M: cp(), ch: [k, p], pv: [k, k] });
        }
      }
      if (M[k][k].n === 0n) {
        if (M.slice(k + 1).every(l => l[k].n === 0n)) break;
        P.push({ t: `O pivô da linha ${k + 1} é zero: sem trocar linhas, o método para aqui. Ligue o pivoteamento.`, M: cp(), ch: [], pv: [k, k] });
        return { P, x: null, tipo: 'pivo' };
      }
      for (let i = k + 1; i < n; i++) {
        if (M[i][k].n === 0n) continue;
        const m = div(M[i][k], M[k][k]);
        for (let j = k; j <= n; j++) M[i][j] = sub(M[i][j], mul(m, M[k][j]));
        P.push({ t: `Multiplicador m = ${str(m)}. L${i + 1} ← L${i + 1} − (${str(m)})·L${k + 1}`, M: cp(), ch: [i], pv: [k, k] });
      }
    }
    // classificação pelo posto, com frações exatas
    const R = M0.map(l => l.slice());
    let r = 0;
    for (let c = 0; c < n && r < n; c++) {
      const p = R.findIndex((l, i) => i >= r && l[c].n !== 0n);
      if (p < 0) continue;
      [R[r], R[p]] = [R[p], R[r]];
      for (let i = r + 1; i < n; i++) { const m = div(R[i][c], R[r][c]); for (let j = c; j <= n; j++) R[i][j] = sub(R[i][j], mul(m, R[r][j])); }
      r++;
    }
    if (r < n) {
      const imp = R.slice(r).some(l => l[n].n !== 0n);
      P.push({ t: imp ? 'posto(A) < posto([A|b]): o sistema não tem solução.' : 'posto(A) = posto([A|b]), menor que o número de incógnitas: infinitas soluções.', M: cp(), ch: [] });
      return { P, x: null, tipo: imp ? 'impossivel' : 'infinitas' };
    }
    const x = Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = M[i][n];
      for (let j = i + 1; j < n; j++) s = sub(s, mul(M[i][j], x[j]));
      x[i] = div(s, M[i][i]);
      P.push({ t: `Substituição regressiva: x${i + 1} = ${str(x[i])}`, M: cp(), ch: [i], pv: [i, i] });
    }
    return { P, x, tipo: 'unica' };
  }

  // difusão explícita, na mesma ordem de operações do caderno da atividade 4
  function difusao(dt, pontos, passos, f32) {
    const H = 0.01, nu = 1e-4, q = f32 ? Math.fround : v => v, dy = H / (pontos - 1), r = q(nu * dt / dy ** 2);
    let u = Array(pontos).fill(0), falha = null;
    u[0] = 1;
    const quadros = [u], max = [1];
    for (let p = 1; p <= passos; p++) {
      const v = u.slice();
      let estourou = false;
      for (let i = 1; i < pontos - 1; i++) {
        const a = q(2 * u[i]), b = q(u[i + 1] - a), c = q(b + u[i - 1]), d = q(r * c), e = q(u[i] + d);
        if (![a, b, c, d, e].every(Number.isFinite)) { estourou = true; break; }
        v[i] = e;
      }
      if (estourou) { falha = p; break; }
      u = v; quadros.push(u);
      let m = 0;
      for (const z of u) m = Math.max(m, Math.abs(z));
      max.push(m);
    }
    return { r: nu * dt / dy ** 2, dy, quadros, max, falha };
  }
  function seidel(A, b, x0, tol, maxIt = 100) {
    const x = x0.slice(), H = [{ x: x.slice(), e: null }];
    for (let k = 1; k <= maxIt; k++) {
      const o = x.slice();
      for (let i = 0; i < b.length; i++) {
        let s = b[i];
        for (let j = 0; j < b.length; j++) if (j !== i) s -= A[i][j] * x[j];
        x[i] = s / A[i][i];
      }
      const e = Math.max(...x.map((v, i) => Math.abs(v - o[i])));
      H.push({ x: x.slice(), e });
      if (e < tol) break;
    }
    return H;
  }
  const vazao = (r, dp = 5000, mu = 3.5e-3, L = 10e-6) => Math.PI * r ** 4 * dp / (8 * mu * L);
  return { lagrange, linear, spline, ler, gauss, str, difusao, seidel, vazao };
})();
if (typeof module !== 'undefined') module.exports = Num;
