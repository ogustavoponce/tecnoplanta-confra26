// Comunicação com o Apps Script (ou modo demonstração, se API_URL estiver vazia)
const API = {
  demo: !CONFIG.API_URL,

  async chamar(acao, dados = {}) {
    if (this.demo) return Demo.chamar(acao, dados);
    let resp;
    try {
      // corpo em texto simples: evita bloqueio de CORS no Apps Script
      resp = await fetch(CONFIG.API_URL, {
        method: 'POST',
        body: JSON.stringify({ acao, ...dados }),
        redirect: 'follow',
      });
    } catch (e) {
      throw new Error('Sem conexão com o servidor. Verifique a internet e tente de novo.');
    }
    if (!resp.ok) throw new Error('O servidor não respondeu (' + resp.status + ').');
    const json = await resp.json();
    if (!json.ok) throw new Error(json.erro || 'Algo deu errado.');
    return json;
  },
};

// ---------- Modo demonstração (só no navegador, para testar o visual) ----------
const Demo = {
  _ler() {
    try { return JSON.parse(localStorage.getItem('mda_demo') || 'null') || { usados: [], votos: [], aberta: true }; }
    catch (_) { return { usados: [], votos: [], aberta: true }; }
  },
  _salvar(d) { try { localStorage.setItem('mda_demo', JSON.stringify(d)); } catch (_) {} },
  _codigos: ['DEMO01', 'DEMO02', 'DEMO03', 'DEMO04', 'DEMO05', 'TESTE1', 'TESTE2', 'TESTE3'],

  async chamar(acao, dados) {
    await new Promise(r => setTimeout(r, 350));
    const d = this._ler();
    const cod = String(dados.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const erro = msg => { throw new Error(msg); };
    const senhaOk = () => dados.senha === 'demo' || erro('Senha incorreta. (No modo demonstração a senha é: demo)');

    switch (acao) {
      case 'status': return { ok: true, aberta: d.aberta };
      case 'validar':
        if (!d.aberta) erro('A votação está encerrada.');
        if (!this._codigos.includes(cod)) erro('Código não encontrado. (Demonstração: use DEMO01 a DEMO05)');
        if (d.usados.includes(cod)) erro('Este código já foi usado.');
        return { ok: true };
      case 'votar':
        if (!d.aberta) erro('A votação está encerrada.');
        if (!this._codigos.includes(cod) || d.usados.includes(cod)) erro('Código inválido ou já usado.');
        d.usados.push(cod);
        Object.entries(dados.votos).forEach(([c, e]) => d.votos.push([c, e]));
        this._salvar(d);
        return { ok: true };
      case 'resultados': {
        senhaOk();
        const contagem = {};
        d.votos.forEach(([c, e]) => { contagem[c] = contagem[c] || {}; contagem[c][e] = (contagem[c][e] || 0) + 1; });
        return { ok: true, aberta: d.aberta, votos: d.usados.length, codigosTotal: this._codigos.length, contagem };
      }
      case 'codigos':
        senhaOk();
        return { ok: true, codigos: this._codigos.map(c => ({ codigo: c, usado: d.usados.includes(c) })) };
      case 'encerrar': senhaOk(); d.aberta = false; this._salvar(d); return { ok: true, aberta: false };
      case 'abrir': senhaOk(); d.aberta = true; this._salvar(d); return { ok: true, aberta: true };
    }
    erro('Ação desconhecida.');
  },
};

// utilitário: texto seguro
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
