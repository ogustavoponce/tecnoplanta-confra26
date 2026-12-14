(function () {
  const $ = id => document.getElementById(id);
  const CHAVE_VOTOU = 'mda_votou_' + CONFIG.ANO;
  let perguntas = [];
  const escolhas = {};

  document.querySelectorAll('.ano').forEach(e => (e.textContent = CONFIG.ANO));

  const TELAS = ['tela-carregando', 'formulario', 'tela-obrigado', 'tela-encerrada'];
  function mostrar(id) {
    TELAS.forEach(t => ($(t).hidden = t !== id));
    window.scrollTo(0, 0);
  }

  let rodada = '';
  carregar();

  async function carregar() {
    try {
      const r = await API.chamar('formulario');
      document.title = r.titulo;
      $('titulo-form').textContent = r.titulo;
      $('descricao-form').textContent = r.descricao;
      rodada = String(r.rodada);
      let jaVotou = false;
      try { jaVotou = localStorage.getItem(CHAVE_VOTOU) === rodada; } catch (_) {}
      if (jaVotou) { mostrar('tela-obrigado'); return; }
      if (!r.aberta) { mostrar('tela-encerrada'); return; }
      perguntas = r.perguntas;
      montar();
      mostrar('formulario');
    } catch (err) {
      $('msg-carregando').textContent = err.message;
      $('msg-carregando').className = 'erro-grande';
    }
  }

  function montar() {
    $('lista-perguntas').replaceChildren(...perguntas.map((p, i) => {
      const bloco = el('fieldset', { class: 'pergunta', id: 'p' + i },
        el('legend', { class: 'enunciado' }, (i + 1) + '. ' + p.titulo + ' ', el('span', { class: 'obrigatorio' }, '*')),
        el('div', { class: 'opcoes' + (p.opcoes.length > 8 ? ' muitas' : '') }, p.opcoes.map(nome =>
          el('label', { class: 'opcao' },
            el('input', { type: 'radio', name: 'p' + i, value: nome,
              onchange: () => { escolhas[p.id] = nome; bloco.classList.remove('com-erro'); } }),
            el('span', {}, nome)))),
        el('p', { class: 'erro' }, 'Escolha uma opção.'));
      return bloco;
    }));
  }

  // ----- código -----
  const codigo = () => $('codigo').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  $('codigo').addEventListener('input', e => {
    e.target.value = formatarCodigo(codigo().slice(0, 6));
    $('bloco-codigo').classList.remove('com-erro');
  });
  $('codigo').addEventListener('blur', async () => {
    if (codigo().length !== 6) return;
    try { await API.chamar('validar', { codigo: codigo() }); }
    catch (err) { erroCodigo(err.message); }
  });
  function erroCodigo(msg) {
    $('erro-codigo').textContent = msg;
    $('bloco-codigo').classList.add('com-erro');
  }

  // ----- envio -----
  $('formulario').addEventListener('submit', async e => {
    e.preventDefault();
    $('erro-envio').textContent = '';
    let primeiro = null;

    if (codigo().length !== 6) { erroCodigo('Digite o código de 6 caracteres.'); primeiro = $('bloco-codigo'); }
    perguntas.forEach((p, i) => {
      if (!escolhas[p.id]) { $('p' + i).classList.add('com-erro'); primeiro = primeiro || $('p' + i); }
    });
    if (primeiro) {
      $('erro-envio').textContent = 'Faltam respostas. Confira as perguntas marcadas.';
      primeiro.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!confirm('Enviar seus votos? Depois não dá para alterar.')) return;

    const btn = $('btn-enviar');
    btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      await API.chamar('votar', { codigo: codigo(), votos: escolhas });
      try { localStorage.setItem(CHAVE_VOTOU, rodada); } catch (_) {}
      mostrar('tela-obrigado');
    } catch (err) {
      if (/código/i.test(err.message)) {
        erroCodigo(err.message);
        $('bloco-codigo').scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        $('erro-envio').textContent = err.message;
      }
    } finally {
      btn.disabled = false; btn.textContent = 'Enviar';
    }
  });
})();
