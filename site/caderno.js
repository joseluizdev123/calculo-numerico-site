// Leitor de cadernos: busca o .ipynb no repositório de origem e mostra texto, código e saídas
const Caderno = (() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/';
  const LIBS = [['marked@12.0.2/marked.min.js', 'sha384-/TQbtLCAerC3jgaim+N78RZSDYV7ryeoBCVqTuzRrFec2akfBkHS7ACQ3PQhvMVi'], ['dompurify@3.1.6/dist/purify.min.js', 'sha384-+VfUPEb0PdtChMwmBcBmykRMDd+v6D/oFmB3rZM/puCMDYcIvF968OimRh4KQY9a'], ['katex@0.16.11/dist/katex.min.js', 'sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg']];
  let pronto;
  const cache = new Map();
  const el = (t, o) => new Promise((ok, erro) => { const e = Object.assign(document.createElement(t), { crossOrigin: 'anonymous', ...o, onload: ok, onerror: () => erro(Error('biblioteca')) }); document.head.append(e); });
  const libs = () => (pronto ??= (async () => {
    el('link', { rel: 'stylesheet', href: CDN + 'katex@0.16.11/dist/katex.min.css', integrity: 'sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+' }).catch(() => {});
    await Promise.all(LIBS.map(([u, i]) => el('script', { src: CDN + u, integrity: i })));
  })().catch(e => { pronto = null; throw e; }));
  const ler = f => { if (!cache.has(f)) cache.set(f, fetch('https://raw.githubusercontent.com/rjlobosco/unifesp/main/' + f).then(r => { if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }).catch(e => { cache.delete(f); throw e; })); return cache.get(f); };
  const txt = s => (Array.isArray(s) ? s.join('') : s || '');
  // o HTML do caderno é limpo antes de entrar na página
  const limpar = h => DOMPurify.sanitize(h, { FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'iframe', 'object', 'embed', 'audio', 'video', 'link', 'meta'], FORBID_ATTR: ['id', 'name', 'class', 'style', 'srcset'], ALLOW_DATA_ATTR: false });
  function markdown(s) {
    const f = [], guardar = (t, bloco) => { f.push([t, bloco]); return `${f.length - 1}`; }, cod = [];
    s = s.replace(/(^|\n)(```[\s\S]*?\n```|~~~[\s\S]*?\n~~~)|(`[^`\n]+`)/g, m => { cod.push(m); return `${cod.length - 1}`; });
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => guardar(t, true)).replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => guardar(t, true)).replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => guardar(t, false))
      .replace(/(^|[^\\$])\$(?!\s)((?:\\.|[^$\\\n]|\n(?!\n))+?)\$(?!\d)/g, (_, a, t) => a + guardar(t, false));
    s = s.replace(/^( {0,3}#{2,6})(?=[^#\s])/gm, '$1 '); // aceita títulos sem espaço, como o Colab
    s = s.replace(/(\d+)/g, (_, i) => cod[i]);
    const h = limpar(marked.parse(s, { gfm: true }));
    return h.replace(/(\d+)/g, (_, i) => { const [t, b] = f[i]; try { return katex.renderToString(t.trim(), { displayMode: b, throwOnError: false, strict: 'ignore' }); } catch { return esc(t); } });
  }
  function saida(o) {
    if (o.output_type === 'stream') return `<pre>${esc(txt(o.text))}</pre>`;
    if (o.output_type === 'error') return `<pre class="er">${esc((o.ename || 'Erro') + ': ' + txt(o.evalue))}</pre>`;
    const d = o.data || {};
    for (const t of ['image/png', 'image/jpeg', 'image/gif']) if (d[t]) return `<img src="data:${t};base64,${txt(d[t]).replace(/[^A-Za-z0-9+/=]/g, '')}" alt="Figura gerada pelo código" loading="lazy">`;
    if (d['text/html'] && /<table/i.test(txt(d['text/html']))) return `<div class="scroll">${limpar(txt(d['text/html']))}</div>`;
    return d['text/plain'] ? `<pre>${esc(txt(d['text/plain']))}</pre>` : '';
  }
  async function mostrar(alvo, indice, f, vivo) {
    alvo.innerHTML = '<p class="nota" role="status">Carregando o caderno...</p>'; indice.innerHTML = '';
    try {
      const [n] = await Promise.all([ler(f), libs()]);
      if (!vivo()) return;
      alvo.innerHTML = n.cells.map(c => {
        const s = txt(c.source);
        if (c.cell_type === 'markdown') return /colab-badge\.svg/.test(s) && s.length < 500 ? '' : `<div class="md">${markdown(s)}</div>`;
        if (c.cell_type !== 'code') return '';
        const out = s.trim() ? (c.outputs || []).map(saida).join('') : '';
        return s.trim() || out ? `<div class="cel">${s.trim() ? `<pre class="in"><code>${py(s)}</code></pre>` : ''}${out ? `<div class="out">${out}</div>` : ''}</div>` : '';
      }).join('');
      for (const a of alvo.querySelectorAll('a')) { const h = a.getAttribute('href') || ''; if (/^https?:/.test(h)) { a.target = '_blank'; a.rel = 'noopener'; } else a.removeAttribute('href'); }
      for (const t of alvo.querySelectorAll('.md table')) { const d = document.createElement('div'); d.className = 'scroll'; t.replaceWith(d); d.append(t); }
      // os títulos do caderno ficam abaixo do título da página
      for (const h of alvo.querySelectorAll('.md h1,.md h2,.md h3,.md h4,.md h5')) {
        const k = Math.min(6, +h.tagName[1] + 1), x = document.createElement('h' + k);
        x.append(...h.childNodes); h.replaceWith(x);
        if (k === 3 || k === 2) { const b = document.createElement('button'); b.type = 'button'; b.append(...[...x.childNodes].map(z => z.cloneNode(true))); b.onclick = () => x.scrollIntoView(); const li = document.createElement('li'); li.append(b); indice.append(li); }
      }
    } catch {
      if (vivo()) alvo.innerHTML = `<p class="aviso">Não foi possível carregar o caderno agora. Confira a internet ou <a href="${AULA + f}">abra no GitHub</a>.</p>`;
    }
  }
  return { mostrar };
})();
