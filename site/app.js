const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, e = document) => e.querySelector(s), main = $('#conteudo');
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = v => [...String(v)].map(c => SUP[c]).join(''), pot = v => (v % 1 ? '' : '10' + sup(v));
const fx = (v, k = 4) => (Number.isFinite(v) ? v.toFixed(k).replace('-', '−').replace('.', ',') : '—');
const sci = (v, k = 3) => { if (!Number.isFinite(v)) return '—'; const [a, b] = v.toExponential(k).split('e'); return a.replace('-', '−').replace('.', ',') + ' × 10' + sup(b.replace('+', '')); };
const menos = s => s.replace(/-(?=\d)/g, '−');

// ---- gráfico SVG: uma escala só para curvas, marcas e rótulos
let seq = 0;
function grafico(el, o) {
  const W = 640, H = o.H || 380, L = 62, R = 14, T = 14, B = 40;
  const X = v => L + (v - o.x[0]) / (o.x[1] - o.x[0]) * (W - L - R), Y = v => H - B - (v - o.y[0]) / (o.y[1] - o.y[0]) * (H - T - B);
  const marcas = (a, b, n) => {
    const p = (b - a) / n, e = 10 ** Math.floor(Math.log10(p)), q = [1, 2, 5, 10].find(m => m * e >= p * 0.999) * e, r = [];
    for (let i = Math.ceil(a / q - 1e-9); i * q <= b + q * 1e-9; i++) r.push(i * q);
    return r;
  };
  const num = v => menos(String(+v.toPrecision(4))).replace('.', ',');
  let s = '';
  for (const v of marcas(...o.x, 7)) s += `<line class="g" x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}"/><text x="${X(v)}" y="${H - B + 16}" text-anchor="middle">${(o.fx || num)(v)}</text>`;
  for (const v of marcas(...o.y, 6)) s += `<line class="g" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${(o.fy || num)(v)}</text>`;
  const id = 'clip' + ++seq;
  s += `<text x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">${o.lx || ''}</text><clipPath id="${id}"><rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></clipPath><g clip-path="url(#${id})">`;
  for (const c of o.curvas) {
    const d = c.p.filter(p => Number.isFinite(p[1])).map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Math.max(-2000, Math.min(3000, Y(p[1]))).toFixed(1)).join('');
    s += `<path d="${d}" fill="none" stroke="${c.c}" stroke-width="2.5"${c.t ? ` stroke-dasharray="${c.t}"` : ''}/>`;
  }
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.innerHTML = s + '</g>';
  return { X, Y, iy: p => o.y[0] + (H - B - p) / (H - T - B) * (o.y[1] - o.y[0]) };
}
const faixa = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [t, f(t)]; });
const PLOT = t => `<svg class="plot" role="group" aria-label="${t}"></svg>`;
const leg = (...l) => `<div class="lg">${l.map(([c, t]) => `<span><i style="background:var(--${c})"></i>${t}</span>`).join('')}</div>`;

// ---- interpolação com pontos arrastáveis
const MET = [['lag', 'var(--c1)', Num.lagrange], ['spl', 'var(--c2)', Num.spline], ['lin', 'var(--c3)', Num.linear]];
function interp(svg, st, mudou) {
  function desenhar(foco) {
    const X = st.p.map(p => p[0]), Y = st.p.map(p => p[1]), fs = {}, curvas = [];
    if (st.ref) curvas.push({ p: faixa(...st.x, 300, st.ref), c: 'var(--muted)', t: '2 5' });
    for (const [k, c, m] of MET) {
      fs[k] = m(X, Y);
      if (st.on[k]) curvas.push({ p: faixa(X[0], X[X.length - 1], 400, fs[k]), c, t: k === 'lin' ? '6 4' : '' });
    }
    const g = grafico(svg, { x: st.x, y: st.y, curvas, lx: 'x', H: st.H });
    st.p.forEach((p, i) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      for (const [k, v] of Object.entries({ class: 'pt', r: 9, cx: g.X(p[0]), cy: g.Y(p[1]), tabindex: 0, role: 'slider', 'aria-label': `Ponto ${i + 1}, x = ${fx(p[0], 2)}`, 'aria-orientation': 'vertical', 'aria-valuenow': p[1].toFixed(2), 'aria-valuemin': st.y[0], 'aria-valuemax': st.y[1] })) c.setAttribute(k, v);
      const mover = (v, f) => { st.p[i][1] = Math.max(st.y[0], Math.min(st.y[1], v)); desenhar(f); };
      c.onpointerdown = e => {
        e.preventDefault();
        const mv = ev => { const b = svg.getBoundingClientRect(); mover(g.iy((ev.clientY - b.top) / b.height * (st.H || 380))); };
        const fim = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim); };
        addEventListener('pointermove', mv); addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
      };
      c.onkeydown = e => {
        const s = { ArrowUp: 1, ArrowDown: -1 }[e.key];
        if (s) { e.preventDefault(); mover(st.p[i][1] + s * (st.y[1] - st.y[0]) / 50, i); }
      };
      svg.append(c);
      if (i === foco) c.focus({ preventScroll: true });
    });
    if (mudou) mudou(fs);
  }
  desenhar();
  return desenhar;
}
const runge = t => 1 / (1 + 25 * t * t), nosRunge = n => Array.from({ length: n }, (_, i) => { const t = -1 + 2 * i / (n - 1); return [t, runge(t)]; });

