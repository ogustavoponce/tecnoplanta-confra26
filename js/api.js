// ==========================================================
//  "Servidor" da votação rodando no navegador.
//  Os dados ficam num arquivo JSON dentro de um repositório
//  PRIVADO do GitHub, acessado pela API do GitHub.
// ==========================================================
const API = (() => {
  const CHAVE_CONEXAO = 'mda_conexao';
  let conexao = null; // { t: token, r: 'dono/repositorio' }

  // ----- conexão (vem no link #c=... ou fica salva no aparelho) -----
  function b64urlEnc(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64urlDec(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); return decodeURIComponent(escape(atob(s))); }

  try { conexao = JSON.parse(localStorage.getItem(CHAVE_CONEXAO)); } catch (_) {}
  const m = location.hash.match(/[#&]c=([A-Za-z0-9_-]+)/);
  if (m) {
    try {
      const c = JSON.parse(b64urlDec(m[1]));
      if (c && c.t && c.r) {
        conexao = { t: c.t, r: c.r };
        try { localStorage.setItem(CHAVE_CONEXAO, JSON.stringify(conexao)); } catch (_) {}
      }
    } catch (_) {}
    history.replaceState(null, '', location.pathname + location.search);
  }

  function conectar(token, repo) {
    repo = String(repo || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Repositório inválido. Use o formato usuario/nome-do-repositorio.');
    token = String(token || '').trim();
    if (token.length < 20) throw new Error('Cole a chave (token) do GitHub.');
    conexao = { t: token, r: repo };
    try { localStorage.setItem(CHAVE_CONEXAO, JSON.stringify(conexao)); } catch (_) {}
  }
  function desconectar() { conexao = null; try { localStorage.removeItem(CHAVE_CONEXAO); } catch (_) {} }
  function codigoConexao() { return conexao ? b64urlEnc(JSON.stringify(conexao)) : ''; }

  // ----- GitHub -----
  async function gh(method, body) {
    if (!conexao) throw new Error('Abra o formulário pelo link enviado pela supervisão.');
    let r;
    try {
      r = await fetch('https://api.github.com/repos/' + conexao.r + '/contents/' + CONFIG.ARQUIVO_DADOS, {
        method, cache: 'no-store',
        headers: Object.assign({ Authorization: 'Bearer ' + conexao.t, Accept: 'application/vnd.github+json' },
          body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (_) { throw new Error('Sem conexão com a internet. Tente de novo.'); }
    if (r.status === 401) throw new Error('A chave do GitHub é inválida ou expirou. A supervisão precisa gerar uma nova.');
    if (r.status === 403 && method !== 'GET') throw new Error('A chave do GitHub não tem permissão de escrita (Contents: Read and write).');
    return r;
  }

  function decodificar(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))));
  }
  function codificar(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    bytes.forEach(b => (bin += String.fromCharCode(b)));
    return btoa(bin);
  }

  async function ler() {
    const r = await gh('GET');
    if (r.status === 404) {
      const repo = await fetch('https://api.github.com/repos/' + conexao.r, { cache: 'no-store', headers: { Authorization: 'Bearer ' + conexao.t } });
      if (repo.status === 404) throw new Error('Repositório "' + conexao.r + '" não encontrado ou a chave não tem acesso a ele.');
      return null;
    }
    if (!r.ok) throw new Error('Erro ao ler os dados do GitHub (' + r.status + ').');
    const j = await r.json();
    return { estado: decodificar(j.content), sha: j.sha };
  }

  // Lê, altera e grava com controle de conflito (vários votando ao mesmo tempo)
  async function alterar(fn) {
    for (let tentativa = 0; tentativa < 8; tentativa++) {
      const atual = await ler();
      const estado = atual ? atual.estado : null;
      const resposta = await fn(estado);
      if (resposta.semGravar) return resposta.retorno;
      const r = await gh('PUT', { message: 'atualização', content: codificar(resposta.estado), sha: atual ? atual.sha : undefined });
      if (r.ok) return resposta.retorno;
      if (r.status === 409 || r.status === 422) { await new Promise(ok => setTimeout(ok, 300 + Math.random() * 900)); continue; }
      throw new Error('Erro ao salvar no GitHub (' + r.status + ').');
    }
    throw new Error('Muita gente votando ao mesmo tempo. Tente de novo em alguns segundos.');
  }

  // ----- regras -----
  const novoEstado = () => ({
    titulo: CONFIG.TITULO + ' ' + CONFIG.ANO,
    descricao: 'Votação anônima da confra. Escolha uma pessoa em cada pergunta. Ninguém fica sabendo em quem você votou. Cada código vale um voto.',
    aberta: true, rodada: String(Date.now()), senhaHash: null,
    perguntas: PERGUNTAS_PADRAO.map(p => ({ ...p, opcoes: p.opcoes.slice() })),
    codigos: {}, votos: [],
  });
  const visiveis = e => e.perguntas.filter(p => p.opcoes.length >= 2);
  const limparCodigo = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  async function sha256(txt) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function checarLogin(e, d) {
    const hash = await sha256(String(d.senha || ''));
    const ok = String(d.usuario || '').trim().toLowerCase() === CONFIG.USUARIO_PAINEL &&
      hash === ((e && e.senhaHash) || CONFIG.HASH_SENHA_INICIAL);
    if (!ok) throw new Error('Usuário ou senha incorretos.');
  }
  function resultados(e) {
    const contagem = {};
    e.votos.forEach(cedula => Object.keys(cedula).forEach(pid => {
      contagem[pid] = contagem[pid] || {};
      contagem[pid][cedula[pid]] = (contagem[pid][cedula[pid]] || 0) + 1;
    }));
    const cods = Object.values(e.codigos);
    return { ok: true, aberta: e.aberta, titulo: e.titulo, descricao: e.descricao, perguntas: e.perguntas,
      votos: cods.filter(Boolean).length, codigosTotal: cods.length, contagem };
  }
  function validarFormulario(d) {
    const titulo = String(d.titulo || '').trim().slice(0, 120);
    if (!titulo) throw new Error('O título do formulário não pode ficar vazio.');
    const lista = Array.isArray(d.perguntas) ? d.perguntas : [];
    if (!lista.length) throw new Error('Deixe pelo menos uma pergunta.');
    const usados = new Set();
    const perguntas = lista.map((p, i) => {
      const t = String(p.titulo || '').trim().slice(0, 200);
      if (!t) throw new Error('A pergunta ' + (i + 1) + ' está sem texto.');
      const opcoes = [];
      (p.opcoes || []).forEach(o => { const s = String(o || '').trim().slice(0, 100); if (s && !opcoes.includes(s)) opcoes.push(s); });
      let id = /^[a-z0-9]{1,20}$/.test(String(p.id || '')) ? String(p.id) : '';
      while (!id || usados.has(id)) id = 'q' + Math.random().toString(36).slice(2, 9);
      usados.add(id);
      return { id, titulo: t, opcoes };
    });
    return { titulo, descricao: String(d.descricao || '').trim().slice(0, 1000), perguntas };
  }

  // ----- ações (mesmos nomes usados pelas páginas) -----
  async function chamar(acao, d = {}) {
    // ---- quem vota ----
    if (acao === 'formulario') {
      const a = await ler();
      if (!a) throw new Error('A votação ainda não foi preparada pela supervisão.');
      const e = a.estado;
      return { ok: true, aberta: e.aberta, titulo: e.titulo, descricao: e.descricao, rodada: e.rodada, perguntas: visiveis(e) };
    }
    if (acao === 'validar') {
      const a = await ler();
      if (!a) throw new Error('A votação ainda não foi preparada.');
      const c = limparCodigo(d.codigo);
      if (!a.estado.aberta) throw new Error('A votação está encerrada.');
      if (!(c in a.estado.codigos)) throw new Error('Código não encontrado. Confira as letras e números.');
      if (a.estado.codigos[c]) throw new Error('Este código já foi usado.');
      return { ok: true };
    }
    if (acao === 'votar') {
      return alterar(e => {
        if (!e) throw new Error('A votação ainda não foi preparada.');
        if (!e.aberta) throw new Error('A votação está encerrada.');
        const c = limparCodigo(d.codigo);
        if (!(c in e.codigos)) throw new Error('Código não encontrado.');
        if (e.codigos[c]) throw new Error('Este código já foi usado.');
        const cedula = {};
        for (const p of visiveis(e)) {
          const escolha = String((d.votos || {})[p.id] || '');
          if (!p.opcoes.includes(escolha)) throw new Error('As perguntas foram atualizadas. Recarregue a página e responda de novo.');
          cedula[p.id] = escolha;
        }
        e.codigos[c] = true;
        e.votos.splice(Math.floor(Math.random() * (e.votos.length + 1)), 0, cedula); // posição aleatória
        return { estado: e, retorno: { ok: true } };
      });
    }

    // ---- painel (precisa de login) ----
    return alterar(async e => {
      const novo = !e;
      if (novo) e = novoEstado();
      await checarLogin(e, d);
      const gravar = r => ({ estado: e, retorno: r || { ok: true } });
      switch (acao) {
        case 'login': return novo ? gravar() : { semGravar: true, retorno: { ok: true } };
        case 'resultados': return novo ? gravar(resultados(e)) : { semGravar: true, retorno: resultados(e) };
        case 'codigos':
          return { semGravar: !novo, estado: e, retorno: { ok: true, codigos: Object.keys(e.codigos).map(c => ({ codigo: c, usado: e.codigos[c] })) } };
        case 'gerarCodigos': {
          const qtd = parseInt(d.qtd, 10);
          if (!qtd || qtd < 1 || qtd > 300) throw new Error('Escolha uma quantidade entre 1 e 300.');
          if (Object.keys(e.codigos).length + qtd > 300) throw new Error('Limite de 300 códigos no total.');
          let n = 0;
          while (n < qtd) {
            const rnd = crypto.getRandomValues(new Uint32Array(6));
            const c = Array.from(rnd, x => ALFABETO[x % ALFABETO.length]).join('');
            if (!(c in e.codigos)) { e.codigos[c] = false; n++; }
          }
          return gravar();
        }
        case 'encerrar': e.aberta = false; return gravar();
        case 'abrir': e.aberta = true; return gravar();
        case 'salvarFormulario': Object.assign(e, validarFormulario(d)); return gravar();
        case 'restaurarPerguntas': e.perguntas = PERGUNTAS_PADRAO.map(p => ({ ...p, opcoes: p.opcoes.slice() })); return gravar();
        case 'apagarRespostas':
          e.votos = []; Object.keys(e.codigos).forEach(c => (e.codigos[c] = false)); e.rodada = String(Date.now()); return gravar();
        case 'apagarCodigos': e.codigos = {}; return gravar();
        case 'recomecar': e.votos = []; e.codigos = {}; e.aberta = true; e.rodada = String(Date.now()); return gravar();
        case 'trocarSenha': {
          const nova = String(d.novaSenha || '');
          if (nova.length < 6) throw new Error('A nova senha precisa de pelo menos 6 caracteres.');
          e.senhaHash = await sha256(nova);
          return gravar();
        }
      }
      throw new Error('Ação desconhecida.');
    });
  }

  return {
    conectado: () => !!conexao,
    repo: () => (conexao ? conexao.r : ''),
    conectar, desconectar, codigoConexao,
    chamar: (acao, dados) => chamar(acao, dados).then(r => (r && r.ok === false ? Promise.reject(new Error(r.erro)) : r)),
  };
})();

// Cria elementos com texto seguro
function el(tag, attrs = {}, ...filhos) {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  });
  filhos.flat().forEach(f => n.append(f instanceof Node ? f : document.createTextNode(String(f))));
  return n;
}
function formatarCodigo(c) { return c.length === 6 ? c.slice(0, 3) + '-' + c.slice(3) : c; }
