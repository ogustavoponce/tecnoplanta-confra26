// Comunicação com o Apps Script
const API = {
  async chamar(acao, dados = {}) {
    if (!CONFIG.API_URL) throw new Error('O site ainda não está ligado ao Google. Siga os passos 1 e 2 do LEIA-ME e cole a URL do Apps Script em js/config.js.');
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