// ---- reprodução nos laboratórios
function tocador(botao, passo, ms) {
  let t = 0;
  const parar = () => { clearInterval(t); t = 0; botao.textContent = 'Reproduzir'; };
  botao.onclick = () => {
    if (t) { parar(); return; }
    botao.textContent = 'Pausar';
    passo(true);
    t = setInterval(() => { if (!botao.isConnected || !passo(false)) parar(); }, ms);
  };
  return parar;
}
// ---- laboratórios
const L = {
  interpolacao(el) {
    const R = n => ({ p: nosRunge(n), x: [-1.05, 1.05], y: [-1, 2], ref: runge });
    const PRE = { b: { p: [[0, 1.2], [1, 2], [2, 2.7], [3, 4.1]], x: [-0.1, 3.1], y: [0, 6] }, a: { p: [[-2, 9], [-1, 4], [0, 1], [1, 0]], x: [-2.1, 1.1], y: [-2, 12] }, r5: R(5), r9: R(9), r15: R(15) };
    el.innerHTML = `<div class="view">${PLOT('Interpolação com pontos que podem ser arrastados')}${leg(['c1', 'Lagrange'], ['c2', 'Spline cúbica natural'], ['c3', 'Linear'])}<p id="ires" aria-live="polite"></p></div>
    <div class="ctl"><label>Dados<select id="ipre"><option value="b">Conjunto B (atividade 8)</option><option value="a">Conjunto A (atividade 8)</option><option value="r5">Runge, 5 nós</option><option value="r9">Runge, 9 nós</option><option value="r15">Runge, 15 nós</option></select></label>
    <label class="ck"><input type="checkbox" id="ilag" checked>Lagrange</label><label class="ck"><input type="checkbox" id="ispl" checked>Spline cúbica</label><label class="ck"><input type="checkbox" id="ilin">Linear</label>
    <label>Estimar em x = <output id="ixo"></output><input type="range" id="ix" min="0" max="1" step="0.005" value="0.5"></label>
    <div class="row"><button type="button" id="irui">Somar ruído</button><button type="button" id="irst">Restaurar</button></div><p>Arraste um ponto para cima ou para baixo. No teclado, use Tab e as setas.</p></div>`;
    const svg = $('.plot', el);
    let st, fs, desenhar;
    const ler = f => {
      fs = f;
      const a = st.p[0][0], b = st.p[st.p.length - 1][0], t = a + (b - a) * $('#ix').value;
      $('#ixo').textContent = fx(t, 3);
      $('#ires').textContent = `Lagrange: ${fx(fs.lag(t))}. Spline: ${fx(fs.spl(t))}. Linear: ${fx(fs.lin(t))}.`;
    };
    const carregar = () => {
      const q = PRE[$('#ipre').value];
      st = { ...q, p: q.p.map(p => p.slice()), on: { lag: $('#ilag').checked, spl: $('#ispl').checked, lin: $('#ilin').checked } };
      desenhar = interp(svg, st, ler);
    };
    $('#ipre').onchange = $('#irst').onclick = carregar;
    for (const k of ['lag', 'spl', 'lin']) $('#i' + k).onchange = e => { st.on[k] = e.target.checked; desenhar(); };
    $('#ix').oninput = () => ler(fs);
    $('#irui').onclick = () => { for (const p of st.p) p[1] = Math.max(st.y[0], Math.min(st.y[1], p[1] + (Math.random() - 0.5) * (st.y[1] - st.y[0]) * 0.06)); desenhar(); };
    carregar();
  },

  gauss(el) {
    const EX = [['Exemplo do material (3×3)', '2 1 -1 | 8\n-3 -1 2 | -11\n-2 1 2 | -3'], ['Balanço térmico (atividade 6)', '4 -1 0 | 15\n-1 4 -1 | 10\n0 -1 3 | 10'], ['Pivô nulo', '0 1 | 1\n1 1 | 2'], ['Infinitas soluções', '1 1 | 3\n2 2 | 6'], ['Sem solução', '1 1 | 3\n2 2 | 7']];
    el.innerHTML = `<div class="view"><p class="meta" id="gk"></p><div class="scroll"><table class="mat"><tbody id="gm"></tbody></table></div><p class="big" id="gt" aria-live="polite"></p>
    <div class="row"><button type="button" id="ga">Anterior</button><button type="button" class="p" id="gp">Próximo passo</button><button type="button" id="gf">Ir ao fim</button><button type="button" id="gt2">Reproduzir</button></div><p class="big ok" id="gx"></p></div>
    <div class="ctl"><label>Exemplo<select id="ge">${EX.map(v => `<option>${v[0]}</option>`).join('')}</select></label><label>Sistema (uma equação por linha)<textarea id="gs" rows="5" spellcheck="false"></textarea></label><label class="ck"><input type="checkbox" id="gv">Pivoteamento parcial</label><p>Escreva só os coeficientes: <code>2 1 -1 | 8</code> quer dizer 2x + y − z = 8. Aceita decimais e frações.</p></div>`;
    let r, k = 0;
    const mostrar = () => {
      const s = r.P[k], fim = k === r.P.length - 1;
      $('#gk').textContent = `Passo ${k} de ${r.P.length - 1}`;
      $('#gm').innerHTML = s.M.map((l, i) => '<tr>' + l.map((v, j) => `<td class="${j === l.length - 1 ? 'b ' : ''}${s.pv && s.pv[0] === i && s.pv[1] === j ? 'pv' : s.ch.includes(i) ? 'ch' : ''}">${menos(Num.str(v))}</td>`).join('') + '</tr>').join('');
      $('#gt').className = 'big'; $('#gt').textContent = menos(s.t);
      $('#ga').disabled = !k; $('#gp').disabled = $('#gf').disabled = fim;
      $('#gx').textContent = fim && r.x ? 'Solução: (' + menos(r.x.map(Num.str).join('; ')) + ')' : '';
    };
    const rodar = () => {
      try { r = Num.gauss(Num.ler($('#gs').value), $('#gv').checked); k = 0; mostrar(); }
      catch (e) {
        $('#gk').textContent = $('#gx').textContent = $('#gm').innerHTML = '';
        $('#gt').className = 'big bad'; $('#gt').textContent = 'Confira o sistema: ' + e.message + '.';
        for (const i of ['ga', 'gp', 'gf']) $('#' + i).disabled = true;
      }
    };
    const exemplo = () => { $('#gs').value = EX[$('#ge').selectedIndex][1]; rodar(); };
    $('#ge').onchange = exemplo; $('#gs').oninput = $('#gv').onchange = rodar;
    $('#ga').onclick = () => { k--; mostrar(); }; $('#gp').onclick = () => { k++; mostrar(); }; $('#gf').onclick = () => { k = r.P.length - 1; mostrar(); };
    const pg = tocador($('#gt2'), ini => { if (!r || $('#gt').classList.contains('bad')) return false; if (ini) { if (k === r.P.length - 1) k = 0; } else k++; mostrar(); return k < r.P.length - 1; }, 1300);
    for (const i of ['gs', 'ge', 'gv', 'ga', 'gp', 'gf']) $('#' + i).addEventListener(i[1] === 's' ? 'input' : i === 'ge' || i === 'gv' ? 'change' : 'click', pg);
    exemplo(); k = 1; mostrar();
  },

  estabilidade(el) {
    el.innerHTML = `<div class="view"><p class="big" id="er" aria-live="polite"></p><h3>Maior velocidade ao longo do tempo (m/s)</h3>${PLOT('Maior velocidade em escala logarítmica')}<h3>Perfil de velocidade (m/s)</h3>${PLOT('Perfil de velocidade entre as placas')}${leg(['c2', 'simulação'], ['muted', 'velocidade da placa (em cima) e solução estacionária (embaixo)'])}</div>
    <div class="ctl"><label>Passo de tempo Δt = <output id="edo"></output><input id="ed" type="range" min="0.0002" max="0.003" step="0.0001" value="0.002"></label><label>Pontos da malha: <output id="epo"></output><input id="ep" type="range" min="11" max="41" step="2" value="21"></label><label>Tipo numérico<select id="et"><option value="">float64</option><option value="1">float32</option></select></label><label>Ver perfil no passo <output id="eqo"></output><input id="eq" type="range" min="0" max="1" value="1"></label><button type="button" id="ept">Reproduzir</button><p id="el"></p></div>`;
    const [p1, p2] = el.querySelectorAll('.plot');
    let s, dt;
    const perfil = () => {
      const k = +$('#eq').value, u = s.quadros[k], n = u.length, m = Math.max(...u.map(Math.abs)), hi = m * 1.1;
      $('#eqo').textContent = `${k} (t = ${fx(k * dt, 3)} s)`;
      grafico(p2, { H: 260, x: [0, 10], y: [m > 1.0001 ? -hi : -0.1, hi], lx: 'y (mm)', fy: v => (Math.abs(v) >= 1e4 ? v.toExponential(0) : menos(String(+v.toPrecision(3))).replace('.', ',')), curvas: [{ p: [[0, 1], [10, 0]], c: 'var(--muted)', t: '5 5' }, { p: u.map((v, i) => [10 * i / (n - 1), v]), c: 'var(--c2)' }] });
    };
    const rodar = () => {
      dt = +$('#ed').value;
      const n = +$('#ep').value;
      s = Num.difusao(dt, n, 2000, !!$('#et').value);
      const est = s.r <= 0.5 + 1e-9, N = s.max.length - 1, lg = s.max.map(Math.log10), topo = Math.max(1, ...lg), pas = Math.max(1, Math.floor(N / 400));
      $('#edo').textContent = fx(dt, 4) + ' s'; $('#epo').textContent = n;
      $('#er').className = 'big ' + (est ? 'ok' : 'bad');
      $('#er').textContent = `r = ${fx(s.r, 3)}: ${est ? 'estável' : s.falha ? `overflow no passo ${s.falha} (t = ${fx(s.falha * dt, 3)} s)` : 'instável, sem overflow em 2000 passos'}`;
      $('#el').textContent = `Limite de estabilidade para esta malha: Δt ≤ ${fx(s.dy ** 2 / 2e-4, 6)} s.`;
      grafico(p1, { H: 260, x: [0, N * dt], y: [-topo * 0.06, topo * 1.05], lx: 'tempo (s)', fy: pot, curvas: [{ p: [[0, 0], [N * dt, 0]], c: 'var(--muted)', t: '5 5' }, { p: lg.map((v, i) => [i * dt, v]).filter((_, i) => i % pas === 0 || i === N), c: 'var(--c2)' }] });
      $('#eq').max = N; $('#eq').value = est ? N : Math.min(N, 40);
      perfil();
    };
    const pe = tocador($('#ept'), ini => { const q = $('#eq'), fim = s.r <= 0.5 + 1e-9 ? +q.max : Math.min(+q.max, 120); if (ini) q.value = 0; else q.value = Math.min(fim, +q.value + Math.max(1, Math.ceil(fim / 120))); perfil(); return +q.value < fim; }, 60);
    for (const i of ['ed', 'ep', 'et']) $('#' + i).oninput = () => { pe(); rodar(); };
    $('#eq').oninput = () => { pe(); perfil(); };
    rodar();
  },

  nanocateter(el) {
    el.innerHTML = `<div class="view"><p class="big" id="nq" aria-live="polite"></p><h3>Vazão Q (10⁻¹⁹ m³/s)</h3>${PLOT('Vazão em função do raio')}<p id="ne"></p></div>
    <div class="ctl"><label>Raio r = <output id="nro"></output><input id="nr" type="range" min="45" max="55" step="0.1" value="52"></label><button type="button" id="npt">Reproduzir</button><svg viewBox="-62 -62 124 124" aria-hidden="true" style="width:100%;max-width:240px;margin-inline:auto"><circle id="nc" r="52" fill="var(--accent)"/><circle r="50" fill="none" stroke="var(--c2)" stroke-width="1.5" stroke-dasharray="4 3"/></svg><p>Linha tracejada: raio nominal de 50 nm. Δp = 5000 Pa, μ = 0,0035 Pa·s, L = 10 µm.</p></div>`;
    const q0 = Num.vazao(50e-9), svg = $('.plot', el);
    const rodar = () => {
      const r = +$('#nr').value, q = Num.vazao(r * 1e-9), e = r / 50 - 1;
      $('#nro').textContent = fx(r, 1) + ' nm'; $('#nc').setAttribute('r', r);
      $('#nq').textContent = `Q = ${sci(q)} m³/s`;
      $('#ne').textContent = `Variação do raio: ${fx(e * 100, 1)}%. Variação da vazão: ${fx((q / q0 - 1) * 100, 2)}%. Estimativa linear (4·Δr/r): ${fx(400 * e, 1)}%. Superfície/volume (2/r): ${sci(2 / (r * 1e-9), 2)} m⁻¹.`;
      const g = grafico(svg, { x: [45, 55], y: [2, 5.5], lx: 'raio (nm)', curvas: [{ p: faixa(45, 55, 100, t => Num.vazao(t * 1e-9) * 1e19), c: 'var(--c2)' }] });
      svg.insertAdjacentHTML('beforeend', `<circle cx="${g.X(r)}" cy="${g.Y(q * 1e19)}" r="8" fill="var(--c1)"/>`);
    };
    const pn = tocador($('#npt'), ini => { const i = $('#nr'); i.value = ini ? 45 : +i.value + 0.1; rodar(); return +i.value < 55; }, 60);
    $('#nr').oninput = () => { pn(); rodar(); };
    rodar();
  },

  'gauss-seidel'(el) {
    el.innerHTML = `<div class="view"><pre>10x −   y +  2z =   6
 −x + 11y −   z =  22
 2x −   y + 10z = −10</pre><p class="big" id="sr" aria-live="polite"></p><div><button type="button" id="spt">Reproduzir</button></div><h3>Erro entre iterações</h3>${PLOT('Erro por iteração em escala logarítmica')}<div class="scroll"><table><thead><tr><th scope="col">k</th><th scope="col">x</th><th scope="col">y</th><th scope="col">z</th><th scope="col">erro</th></tr></thead><tbody id="st"></tbody></table></div></div>
    <div class="ctl"><label>Chute inicial (x y z)<input type="text" id="s0" value="0 0 0"></label><label>Tolerância<select id="sl"><option value="1e-3">10⁻³</option><option value="1e-5" selected>10⁻⁵</option><option value="1e-8">10⁻⁸</option><option value="1e-12">10⁻¹²</option></select></label><p>A matriz é estritamente diagonal dominante, então qualquer chute converge. Linha tracejada: tolerância.</p></div>`;
    let ate = Infinity, total = 0;
    const rodar = () => {
      const v = $('#s0').value.trim().replace(/,/g, '.').replace(/−/g, '-').split(/\s+/).map(Number);
      if (v.length !== 3 || !v.every(z => Number.isFinite(z) && Math.abs(z) < 1e6)) {
        $('#sr').className = 'big bad'; $('#sr').textContent = 'Escreva três números separados por espaço.';
        return;
      }
      const tol = +$('#sl').value, h = Num.seidel([[10, -1, 2], [-1, 11, -1], [2, -1, 10]], [6, 22, -10], v, tol), n = Math.max(2, h.length - 1);
      total = h.length - 1;
      const ver = Math.min(ate, total), u = h[ver];
      $('#sr').className = 'big ok';
      $('#sr').textContent = `${ver} ${ver === 1 ? 'iteração' : 'iterações'}: (${u.x.map(z => fx(z, 6)).join('; ')})`;
      $('#st').innerHTML = h.slice(0, ver + 1).map((l, k) => `<tr><td>${k}</td>${l.x.map(z => `<td>${fx(z, 8)}</td>`).join('')}<td>${l.e === null ? '—' : sci(l.e, 2)}</td></tr>`).join('');
      const e = h.slice(1).map((l, i) => [i + 1, Math.log10(Math.max(l.e, 1e-16))]), lt = Math.log10(tol), ys = [lt, ...e.map(p => p[1])];
      grafico($('.plot', el), { H: 280, x: [1, n], y: [Math.min(...ys) - 0.5, Math.max(...ys) + 0.5], lx: 'iteração', fx: w => (w % 1 ? '' : w), fy: pot, curvas: [{ p: [[1, lt], [n, lt]], c: 'var(--muted)', t: '5 5' }, { p: e.slice(0, ver), c: 'var(--c1)' }] });
    };
    const ps = tocador($('#spt'), ini => { ate = ini ? 1 : ate + 1; rodar(); if (ate >= total) ate = Infinity; return ate !== Infinity; }, 800);
    $('#s0').oninput = $('#sl').oninput = () => { ps(); ate = Infinity; rodar(); };
    rodar();
  }
};

