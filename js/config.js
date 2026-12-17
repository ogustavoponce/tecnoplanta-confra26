// ==========================================================
//  CONFIGURAÇÃO — não precisa mexer
//  A ligação com o GitHub é feita pelo painel (Configurações).
// ==========================================================
const CONFIG = {
  TITULO: 'Os Melhores do Ano',
  ANO: '2026',
  USUARIO_PAINEL: 'jordana',
  // senha inicial "Tec@2026" (guardada só como hash; dá para trocar no painel)
  HASH_SENHA_INICIAL: '3a4958fb09d3570116eeb87349409a52d18f03d10ae18d524cc2b7821dde9ce9',
  ARQUIVO_DADOS: 'votacao.json',
};

const PERGUNTAS_PADRAO = (() => {
  const TODOS = ['Alice', 'Andressa', 'Diego', 'Djniffer', 'Eduarda', 'Elaine', 'Ellen', 'Emily',
    'Gustavo', 'Josilene', 'Ketlen', 'Leticia', 'Lukas', 'Maria', 'Mariza', 'Nicoly',
    'Patricia', 'Paulo', 'Pedro', 'Rayane', 'Rodrigo', 'Tatiele', 'Thalia', 'Wesley'];
  return [
    ['A pessoa que menos responde o rádio', ['Rayane', 'Leticia', 'Mariza', 'Djniffer']],
    ['A pessoa que menos olha as mensagens no grupo', ['Djniffer', 'Nicoly', 'Andressa', 'Rayane']],
    ['A pessoa que mais pediu manutenção para o Paulo', ['Rayane', 'Wesley', 'Andressa', 'Leticia']],
    ['Quem mais faz solicitação de compra', ['Andressa', 'Wesley', 'Rayane', 'Leticia']],
    ['Quem mais pede "1 minutinho"', ['Ketlen', 'Nicoly', 'Thalia']],
    ['Quem mais pede coisas para a Jordana', TODOS],
    ['A pessoa que tem mais mão de obra sobrando', ['Andressa', 'Djniffer', 'Eduarda', 'Rayane']],
    ['Aprendiz que mais mexeu em planilha do Excel', ['Gustavo', 'Alice', 'Maria', 'Lukas']],
    ['Quem mais tem paciência para lidar com colaborador', ['Maria', 'Ellen', 'Thalia', 'Patricia']],
    ['Aprendiz que mais dobrou uniforme', ['Rodrigo', 'Pedro', 'Emily']],
    ['A pessoa que menos responde o WhatsApp', ['Diego', 'Rayane', 'Andressa', 'Eduarda']],
    ['A pessoa que mais atrasa documentação', ['Djniffer', 'Rayane', 'Eduarda']],
    ['A pessoa que mais faz lista de organizações', ['Andressa', 'Andressa (de novo)', 'Andressa (sempre ela)']],
    ['Quem mais estragou reboque', ['Andressa', 'Eduarda', 'Mariza', 'Josilene/Djniffer']],
    ['Quem tem o melhor colaborador', []],
    ['Quem mais usou etiquetas', ['Leticia', 'Eduarda', 'Mariza', 'Tatiele']],
    ['Quem mais esquece as coisas que são solicitadas', ['Eduarda', 'Jordana', 'Josilene', 'Leticia']],
    ['Quem mais pede Pix em troca de favor', ['Nicoly', 'Ketlen', 'Thalia']],
    ['A pessoa que mais cobra EPI', ['Elaine', 'Jordana', 'Andressa', 'Leticia']],
    ['A pessoa que mais fala sozinha', ['Elaine', 'Andressa', 'Thalia', 'Nicoly']],
    ['Quem mais pede férias', ['Josilene', 'Leticia', 'Thalia', 'Nicoly']],
    ['Quem mais toma chimarrão', ['Jordana', 'Ketlin', 'Andressa']],
  ].map((p, i) => ({ id: 'p' + (i + 1), titulo: p[0], opcoes: p[1].slice() }));
})();
