(function () {
  const $ = id => document.getElementById(id);
  const CHAVE_SENHA = 'mda_painel_senha';
  let senha = '';
  let dados = null;
  let timer = null;

  document.querySelectorAll('.titulo-site').forEach(e => (e.textContent = CONFIG.TITULO + ' ' + CONFIG.ANO));
  if (API.demo) $('aviso-demo').hidden = false;

  try { senha = sessionStorage.getItem(CHAVE_SENHA) || ''; } catch (_) {}
  if (senha) entrar(true);

  $('form-login').addEventListener('submit', e => {
    e.preventDefault();
    senha = $('senha').value;
    entrar(false);
  });

  async function entrar(silencioso) {
    const btn = $('btn-entrar');
    btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      dados = await API.chamar('resultados', { senha });
      try { sessionStorage.setItem(CHAVE_SENHA, senha); } catch (_) {}
      $('tela-login').hidden = true;
      $('tela-painel').hidden = false;
      render();
      clearInterval(timer);
      timer = setInterval(atualizar, 30000);
    } catch (err) {
      if (!silencioso) $('erro-login').textContent = err.message;
      try { sessionStorage.removeItem(CHAVE_SENHA); } catch (_) {}
    } finally {
      btn.disabled = false; btn.textContent = 'Entrar';
    }
  }

  async function atualizar() {
    const btn = $('btn-atualizar');
    btn.disabled = true;
    try { dados = await API.chamar('resultados', { senha }); render(); }
    catch (err) { $('hora-atualizacao').textContent = err.message; }
    finally { btn.disabled = false; }
  }

  // ----- cálculo -----
  function apurar() {
    return CATEGORIAS.map(cat => {
      const cont = (dados.contagem && dados.contagem[cat.titulo]) || {};
      const nomes = [...new Set([...cat.opcoes, ...Object.keys(cont)])];
      const ranking = nomes.map(n => [n, cont[n] || 0]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const total = ranking.reduce((s, r) => s + r[1], 0);
      const max = ranking.length ? ranking[0][1] : 0;
      const vencedores = max > 0 ? ranking.filter(r => r[1] === max).map(r => r[0]) : [];
      return { ...cat, ranking, total, max, vencedores };
    });
  }

  // ----- tela -----
  function render() {
    $('st-votos').textContent = dados.votos;
    $('st-codigos').textContent = dados.codigosTotal;
    $('st-part').textContent = dados.codigosTotal ? Math.round((dados.votos / dados.codigosTotal) * 100) + '%' : '–';
    $('st-status').textContent = dados.aberta ? 'Aberta' : 'Encerrada';
    $('btn-status').textContent = dados.aberta ? 'encerrar' : 'reabrir';
    $('hora-atualizacao').textContent = 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · atualiza sozinho a cada 30 s';

    if (CATEGORIAS_SEM_OPCOES.length) {
      $('aviso-categorias').hidden = false;
      $('aviso-categorias').textContent = 'Fora da votação por falta de nomes: ' +
        CATEGORIAS_SEM_OPCOES.map(c => '"' + c.titulo + '"').join(', ') + '. Preencha em js/categorias.js.';
    }

    const grade = $('grade-resultados');
    grade.replaceChildren(...apurar().map((r, i) =>
      el('article', { class: 'res-card' },
        el('h3', {}, (i + 1) + '. ' + r.titulo),
        el('p', { class: 'res-vencedor' + (r.vencedores.length ? '' : ' vazio') },
          r.vencedores.length ? r.vencedores.join(' e ') : 'Sem votos ainda'),
        el('ol', { class: 'res-lista' }, r.ranking.map(([nome, n]) => {
          const pct = r.total ? Math.round((n / r.total) * 100) : 0;
          return el('li', { class: n > 0 && n === r.max ? 'lider' : '' },
            el('div', { class: 'res-linha' }, el('span', {}, nome), el('span', { class: 'res-n' }, n + ' · ' + pct + '%')),
            el('div', { class: 'res-trilho' }, el('div', { class: 'res-barra', style: 'width:' + pct + '%' })));
        })))));
  }

  // ----- abrir / encerrar -----
  $('btn-status').addEventListener('click', async () => {
    const acao = dados.aberta ? 'encerrar' : 'abrir';
    const msg = dados.aberta ? 'Encerrar a votação? Ninguém mais vai conseguir votar.' : 'Reabrir a votação?';
    if (!confirm(msg)) return;
    try { await API.chamar(acao, { senha }); await atualizar(); }
    catch (err) { alert(err.message); }
  });

  $('btn-atualizar').addEventListener('click', atualizar);

  // ----- PDF do resultado -----
  $('btn-pdf').addEventListener('click', async () => {
    await atualizar();
    const res = apurar();
    const agora = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    const rel = $('relatorio');
    rel.replaceChildren(
      el('section', { class: 'rel-capa' },
        el('h1', {}, CONFIG.TITULO + ' ' + CONFIG.ANO),
        el('p', { class: 'rel-sub' }, dados.votos + ' votos · apurado em ' + agora),
        el('h2', {}, 'Os vencedores'),
        el('table', { class: 'rel-vencedores' },
          el('tbody', {}, res.map((r, i) =>
            el('tr', {},
              el('td', { class: 'rel-num' }, String(i + 1)),
              el('td', {}, r.titulo),
              el('td', { class: 'rel-nome' }, r.vencedores.length ? r.vencedores.join(' e ') : '—'),
              el('td', { class: 'rel-votos' }, r.max ? r.max + (r.max === 1 ? ' voto' : ' votos') : '')))))),
      el('section', { class: 'rel-detalhe' },
        el('h2', {}, 'Ranking completo'),
        el('div', { class: 'rel-grade' }, res.map((r, i) =>
          el('div', { class: 'rel-bloco' },
            el('h3', {}, (i + 1) + '. ' + r.titulo),
            el('ol', {}, r.ranking.map(([nome, n]) => {
              const pct = r.total ? Math.round((n / r.total) * 100) : 0;
              return el('li', { class: n > 0 && n === r.max ? 'lider' : '' },
                el('span', { class: 'rel-li-nome' }, nome),
                el('span', { class: 'rel-li-barra' }, el('i', { style: 'width:' + pct + '%' })),
                el('span', { class: 'rel-li-n' }, n + ' (' + pct + '%)'));
            })))))));
    imprimir('imprimindo-relatorio');
  });

  // ----- folha de códigos para recortar -----
  $('btn-codigos').addEventListener('click', async () => {
    try {
      const r = await API.chamar('codigos', { senha });
      const livres = r.codigos.filter(c => !c.usado);
      $('folha-codigos').replaceChildren(
        el('p', { class: 'cod-instrucao' }, 'Recorte, dobre e deixe cada pessoa SORTEAR o seu papelzinho — assim ninguém sabe qual código é de quem.'),
        el('div', { class: 'cod-grade' }, livres.map(c =>
          el('div', { class: 'cod-papel' },
            el('div', { class: 'cod-tit' }, CONFIG.TITULO + ' ' + CONFIG.ANO),
            el('div', { class: 'cod-cod' }, formatarCodigo(c.codigo)),
            el('div', { class: 'cod-url' }, 'Vote em: ' + location.href.replace(/painel\.html.*$/, ''))))));
      if (!livres.length) { alert('Não há códigos livres. Rode "configurar" de novo no Apps Script para gerar mais.'); return; }
      imprimir('imprimindo-codigos');
    } catch (err) { alert(err.message); }
  });

  function imprimir(classe) {
    document.body.classList.add(classe);
    const limpar = () => { document.body.classList.remove(classe); window.removeEventListener('afterprint', limpar); };
    window.addEventListener('afterprint', limpar);
    setTimeout(() => window.print(), 100);
  }
})();