// ---- páginas
const GIFATV = { 2: 'site/img/atv2.gif', 3: 'site/img/nanocateter.gif', 4: 'site/img/atv4.gif', 5: 'site/img/gauss-lu.gif', 6: 'site/img/atv6.gif', 7: 'site/img/atv7.gif', 8: 'site/img/atv8.gif', 9: 'site/img/atv9.gif' };
const labDe = { erros: 'nanocateter', 'gauss-lu': 'gauss', sor: 'gauss-seidel', lagrange: 'interpolacao', splines: 'interpolacao' };
const colabProf = f => 'https://colab.research.google.com/github/rjlobosco/unifesp/blob/main/' + f;

const cartaoAula = a => `<a class="card" href="#aula-${a.id}"><div class="capa"><img src="site/img/${a.id}.gif" alt="" loading="lazy" width="720" height="405"></div><h3>${a.t}</h3><p>${a.d}. ${a.tema}.${a.atv.length ? ` Atividade${a.atv.length > 1 ? 's' : ''} ${a.atv.join(' e ')}.` : ''}</p><span class="ver">Ver aula</span></a>`;
const cartaoAtv = a => `<a class="card" href="#atividade-${a.n}"><div class="capa"><img src="site/img/c${a.n}.jpg" data-capa="site/img/c${a.n}.jpg"${GIFATV[a.n] ? ` data-gif="${GIFATV[a.n]}"` : ''} alt="" loading="lazy" width="900" height="560"></div><h3>${a.n}. ${a.t}</h3><p>${a.d ? a.d + '. ' : ''}${a.tema}.</p><span class="ver">Abrir</span></a>`;

