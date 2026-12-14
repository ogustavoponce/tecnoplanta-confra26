(function () {
  const $ = id => document.getElementById(id);
  const CHAVE = 'mda_painel_login';
  let login = { usuario: '', senha: '' };
  let dados = null;
  let timer = null;

  document.querySelectorAll('.titulo-site').forEach(e => (e.textContent = CONFIG.TITULO + ' ' + CONFIG.ANO));
  document.querySelectorAll('.ano').forEach(e => (e.textContent = CONFIG.ANO));

  try { login = JSON.parse(sessionStorage.getItem(CHAVE)) || login; } catch (_) {}
  if (login.usuario && login.senha) entrar(true);

  $('form-login').addEventListener('submit', e => {
    e.preventDefault();
    login = { usuario: $('usuario').value.trim(), senha: $('senha').value };
    if (!login.usuario || !login.senha) { $('erro-login').textContent = 'Preencha usuário e senha.'; return; }
    entrar(false);
  });

  async function entrar(silencioso) {
    const btn = $('btn-entrar');
    btn.disabled = true; btn.textContent = 'Entrando…';
    $('erro-login').textContent = '';
    try {
      dados = await API.chamar('resultados', login);
      try { sessionStorage.setItem(CHAVE, JSON.stringify(login)); } catch (_) {}
      $('tela-login').hidden = true;
      $('tela-painel').hidden = false;
      render();
      clearInterval(timer);
      timer = setInterval(atualizar, 30000);
    } catch (err) {
      if (!silencioso) $('erro-login').textContent = err.message;
      try { sessionStorage.removeItem(CHAVE); } catch (_) {}
    } finally {
      btn.disabled = false; btn.textContent = 'Entrar';
    }
  }

  $('btn-sair').addEventListener('click', () => {
    try { sessionStorage.removeItem(CHAVE); } catch (_) {}
    clearInterval(timer);
    location.reload();
  });

  async function atualizar() {
    const btn = $('btn-atualizar');
    btn.disabled = true;
    try { dados = await API.chamar('resultados', login); render(); }
    catch (err) { $('hora-atualizacao').textContent = err.message; }
    finally { btn.disabled = false; }
  }
  $('btn-atualizar').addEventListener('click', atualizar);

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
    const livres = dados.codigosTotal - dados.votos;
    $('st-votos').textContent = dados.votos;
    $('st-codigos').textContent = dados.codigosTotal;
    $('st-part').textContent = dados.codigosTotal ? Math.round((dados.votos / dados.codigosTotal) * 100) + '%' : '–';
    $('st-status').textContent = dados.aberta ? 'Aberta' : 'Encerrada';
    $('btn-status').textContent = dados.aberta ? 'encerrar' : 'reabrir';
    $('info-codigos').textContent = dados.codigosTotal
      ? dados.codigosTotal + ' códigos gerados · ' + dados.votos + ' usados · ' + livres + ' livres'
      : 'Nenhum código ainda. Escolha a quantidade (um por pessoa) e clique em Gerar códigos.';
    $('hora-atualizacao').textContent = 'Atualizado às ' +
      new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · atualiza sozinho a cada 30 s';

    $('aviso-categorias').hidden = !CATEGORIAS_SEM_OPCOES.length;
    $('aviso-categorias').textContent = 'Fora da votação por falta de nomes: ' +
      CATEGORIAS_SEM_OPCOES.map(c => '"' + c.titulo + '"').join(', ') + '. Preencha em js/categorias.js.';

    $('grade-resultados').replaceChildren(...apurar().map((r, i) =>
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
    try { await API.chamar(acao, login); await atualizar(); }
    catch (err) { alert(err.message); }
  });

  // ----- gerar códigos -----
  $('form-codigos').addEventListener('submit', async e => {
    e.preventDefault();
    const qtd = parseInt($('qtd-codigos').value, 10);
    if (!qtd || qtd < 1 || qtd > 200) { alert('Escolha uma quantidade entre 1 e 200.'); return; }
    const jaTem = dados.codigosTotal ? ' Você já tem ' + dados.codigosTotal + '; os novos são somados.' : '';
    if (!confirm('Gerar ' + qtd + ' códigos?' + jaTem)) return;
    const btn = $('btn-gerar');
    btn.disabled = true; btn.textContent = 'Gerando…';
    try { await API.chamar('gerarCodigos', { ...login, qtd }); await atualizar(); }
    catch (err) { alert(err.message); }
    finally { btn.disabled = false; btn.textContent = 'Gerar códigos'; }
  });

  // ----- imprimir códigos -----
  $('btn-codigos').addEventListener('click', async () => {
    try {
      const r = await API.chamar('codigos', login);
      const livres = r.codigos.filter(c => !c.usado);
      if (!livres.length) { alert('Não há códigos livres. Gere os códigos primeiro.'); return; }
      const link = location.href.replace(/painel\.html.*$/, '');
      $('folha-codigos').replaceChildren(
        el('p', { class: 'cod-instrucao' }, 'Recorte, dobre e deixe cada pessoa sortear o seu papel. Assim ninguém sabe qual código é de quem.'),
        el('div', { class: 'cod-grade' }, livres.map(c =>
          el('div', { class: 'cod-papel' },
            el('div', { class: 'cod-tit' }, CONFIG.TITULO + ' ' + CONFIG.ANO),
            el('div', { class: 'cod-cod' }, formatarCodigo(c.codigo)),
            el('div', { class: 'cod-url' }, link)))));
      imprimir('imprimindo-codigos');
    } catch (err) { alert(err.message); }
  });

  // ----- PDF do resultado -----
  $('btn-pdf').addEventListener('click', async () => {
    await atualizar();
    const res = apurar();
    const agora = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    $('relatorio').replaceChildren(
      el('section', { class: 'rel-capa' },
        el('h1', {}, CONFIG.TITULO + ' ' + CONFIG.ANO),
        el('p', { class: 'rel-sub' }, dados.votos + ' votos · apurado em ' + agora),
        el('h2', {}, 'Vencedores'),
        el('table', { class: 'rel-vencedores' },
          el('tbody', {}, res.map((r, i) =>
            el('tr', {},
              el('td', { class: 'rel-num' }, String(i + 1)),
              el('td', {}, r.titulo),
              el('td', { class: 'rel-nome' }, r.vencedores.length ? r.vencedores.join(' e ') : '—'),
              el('td', { class: 'rel-votos' }, r.max ? r.max + (r.max === 1 ? ' voto' : ' votos') : ''))))),
        el('p', { class: 'rel-rodape' }, '© ' + CONFIG.ANO + ' Gustavo Ponce · Tecnoplanta Florestal')),
      el('section', { class: 'rel-detalhe' },
        el('h2', {}, 'Ranking completo'),
        el('div', { class: 'rel-grade' }, res.map((r, i) =>
          el('div', { class: 'rel-bloco' },
            el('h3', {}, (i + 1) + '. ' + r.titulo),
            el('ol', {}, r.ranking.map(([nome, n]) => {
              const pct = r.total ? Math.round((n / r.total) * 100) : 0;
              return el('li', { class: n > 0 && n === r.max ? 'lider' : '' },
                el('span', {}, nome),
                el('span', { class: 'rel-li-barra' }, el('i', { style: 'width:' + pct + '%' })),
                el('span', { class: 'rel-li-n' }, n + ' (' + pct + '%)'));
            })))))));
    imprimir('imprimindo-relatorio');
  });

  function imprimir(classe) {
    document.body.classList.add(classe);
    const limpar = () => { document.body.classList.remove(classe); window.removeEventListener('afterprint', limpar); };
    window.addEventListener('afterprint', limpar);
    setTimeout(() => window.print(), 100);
  }
})();
