// ==========================================================
//  CATEGORIAS E NOMES — edite aqui
// ==========================================================

// >>> PREENCHA os encarregados (categoria "Quem tem o melhor colaborador").
//     Enquanto estiver vazia, essa categoria não aparece na votação.
const ENCARREGADOS = [
  // 'Nome 1', 'Nome 2', 'Nome 3',
];

// "Colocar todas as pessoas" (categoria "Quem mais pede coisas para a Jordana")
const TODOS = [
  'Alice', 'Andressa', 'Diego', 'Djniffer', 'Eduarda', 'Elaine', 'Ellen', 'Emily',
  'Gustavo', 'Josilene', 'Ketlen', 'Leticia', 'Lukas', 'Maria', 'Mariza', 'Nicoly',
  'Patricia', 'Paulo', 'Pedro', 'Rayane', 'Rodrigo', 'Tatiele', 'Thalia', 'Wesley',
];

const CATEGORIAS_TODAS = [
  { titulo: 'A pessoa que menos responde o rádio', opcoes: ['Rayane', 'Leticia', 'Mariza', 'Djniffer'] },
  { titulo: 'A pessoa que menos olha as mensagens no grupo', opcoes: ['Djniffer', 'Nicoly', 'Andressa', 'Rayane'] },
  { titulo: 'A pessoa que mais pediu manutenção para o Paulo', opcoes: ['Rayane', 'Wesley', 'Andressa', 'Leticia'] },
  { titulo: 'Quem mais faz solicitação de compra', opcoes: ['Andressa', 'Wesley', 'Rayane', 'Leticia'] },
  { titulo: 'Quem mais pede "1 minutinho"', opcoes: ['Ketlen', 'Nicoly', 'Thalia'] },
  { titulo: 'Quem mais pede coisas para a Jordana', opcoes: TODOS },
  { titulo: 'A pessoa que tem mais mão de obra sobrando', opcoes: ['Andressa', 'Djniffer', 'Eduarda', 'Rayane'] },
  { titulo: 'Aprendiz que mais mexeu em planilha do Excel', opcoes: ['Gustavo', 'Alice', 'Maria', 'Lukas'] },
  { titulo: 'Quem mais tem paciência para lidar com colaborador', opcoes: ['Maria', 'Ellen', 'Thalia', 'Patricia'] },
  { titulo: 'Aprendiz que mais dobrou uniforme', opcoes: ['Rodrigo', 'Pedro', 'Emily'] },
  { titulo: 'A pessoa que menos responde o WhatsApp', opcoes: ['Diego', 'Rayane', 'Andressa', 'Eduarda'] },
  { titulo: 'A pessoa que mais atrasa documentação', opcoes: ['Djniffer', 'Rayane', 'Eduarda'] },
  { titulo: 'A pessoa que mais faz lista de organizações', opcoes: ['Andressa', 'Andressa (de novo)', 'Andressa (sempre ela)'] },
  { titulo: 'Quem mais estragou reboque', opcoes: ['Andressa', 'Eduarda', 'Mariza', 'Josilene/Djniffer'] },
  { titulo: 'Quem tem o melhor colaborador', opcoes: ENCARREGADOS },
  { titulo: 'Quem mais usou etiquetas', opcoes: ['Leticia', 'Eduarda', 'Mariza', 'Tatiele'] },
  { titulo: 'Quem mais esquece as coisas que são solicitadas', opcoes: ['Eduarda', 'Jordana', 'Josilene', 'Leticia'] },
  { titulo: 'Quem mais pede Pix em troca de favor', opcoes: ['Nicoly', 'Ketlen', 'Thalia'] },
  { titulo: 'A pessoa que mais cobra EPI', opcoes: ['Elaine', 'Jordana', 'Andressa', 'Leticia'] },
  { titulo: 'A pessoa que mais fala sozinha', opcoes: ['Elaine', 'Andressa', 'Thalia', 'Nicoly'] },
  { titulo: 'Quem mais pede férias', opcoes: ['Josilene', 'Leticia', 'Thalia', 'Nicoly'] },
  { titulo: 'Quem mais toma chimarrão', opcoes: ['Jordana', 'Ketlin', 'Andressa'] },
];

// Só entram na votação as categorias com pelo menos 2 opções
const CATEGORIAS = CATEGORIAS_TODAS.filter(c => c.opcoes.length >= 2);
const CATEGORIAS_SEM_OPCOES = CATEGORIAS_TODAS.filter(c => c.opcoes.length < 2);
