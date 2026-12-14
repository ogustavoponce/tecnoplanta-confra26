(function () {
  const $ = id => document.getElementById(id);
  const CHAVE_VOTOU = 'mda_votou_' + CONFIG.ANO;
  const escolhas = {};

  document.querySelectorAll('.titulo-site').forEach(e => (e.textContent = CONFIG.TITULO + ' ' + CONFIG.ANO));
  document.querySelectorAll('.ano').forEach(e => (e.textContent = CONFIG.ANO));

  function mostrar(id) {
    $('formulario').hidden = true;
    $(id).hidden = false;
    window.scrollTo(0, 0);
  }

  let jaVotou = false;
  try { jaVotou = localStorage.getItem(CHAVE_VOTOU) === '1'; } catch (_) {}
  if (jaVotou) mostrar('tela-obrigado');
  API.chamar('status').then(r => { if (!r.aberta && !jaVotou) mostrar('tela-encerrada'); }).catch(() => {});

  // ----- perguntas -----
  const lista = $('lista-perguntas');
  CATEGORIAS.forEach((cat, i) => {
    const bloco = el('fieldset', { class: 'pergunta', id: 'p' + i },
      el('legend', { class: 'enunciado' }, (i + 1) + '. ' + cat.titulo + ' ', el('span', { class: 'obrigatorio' }, '*')),
      el('div', { class: 'opcoes' + (cat.opcoes.length > 8 ? ' muitas' : '') }, cat.opcoes.map(nome =>
        el('label', { class: 'opcao' },
          el('input', { type: 'radio', name: 'p' + i, value: nome,
            onchange: () => { escolhas[cat.titulo] = nome; bloco.classList.remove('com-erro'); } }),
          el('span', {}, nome)))),
      el('p', { class: 'erro' }, 'Escolha uma opção.'));
    lista.append(bloco);
  });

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
    CATEGORIAS.forEach((c, i) => {
      if (!escolhas[c.titulo]) { $('p' + i).classList.add('com-erro'); primeiro = primeiro || $('p' + i); }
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
      try { localStorage.setItem(CHAVE_VOTOU, '1'); } catch (_) {}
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