const LABIMG = ['atv8.gif', 'gauss-lu.gif', 'atv4.gif', 'c3.jpg', 'atv7.gif'];
const SLIDES = [
  ['newton', 'Raízes', 'Mova o mouse para escolher onde o método de Newton começa. Cada tangente leva à próxima aproximação.', 'Método de Newton. Use as setas para mudar o ponto inicial.'],
  ['integral', 'Integração', 'Mova para os lados e mude o número de trapézios. A área exata é 2.', 'Regra dos trapézios. Use as setas para mudar o número de divisões.'],
  ['interp', 'Interpolação', 'Puxe um ponto para cima ou para baixo. O Lagrange muda inteiro; a spline muda mais perto do ponto.', 'Lagrange e spline. Use as setas para mover um ponto.'],
  ['sistemas', 'Sistemas lineares', 'Mova para os lados e avance a eliminação de Gauss, uma linha por vez.', 'Eliminação de Gauss. Use as setas para avançar as etapas.'],
  ['erros', 'Erros', 'Mova para os lados e veja quanto erro sobra ao truncar o valor de π.', 'Truncamento de pi. Use as setas para mudar as casas decimais.'],
  ['estencil', 'Estêncil', 'Espalhe calor com o mouse. Cada ponto é atualizado com os quatro vizinhos.', 'Equação do calor. Use as setas para mover a fonte.', '<li><a href="#lab-estabilidade">Laboratório de estabilidade</a></li><li><a href="#atividade-4">Atividade 4</a></li>']
];
function carrossel() {
  const tr = $('.trilho'), ab = [...$('.cabas').children], n = ab.length;
  let i = 0;
  const marca = k => { i = k; const c = ab[k].parentNode; c.scrollTo({ left: ab[k].offsetLeft - c.offsetLeft - 20, behavior: 'smooth' }); ab.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); [...tr.children].forEach((s, j) => { s.inert = j !== k; }); };
  const ir = k => { const a = (k + n) % n; marca(a); tr.scrollTo({ left: a * tr.clientWidth, behavior: semMovimento.matches ? 'instant' : 'smooth' }); clearTimeout(ir.t); ir.t = setTimeout(() => { if (Math.abs(tr.scrollLeft - a * tr.clientWidth) > 4) tr.scrollTo({ left: a * tr.clientWidth, behavior: 'instant' }); }, 1200); };
  ab.forEach((b, k) => { b.onclick = () => ir(k); });
  $('#cant').onclick = () => ir(i - 1); $('#cprox').onclick = () => ir(i + 1);
  let t;
  tr.onscroll = () => { clearTimeout(t); t = setTimeout(() => { if (tr.clientWidth) marca(Math.max(0, Math.min(n - 1, Math.round(tr.scrollLeft / tr.clientWidth)))); }, 140); };
  new ResizeObserver(() => { tr.scrollTo({ left: i * tr.clientWidth, behavior: 'instant' }); }).observe(tr);
  marca(0);
  // troca sozinho; para com o cursor, o foco ou o toque dentro da seção
  const sec = $('#assuntos'), TEMPO = 3000;
  let dentro = sec.matches(':hover'), naTela = false, toque = 0;
  sec.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') dentro = true; });
  sec.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') dentro = false; });
  sec.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') toque = Date.now(); });
  new IntersectionObserver(l => { naTela = l[l.length - 1].isIntersecting; }, { threshold: 0.35 }).observe(sec);
  const rel = setInterval(() => {
    if (!sec.isConnected) { clearInterval(rel); return; }
    if (dentro || !naTela || document.hidden || semMovimento.matches || sec.querySelector(':focus-visible') || Date.now() - toque < 12000) return;
    ir(i + 1);
  }, TEMPO);
}
function inicio() {
  const temas = ['Erros', 'Raízes', 'Sistemas lineares', 'Interpolação', 'Integração'];
  main.innerHTML = `<section class="hero"><img src="https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg/1920px-Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg" srcset="https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg/960px-Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg 960w, https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg/1280px-Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg 1280w, https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg/1920px-Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg 1920w, https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg/3840px-Campus_S%C3%A3o_Jos%C3%A9_dos_Campus_%28ICT-Unifesp%29.jpg 3840w" sizes="100vw" alt="Prédio da UNIFESP no campus São José dos Campos" width="1920" height="1280" fetchpriority="high"><div class="wrap"><div class="txt"><h1>Cálculo Numérico</h1><p>Aulas, atividades e laboratórios da disciplina.</p><div class="row"><a class="btn t" href="#aulas">Ver aulas</a><a class="btn k" href="#atividades">Minhas atividades</a></div></div></div></section>
  <section class="dados"><dl class="wrap"><div><dt>Aluno</dt><dd>José Luiz de Oliveira Ferreira</dd></div><div><dt>RA e turma</dt><dd>176539, NB</dd></div><div><dt>Docente</dt><dd>Profa. Dra. Raquel Jahara Lobosco</dd></div><div><dt>Período</dt><dd>2º semestre de 2026</dd></div></dl></section>
  <section class="sec" id="assuntos"><div class="wrap"><div class="ccab"><h2>Assuntos</h2><div class="cset"><button type="button" id="cant" aria-label="Assunto anterior">←</button><button type="button" id="cprox" aria-label="Próximo assunto">→</button></div></div><div class="cabas" role="group" aria-label="Escolher assunto">${SLIDES.map((x, i) => `<button type="button" aria-pressed="${!i}">${x[1]}</button>`).join('')}</div><div class="trilho">${SLIDES.map(([k, t, d, alt, extra]) => `<article class="slide"><div class="stx"><h3>${t}</h3><p>${d}</p><ul>${AULAS.filter(a => a.tema === t).map(a => `<li><a href="#aula-${a.id}">${a.t}</a></li>`).join('')}${extra || ''}</ul></div><canvas data-cena="${k}" tabindex="0" role="img" aria-label="${alt}"></canvas></article>`).join('')}</div></div></section>
  <section class="sec cinza" id="aulas"><div class="wrap"><h2>Aulas</h2><div class="filtro">${['Todas', ...temas].map((t, i) => `<button type="button" aria-pressed="${!i}" data-t="${i ? t : ''}">${t}</button>`).join('')}</div><div class="cards" id="ca"></div></div></section>
  <section class="sec" id="atividades"><div class="wrap"><h2>Minhas atividades</h2><div class="cards">${ATV.map(cartaoAtv).join('')}</div></div></section>
  <section class="sec cinza" id="laboratorios"><div class="wrap"><h2>Laboratórios</h2><div class="cards">${LABS.map(([k, t, d], i) => `<a class="card" href="#lab-${k}"><div class="capa"><img src="site/img/${LABIMG[i]}" alt="" loading="lazy"></div><h3>${t}</h3><p>${d}</p></a>`).join('')}</div></div></section>`;
  const f = $('.filtro');
  const listar = t => { $('#ca').innerHTML = AULAS.filter(a => !t || a.tema === t).map(cartaoAula).join(''); for (const b of f.children) b.setAttribute('aria-pressed', b.dataset.t === t); };
  f.onclick = e => { const b = e.target.closest('button'); if (b) listar(b.dataset.t); };
  inicio.tema = i => listar(temas[i] || '');
  listar('');
  Vivo.ligar(main);
  carrossel();
}
const topo = (t, sub, trilha, img) => `<section class="topo"><div class="wrap"><div><h1>${t}</h1><p><a href="#inicio">Início</a> / <a href="#${trilha[1]}">${trilha[0]}</a></p><p class="sub">${sub}</p></div>${img ? `<img src="${img}" alt="">` : ''}</div></section>`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// realce simples de Python
const py = s => esc(s).replace(/(#.*$)|(f?"[^"\n]*"|f?'[^'\n]*')|\b(import|from|as|def|return|for|in|while|if|else|elif|assert|and|or|not|lambda|True|False|None)\b|\b(\d+\.?\d*(?:e[+-]?\d+)?)\b|\b([a-zA-Z_]\w*)(?=\()/gm, (m, c, t, k, n, f) => `<span class="${c ? 'cm' : t ? 'st' : k ? 'kw' : n ? 'nu' : 'fn'}">${m}</span>`);

function aula(id) {
  const i = AULAS.findIndex(x => x.id === id), a = AULAS[i], lab = labDe[id];
  main.innerHTML = topo(a.t, `${a.d}. Profa. Dra. Raquel Jahara Lobosco.`, ['Aulas', 'aulas'], '') + `<div class="wrap pag"><article class="folha"><figure><img src="site/img/${id}.gif" alt="Animação: ${a.t}" width="720" height="405"></figure>
  <details class="res"><summary>Resumo para revisão</summary><div>${a.ideia.map(p => `<p>${p}</p>`).join('')}<ul class="form">${a.f.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p>${a.ex}</p><div class="cod"><div><span>Python</span><button type="button" id="cp">Copiar</button></div><pre><code>${py(a.code)}</code></pre><div class="sai"><span>Saída</span><pre>${esc(a.out)}</pre></div></div><p class="aviso">${a.cuidado}</p><p class="nota">Resumo e código feitos para este site.</p></div></details>
  <h2>Caderno da aula</h2>${a.cad.length > 1 ? `<div class="filtro abas">${a.cad.map(([t], k) => `<button type="button" aria-pressed="${!k}" data-k="${k}">${t}</button>`).join('')}</div>` : ''}<p class="nota">Autora: Profa. Dra. Raquel Jahara Lobosco. O conteúdo é lido do <a id="fonte" target="_blank" rel="noopener">repositório dela</a>.</p><div id="cad"></div>
  ${a.atv.length ? `<h2>Minhas atividades desta aula</h2><div class="cards dois">${a.atv.map(n => cartaoAtv(ATV[n - 1])).join('')}</div>` : ''}<div class="row">${i ? `<a class="btn" href="#aula-${AULAS[i - 1].id}">← ${AULAS[i - 1].t}</a>` : ''}${i < AULAS.length - 1 ? `<a class="btn" href="#aula-${AULAS[i + 1].id}">${AULAS[i + 1].t} →</a>` : ''}</div></article>
  <aside class="lat"><div><a class="btn t" id="colab" target="_blank" rel="noopener">Abrir no Colab</a>${lab ? `<a class="btn" href="#lab-${lab}">Laboratório</a>` : ''}</div><div><h3>Neste caderno</h3><ul id="ind"></ul></div><div><h3>Aulas</h3><ul>${AULAS.map(x => `<li><a href="#aula-${x.id}"${x.id === id ? ' aria-current="page"' : ''}>${x.t}</a></li>`).join('')}</ul></div></aside></div>`;
  const abrir = k => { const f = a.cad[k][1], alvo = $('#cad'); alvo.dataset.f = f; $('#fonte').href = AULA + f; $('#colab').href = colabProf(f); Caderno.mostrar(alvo, $('#ind'), f, () => alvo.isConnected && alvo.dataset.f === f); for (const b of document.querySelectorAll('.abas button')) b.setAttribute('aria-pressed', +b.dataset.k === k); };
  if ($('.abas')) $('.abas').onclick = e => { const b = e.target.closest('button'); if (b) abrir(+b.dataset.k); };
  abrir(0);
  $('#cp').onclick = async e => { try { await navigator.clipboard.writeText(a.code); e.target.textContent = 'Copiado'; } catch { e.target.textContent = 'Selecione e copie'; } };
  document.title = a.t;
}
function atividade(n) {
  const a = ATV[n - 1], au = AULAS.filter(x => x.atv.includes(n));
  main.innerHTML = topo(`${n}. ${a.t}`, a.d || '', ['Minhas atividades', 'atividades'], '') + `<div class="wrap pag"><article class="folha">${a.h}<div class="row">${n > 1 ? `<a class="btn" href="#atividade-${n - 1}">← Atividade ${n - 1}</a>` : ''}${n < ATV.length ? `<a class="btn" href="#atividade-${n + 1}">Atividade ${n + 1} →</a>` : ''}</div></article>
  <aside class="lat"><div><h3>Arquivos entregues</h3><dl><div><dt>Data</dt><dd>${a.d || 'Sem data'}</dd></div><div><dt>Tema</dt><dd>${a.tema}</dd></div></dl>${a.c ? `<a class="btn t" href="${a.c}">Abrir no Colab</a>` : ''}${a.a.map(([t, u]) => `<a class="btn" href="${u}">${t}</a>`).join('')}${a.lab ? `<a class="btn y" href="#lab-${a.lab}">Laboratório</a>` : ''}${a.rev ? '<p class="nota">O texto ao lado é a versão corrigida. Os arquivos são os entregues na data.</p>' : ''}</div>${au.length ? `<div><h3>Aula relacionada</h3><ul>${au.map(x => `<li><a href="#aula-${x.id}">${x.t}</a></li>`).join('')}</ul></div>` : ''}</aside></div>`;
  document.title = a.t;
}
function lab(k) {
  const l = LABS.find(x => x[0] === k);
  main.innerHTML = topo(l[1], l[2], ['Laboratórios', 'laboratorios'], '') + `<div class="wrap"><div class="lab"></div><p style="padding-bottom:70px">Atividades relacionadas: ${ATV.filter(a => a.lab === k).map(a => `<a href="#atividade-${a.n}">${a.n}. ${a.t}</a>`).join(', ')}</p></div>`;
  L[k]($('.lab'));
  document.title = l[1];
}
function marcar(h) { for (const a of document.querySelectorAll('.bar nav a')) a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
function rota() {
  const h = location.hash.slice(1), a = /^atividade-([1-9])$/.exec(h), l = /^lab-(.+)$/.exec(h), u = /^aula-(.+)$/.exec(h), t = /^tema-([0-4])$/.exec(h);
  if (h === 'conteudo' && main.innerHTML) { main.focus(); return; }
  if (a) atividade(+a[1]);
  else if (l && Object.hasOwn(L, l[1])) lab(l[1]);
  else if (u && AULAS.some(x => x.id === u[1])) aula(u[1]);
  else {
    if (!$('.hero')) inicio();
    document.title = 'Cálculo Numérico, José Luiz Ferreira';
    if (t) inicio.tema(+t[1]);
    const alvo = t ? 'aulas' : ['aulas', 'atividades', 'laboratorios'].includes(h) ? h : '';
    alvo ? document.getElementById(alvo).scrollIntoView() : scrollTo(0, 0);
    marcar(alvo || 'inicio');
    return;
  }
  scrollTo({ top: 0, behavior: 'instant' });
  marcar(l ? 'laboratorios' : u ? 'aulas' : 'atividades');
}
// ---- busca
const INDICE = [...AULAS.map(a => ['aula', a.t, `#aula-${a.id}`, 'Aula', a.r + ' ' + a.tema]), ...ATV.map(a => ['atividade', a.t, `#atividade-${a.n}`, 'Atividade ' + a.n, a.r + ' ' + a.tema]), ...LABS.map(l => ['lab', l[1], `#lab-${l[0]}`, 'Laboratório', l[2]])];
const limpo = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const buscar = () => {
  const q = limpo($('#bq').value.trim()), r = $('#br');
  if (!q) { r.hidden = true; return; }
  const x = INDICE.filter(i => limpo(i[1] + ' ' + i[4]).includes(q));
  r.innerHTML = x.length ? x.map(i => `<a href="${i[2]}">${i[1]} <small>${i[3]}</small></a>`).join('') : '<p>Nenhum resultado. Tente "Gauss" ou "erro".</p>';
  r.hidden = false;
};
$('#bq').oninput = $('#bq').onfocus = buscar;
$('.busca').onsubmit = e => { e.preventDefault(); const a = $('#br a'); if (a && !$('#br').hidden) { location.hash = a.getAttribute('href'); $('#br').hidden = true; } };
document.addEventListener('click', e => { if (!e.target.closest('.busca') || e.target.closest('#br a')) $('#br').hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#br').hidden = true; });
$('#fass').innerHTML = ['Erros', 'Raízes', 'Sistemas lineares', 'Interpolação', 'Integração'].map((t, i) => `<li><a href="#tema-${i}">${t}</a></li>`).join('');
// ---- movimento: nada fica escondido; o elemento se move quando entra na tela
const visto = new WeakSet();
const obs = new IntersectionObserver(l => {
  let i = 0;
  for (const x of l) if (x.isIntersecting) {
    obs.unobserve(x.target);
    if (semMovimento.matches || document.visibilityState !== 'visible') continue;
    const lado = x.target.matches('.hero .txt > *') ? 'translateX(-36px)' : 'translateY(34px)';
    x.target.animate([{ opacity: 0.3, transform: lado }, { opacity: 1, transform: 'none' }], { duration: 650, delay: Math.min(i++ * 80, 480), easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  }
}, { threshold: 0.08 });
const ALVOS = '.hero .txt > *, .sec h2, .trilho, .card, .topo h1, .topo p, .folha > figure, .folha > h2, .folha > .figs > figure, .lat > div, .lab';
const observar = () => { for (const e of main.querySelectorAll(ALVOS)) if (!visto.has(e)) { visto.add(e); obs.observe(e); } };
new MutationObserver(observar).observe(main, { childList: true, subtree: true });
// barra de leitura e volta ao topo
const barra = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'lido' }));
const subir = document.body.appendChild(Object.assign(document.createElement('button'), { className: 'subir', type: 'button', textContent: '↑' }));
subir.setAttribute('aria-label', 'Voltar ao topo');
subir.onclick = () => scrollTo({ top: 0, behavior: semMovimento.matches ? 'instant' : 'smooth' });
const rolar = () => { const h = document.documentElement.scrollHeight - innerHeight; barra.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; subir.classList.toggle('on', scrollY > 500); };
addEventListener('scroll', rolar, { passive: true });
// capas animadas nos cartões
const capaGif = (e, on) => { const i = e.target.closest && e.target.closest('.card')?.querySelector('img[data-gif]'); if (i && (on || !i.closest('.card').contains(e.relatedTarget))) { const u = on ? i.dataset.gif : i.dataset.capa; if (i.getAttribute('src') !== u) i.src = u; } };
for (const [v, on] of [['mouseover', 1], ['focusin', 1], ['mouseout', 0], ['focusout', 0]]) main.addEventListener(v, e => capaGif(e, on));
addEventListener('hashchange', () => { rota(); rolar(); });
rota();
observar();
