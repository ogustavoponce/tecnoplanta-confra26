(function () {
  const $ = id => document.getElementById(id);
  const CHAVE = 'mda_painel_login';
  let login = { usuario: '', senha: '' };
  let dados = null;
  let timer = null;
  let rascunho = null;      // perguntas sendo editadas
  let alterado = false;

  document.querySelectorAll('.ano').forEach(e => (e.textContent = CONFIG.ANO));

  /* ================= login ================= */
  $('bloco-conexao').hidden = API.conectado();
  try { login = JSON.parse(sessionStorage.getItem(CHAVE)) || login; } catch (_) {}
  if (login.usuario && login.senha && API.conectado()) entrar(true);

  $('form-login').addEventListener('submit', e => {
    e.preventDefault();
    login = { usuario: $('usuario').value.trim(), senha: $('senha').value };
    if (!login.usuario || !login.senha) { $('erro-login').textContent = 'Preencha usuário e senha.'; return; }
    if (!API.conectado()) {
      try { API.conectar($('token').value, $('repo').value); }
      catch (err) { $('erro-login').textContent = err.message; return; }
    }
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
      carregarRascunho();
      preencherLinks();
      clearInterval(timer);
      timer = setInterval(() => { if (abaAtual === 'resultados') atualizar(); }, 30000);
    } catch (err) {
      if (!silencioso) $('erro-login').textContent = err.message;
      if (/chave|Repositório|permissão/i.test(err.message)) { API.desconectar(); $('bloco-conexao').hidden = false; }
      try { sessionStorage.removeItem(CHAVE); } catch (_) {}
    } finally {
      btn.disabled = false; btn.textContent = 'Entrar';
    }
  }

  $('btn-sair').addEventListener('click', () => {
    if (alterado && !confirm('Há alterações nas perguntas que não foram salvas. Sair mesmo assim?')) return;
    alterado = false;
    try { sessionStorage.removeItem(CHAVE); } catch (_) {}
    location.reload();
  });

  window.addEventListener('beforeunload', e => { if (alterado) { e.preventDefault(); e.returnValue = ''; } });

  /* ================= abas ================= */
  let abaAtual = 'resultados';
  document.querySelectorAll('.abas button').forEach(b => b.addEventListener('click', () => {
    abaAtual = b.dataset.aba;
    document.querySelectorAll('.abas button').forEach(x => x.classList.toggle('ativa', x === b));
    document.querySelectorAll('.aba').forEach(s => (s.hidden = s.id !== 'aba-' + abaAtual));
    if (abaAtual === 'resultados') atualizar();
    if (abaAtual === 'codigos') { atualizar(); carregarCodigos(); }
  }));

  async function atualizar() {
    try { dados = await API.chamar('resultados', login); render(); }
    catch (err) { $('hora-atualizacao').textContent = err.message; }
  }
  $('btn-atualizar').addEventListener('click', atualizar);

  /* ================= resultados ================= */
  const visiveis = () => dados.perguntas.filter(p => p.opcoes.length >= 2);

  function apurar() {
    return visiveis().map(p => {
      const cont = dados.contagem[p.id] || {};
      const nomes = [...new Set([...p.opcoes, ...Object.keys(cont)])];
      const ranking = nomes.map(n => [n, cont[n] || 0]).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const total = ranking.reduce((s, r) => s + r[1], 0);
      const max = ranking.length ? ranking[0][1] : 0;
      const vencedores = max > 0 ? ranking.filter(r => r[1] === max).map(r => r[0]) : [];
      return { ...p, ranking, total, max, vencedores };
    });
  }

  function render() {
    $('titulo-painel').textContent = dados.titulo;
    const livres = dados.codigosTotal - dados.votos;
    $('st-votos').textContent = dados.votos;
    $('st-codigos').textContent = dados.codigosTotal;
    $('st-part').textContent = dados.codigosTotal ? Math.round((dados.votos / dados.codigosTotal) * 100) + '%' : '–';
    $('st-status').textContent = dados.aberta ? 'Aberta' : 'Encerrada';
    $('btn-status').textContent = dados.aberta ? 'encerrar' : 'reabrir';
    $('cfg-status').textContent = dados.aberta ? 'aberta' : 'encerrada';
    $('cfg-btn-status').textContent = dados.aberta ? 'Encerrar votação' : 'Reabrir votação';
    $('info-codigos').textContent = dados.codigosTotal
      ? dados.codigosTotal + ' códigos · ' + dados.votos + ' usados · ' + livres + ' livres'
      : 'Nenhum código ainda.';
    $('hora-atualizacao').textContent = 'Atualizado às ' +
      new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · atualiza sozinho a cada 30 s';

    const semOpcoes = dados.perguntas.filter(p => p.opcoes.length < 2);
    $('aviso-sem-opcoes').hidden = !semOpcoes.length;
    $('aviso-sem-opcoes').textContent = 'Fora do formulário por ter menos de 2 alternativas: ' +
      semOpcoes.map(p => '"' + p.titulo + '"').join(', ') + '. Ajuste na aba Perguntas.';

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

  async function alternarStatus() {
    const acao = dados.aberta ? 'encerrar' : 'abrir';
    const msg = dados.aberta ? 'Encerrar a votação? Ninguém mais vai conseguir votar.' : 'Reabrir a votação?';
    if (!confirm(msg)) return;
    try { await API.chamar(acao, login); await atualizar(); }
    catch (err) { alert(err.message); }
  }
  $('btn-status').addEventListener('click', alternarStatus);
  $('cfg-btn-status').addEventListener('click', alternarStatus);

  /* ================= editor de perguntas ================= */
  function carregarRascunho() {
    rascunho = dados.perguntas.map(p => ({ id: p.id, titulo: p.titulo, texto: p.opcoes.join('\n') }));
    $('ed-titulo').value = dados.titulo;
    $('ed-descricao').value = dados.descricao;
    marcar(false);
    renderEditor();
  }

  function marcar(v) {
    alterado = v;
    $('ed-status').textContent = v ? 'Alterações não salvas' : 'Nenhuma alteração';
    $('ed-status').classList.toggle('pendente', v);
  }

  $('ed-titulo').addEventListener('input', () => marcar(true));
  $('ed-descricao').addEventListener('input', () => marcar(true));

  const contarOpcoes = t => t.split('\n').map(s => s.trim()).filter(Boolean).length;

  function renderEditor() {
    $('aviso-editar').hidden = !dados.votos;
    $('aviso-editar').textContent = 'Já existem ' + dados.votos + ' votos. Mudar perguntas ou alternativas agora pode deixar o resultado confuso. ' +
      'Se for mudar muito, apague as respostas em Configurações.';

    $('ed-lista').replaceChildren(...rascunho.map((p, i) => {
      const aviso = el('p', { class: 'ed-aviso' }, 'Precisa de pelo menos 2 alternativas para aparecer no formulário.');
      aviso.hidden = contarOpcoes(p.texto) >= 2;
      const contador = el('span', { class: 'ed-contador' }, contarOpcoes(p.texto) + ' alternativas');
      return el('div', { class: 'ed-item' },
        el('div', { class: 'ed-item-topo' },
          el('span', { class: 'ed-num' }, String(i + 1)),
          el('input', { class: 'campo', value: p.titulo, placeholder: 'Escreva a pergunta', maxlength: '200',
            'aria-label': 'Pergunta ' + (i + 1),
            oninput: e => { p.titulo = e.target.value; marcar(true); } }),
          el('div', { class: 'ed-botoes' },
            el('button', { type: 'button', class: 'icone', title: 'Subir', 'aria-label': 'Subir', disabled: i === 0,
              onclick: () => mover(i, -1) }, '↑'),
            el('button', { type: 'button', class: 'icone', title: 'Descer', 'aria-label': 'Descer', disabled: i === rascunho.length - 1,
              onclick: () => mover(i, 1) }, '↓'),
            el('button', { type: 'button', class: 'icone perigo-texto', title: 'Remover', 'aria-label': 'Remover pergunta',
              onclick: () => remover(i) }, '✕'))),
        el('label', { class: 'ed-rotulo' }, 'Alternativas — uma por linha ', contador),
        el('textarea', { class: 'campo', rows: String(Math.min(Math.max(contarOpcoes(p.texto), 3), 10)),
          placeholder: 'Nome 1\nNome 2\nNome 3',
          oninput: e => {
            p.texto = e.target.value; marcar(true);
            const n = contarOpcoes(p.texto);
            contador.textContent = n + (n === 1 ? ' alternativa' : ' alternativas');
            aviso.hidden = n >= 2;
          } }, p.texto),
        aviso);
    }));
  }

  function mover(i, d) {
    const [x] = rascunho.splice(i, 1);
    rascunho.splice(i + d, 0, x);
    marcar(true); renderEditor();
  }
  function remover(i) {
    if (!confirm('Remover a pergunta "' + (rascunho[i].titulo || 'sem título') + '"?')) return;
    rascunho.splice(i, 1);
    marcar(true); renderEditor();
  }
  $('ed-add').addEventListener('click', () => {
    rascunho.push({ id: '', titulo: '', texto: '' });
    marcar(true); renderEditor();
    const itens = document.querySelectorAll('.ed-item');
    const ultimo = itens[itens.length - 1];
    ultimo.scrollIntoView({ behavior: 'smooth', block: 'center' });
    ultimo.querySelector('input').focus();
  });

  $('ed-descartar').addEventListener('click', () => {
    if (alterado && !confirm('Descartar as alterações?')) return;
    carregarRascunho();
  });

  $('ed-salvar').addEventListener('click', async () => {
    const vazia = rascunho.findIndex(p => !p.titulo.trim());
    if (vazia >= 0) { alert('A pergunta ' + (vazia + 1) + ' está sem texto.'); return; }
    if (!rascunho.length) { alert('Deixe pelo menos uma pergunta.'); return; }
    if (dados.votos && !confirm('Já existem ' + dados.votos + ' votos. Salvar as alterações mesmo assim?')) return;

    const btn = $('ed-salvar');
    btn.disabled = true; btn.textContent = 'Salvando…';
    try {
      await API.chamar('salvarFormulario', {
        ...login,
        titulo: $('ed-titulo').value,
        descricao: $('ed-descricao').value,
        perguntas: rascunho.map(p => ({ id: p.id, titulo: p.titulo, opcoes: p.texto.split('\n') })),
      });
      await atualizar();
      carregarRascunho();
      $('ed-status').textContent = 'Salvo ✓';
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false; btn.textContent = 'Salvar alterações';
    }
  });

  /* ================= códigos ================= */
  let listaCodigos = [];
  async function carregarCodigos() {
    try {
      listaCodigos = (await API.chamar('codigos', login)).codigos;
      $('lista-codigos').replaceChildren(...(listaCodigos.length
        ? listaCodigos.map(c => el('span', { class: 'chip-codigo' + (c.usado ? ' usado' : ''), title: c.usado ? 'Usado' : 'Livre' },
            formatarCodigo(c.codigo)))
        : [el('p', { class: 'suave' }, 'Nenhum código gerado ainda.')]));
    } catch (err) { alert(err.message); }
  }

  $('form-codigos').addEventListener('submit', async e => {
    e.preventDefault();
    const qtd = parseInt($('qtd-codigos').value, 10);
    if (!qtd || qtd < 1 || qtd > 300) { alert('Escolha uma quantidade entre 1 e 300.'); return; }
    if (!confirm('Gerar ' + qtd + ' códigos novos?')) return;
    const btn = $('btn-gerar');
    btn.disabled = true; btn.textContent = 'Gerando…';
    try { await API.chamar('gerarCodigos', { ...login, qtd }); await atualizar(); await carregarCodigos(); }
    catch (err) { alert(err.message); }
    finally { btn.disabled = false; btn.textContent = 'Gerar códigos'; }
  });

  $('btn-codigos').addEventListener('click', async () => {
    await carregarCodigos();
    const livres = listaCodigos.filter(c => !c.usado);
    if (!livres.length) { alert('Não há códigos livres. Gere os códigos primeiro.'); return; }
    $('folha-codigos').replaceChildren(
      el('p', { class: 'cod-instrucao' }, 'Recorte, dobre e deixe cada pessoa sortear o seu papel. Assim ninguém sabe qual código é de quem.'),
      el('div', { class: 'cod-grade' }, livres.map(c =>
        el('div', { class: 'cod-papel' },
          el('div', { class: 'cod-tit' }, dados.titulo),
          el('div', { class: 'cod-cod' }, formatarCodigo(c.codigo)),
          el('div', { class: 'cod-url' }, 'Vote pelo link enviado no grupo')))));
    imprimir('imprimindo-codigos');
  });

  /* ================= configurações ================= */
  function preencherLinks() {
    const base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const c = API.codigoConexao();
    $('link-votacao').value = base + '#c=' + c;
    $('link-painel').value = base + 'painel.html#c=' + c;
    $('cfg-repo').textContent = API.repo();
  }
  document.querySelectorAll('[data-copiar]').forEach(b => b.addEventListener('click', async () => {
    const campo = $(b.dataset.copiar);
    try { await navigator.clipboard.writeText(campo.value); }
    catch (_) { campo.select(); document.execCommand('copy'); }
    const t = b.textContent; b.textContent = 'Copiado ✓'; setTimeout(() => (b.textContent = t), 1500);
  }));
  $('btn-desconectar').addEventListener('click', () => {
    if (!confirm('Desconectar este aparelho do GitHub? Os dados NÃO são apagados; você só vai precisar colar a chave de novo.')) return;
    API.desconectar();
    try { sessionStorage.removeItem(CHAVE); } catch (_) {}
    location.reload();
  });

  $('form-senha').addEventListener('submit', async e => {
    e.preventDefault();
    const a = $('nova-senha').value, b = $('nova-senha2').value;
    if (a.length < 6) { alert('A nova senha precisa de pelo menos 6 caracteres.'); return; }
    if (a !== b) { alert('As duas senhas não são iguais.'); return; }
    try {
      await API.chamar('trocarSenha', { ...login, novaSenha: a });
      login.senha = a;
      try { sessionStorage.setItem(CHAVE, JSON.stringify(login)); } catch (_) {}
      $('nova-senha').value = ''; $('nova-senha2').value = '';
      alert('Senha trocada. Use a nova senha no próximo login.');
    } catch (err) { alert(err.message); }
  });

  const TEXTO_PERIGO = {
    apagarRespostas: 'Apagar TODAS as respostas? Os códigos voltam a valer.',
    apagarCodigos: 'Apagar TODOS os códigos? Quem ainda não votou não vai conseguir votar até você gerar novos.',
    recomecar: 'Recomeçar do zero? Apaga todas as respostas e todos os códigos.',
    restaurarPerguntas: 'Restaurar as perguntas originais? Todas as edições nas perguntas serão perdidas.',
  };
  document.querySelectorAll('[data-perigo]').forEach(b => b.addEventListener('click', async () => {
    const acao = b.dataset.perigo;
    const resp = prompt(TEXTO_PERIGO[acao] + '\n\nIsso não pode ser desfeito. Digite APAGAR para confirmar.');
    if (resp === null) return;
    if (resp.trim().toUpperCase() !== 'APAGAR') { alert('Nada foi apagado.'); return; }
    b.disabled = true;
    try {
      await API.chamar(acao, login);
      await atualizar();
      if (acao === 'restaurarPerguntas') carregarRascunho();
      else renderEditor();
      alert('Pronto!');
    } catch (err) { alert(err.message); }
    finally { b.disabled = false; }
  }));

  /* ================= PDF do resultado ================= */
  $('btn-pdf').addEventListener('click', async () => {
    await atualizar();
    const res = apurar();
    const agora = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
    $('relatorio').replaceChildren(
      el('section', { class: 'rel-capa' },
        el('h1', {}, dados.titulo),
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
