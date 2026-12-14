/******************************************************************
 *  OS MELHORES DO ANO — "servidor" da votação (Google Apps Script)
 *
 *  Guarda os votos numa planilha do Google da Jordana e garante:
 *   - cada CÓDIGO só vota uma vez (códigos de uso único, sorteados)
 *   - NENHUM dado de quem votou é guardado (sem IP, sem e-mail, sem horário)
 *   - resultado só sai com a SENHA do painel
 *
 *  Passo a passo completo no README.md
 ******************************************************************/

// >>> TROQUE a senha do painel da Jordana
const SENHA_PAINEL = 'troque-esta-senha';

// >>> Quantos códigos gerar (1 por pessoa que vai votar + uns de sobra)
const QTD_CODIGOS = 60;

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I para não confundir

/** Rode UMA vez (▶ Executar). Cria a planilha e os códigos. Pode rodar de novo para gerar mais códigos. */
function configurar() {
  if (SENHA_PAINEL === 'troque-esta-senha' || SENHA_PAINEL.length < 6) {
    throw new Error('Troque a SENHA_PAINEL no topo do código (mínimo 6 caracteres) antes de configurar.');
  }
  const props = PropertiesService.getScriptProperties();
  let ss;
  const id = props.getProperty('PLANILHA_ID');
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Os Melhores do Ano - VOTOS (não compartilhar)');
    props.setProperty('PLANILHA_ID', ss.getId());
  }

  const votos = ss.getSheetByName('Votos') || ss.insertSheet('Votos');
  const cods = ss.getSheetByName('Codigos') || ss.insertSheet('Codigos');
  ss.getSheets().forEach(s => {
    if (s.getName() !== 'Votos' && s.getName() !== 'Codigos' && ss.getSheets().length > 2) ss.deleteSheet(s);
  });
  if (votos.getLastRow() === 0) votos.appendRow(['Categoria', 'Escolha']);
  if (cods.getLastRow() === 0) cods.appendRow(['Codigo', 'Usado']);

  const existentes = new Set(lerCodigos_(cods).map(c => c.codigo));
  const novos = [];
  while (existentes.size + novos.length < QTD_CODIGOS) {
    const c = gerarCodigo_();
    if (!existentes.has(c) && !novos.some(n => n[0] === c)) novos.push([c, '']);
  }
  if (novos.length) cods.getRange(cods.getLastRow() + 1, 1, novos.length, 2).setValues(novos);

  if (!props.getProperty('ABERTA')) props.setProperty('ABERTA', 'sim');

  Logger.log('Pronto! Planilha: ' + ss.getUrl());
  Logger.log('Códigos disponíveis: ' + (existentes.size + novos.length));
  Logger.log('Agora: Implantar → Nova implantação → App da Web (veja o README).');
}

/* ======================= API ======================= */

function doGet() {
  return json_({ ok: true, msg: 'API Os Melhores do Ano funcionando.' });
}

function doPost(e) {
  let req = {};
  try { req = JSON.parse(e.postData.contents); } catch (_) {}
  try {
    return json_(rotear_(req));
  } catch (err) {
    return json_({ ok: false, erro: String((err && err.message) || err) });
  }
}

function rotear_(req) {
  const props = PropertiesService.getScriptProperties();
  const aberta = props.getProperty('ABERTA') !== 'nao';

  switch (req.acao) {
    case 'status':
      return { ok: true, aberta };

    case 'validar': {
      if (!aberta) return { ok: false, erro: 'A votação está encerrada.' };
      const c = acharCodigo_(req.codigo);
      if (!c) return { ok: false, erro: 'Código não encontrado. Confira as letras e números.' };
      if (c.usado) return { ok: false, erro: 'Este código já foi usado.' };
      return { ok: true };
    }

    case 'votar':
      return votar_(req, aberta);

    case 'resultados':
      checarSenha_(req.senha);
      return resultados_(aberta);

    case 'codigos':
      checarSenha_(req.senha);
      return { ok: true, codigos: lerCodigos_(planilha_().getSheetByName('Codigos')) };

    case 'encerrar':
      checarSenha_(req.senha);
      props.setProperty('ABERTA', 'nao');
      return { ok: true, aberta: false };

    case 'abrir':
      checarSenha_(req.senha);
      props.setProperty('ABERTA', 'sim');
      return { ok: true, aberta: true };

    default:
      return { ok: false, erro: 'Ação desconhecida.' };
  }
}

function votar_(req, aberta) {
  if (!aberta) return { ok: false, erro: 'A votação está encerrada.' };
  const votos = req.votos;
  if (!votos || typeof votos !== 'object') return { ok: false, erro: 'Voto inválido.' };
  const pares = Object.keys(votos).slice(0, 60).map(cat => [limpar_(cat, 200), limpar_(votos[cat], 100)])
    .filter(p => p[0] && p[1]);
  if (!pares.length) return { ok: false, erro: 'Nenhum voto recebido.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = planilha_();
    const cods = ss.getSheetByName('Codigos');
    const c = acharCodigo_(req.codigo, cods);
    if (!c) return { ok: false, erro: 'Código não encontrado.' };
    if (c.usado) return { ok: false, erro: 'Este código já foi usado.' };

    cods.getRange(c.linha, 2).setValue('sim');               // marca o código (sem horário)
    const sh = ss.getSheetByName('Votos');
    sh.getRange(sh.getLastRow() + 1, 1, pares.length, 2).setValues(pares); // votos sem código e sem horário
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function resultados_(aberta) {
  const ss = planilha_();
  const linhas = ss.getSheetByName('Votos').getDataRange().getValues().slice(1);
  const contagem = {};
  linhas.forEach(([cat, esc]) => {
    if (!cat || !esc) return;
    cat = String(cat).replace(/^'/, '');
    esc = String(esc).replace(/^'/, '');
    contagem[cat] = contagem[cat] || {};
    contagem[cat][esc] = (contagem[cat][esc] || 0) + 1;
  });
  const cods = lerCodigos_(ss.getSheetByName('Codigos'));
  return {
    ok: true,
    aberta,
    votos: cods.filter(c => c.usado).length,
    codigosTotal: cods.length,
    contagem,
  };
}

/* ======================= auxiliares ======================= */

function planilha_() {
  const id = PropertiesService.getScriptProperties().getProperty('PLANILHA_ID');
  if (!id) throw new Error('Rode a função "configurar" primeiro.');
  return SpreadsheetApp.openById(id);
}

function lerCodigos_(sheet) {
  if (sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues()
    .map((r, i) => ({ codigo: String(r[0]), usado: r[1] === 'sim', linha: i + 2 }))
    .filter(c => c.codigo);
}

function acharCodigo_(codigo, sheet) {
  const alvo = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (alvo.length !== 6) return null;
  return lerCodigos_(sheet || planilha_().getSheetByName('Codigos')).find(c => c.codigo === alvo) || null;
}

function gerarCodigo_() {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALFABETO.charAt(Math.floor(Math.random() * ALFABETO.length));
  return s;
}

function limpar_(v, max) {
  let s = String(v == null ? '' : v).trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // evita fórmula na planilha
  return s;
}

function checarSenha_(senha) {
  if (String(senha || '') !== SENHA_PAINEL) throw new Error('Senha incorreta.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
