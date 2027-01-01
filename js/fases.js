// As oito fases. Medidas em casas do labirinto.
//   abrir: chance de abrir cada beco sem saída (mais aberto = mais rotas de fuga)
//   memoria: segundos que uma parede desenhada pelo som continua visível
//   palmas: quantas palmas cabem na estrela de silêncio
export const FASES = [
  { nome: "Primeira palma", largura: 6, altura: 5, sinos: 1, dorminhocos: 0, ligeiros: 0, imitadores: 0, abrir: 0.5, memoria: 7, palmas: 5,
    dica: "Segure a palma por mais tempo e o som vai mais longe." },
  { nome: "Alguém ronca", largura: 7, altura: 6, sinos: 2, dorminhocos: 1, ligeiros: 0, imitadores: 0, abrir: 0.7, memoria: 6.5, palmas: 7,
    dica: "Quem acorda vai até o lugar da palma. Bata e saia de perto." },
  { nome: "Passos na parede", largura: 8, altura: 7, sinos: 2, dorminhocos: 2, ligeiros: 0, imitadores: 0, abrir: 0.8, memoria: 6, palmas: 8,
    dica: "Acordados, eles ouvem seus passos de perto. Parado, você some." },
  { nome: "O ligeiro", largura: 9, altura: 7, sinos: 3, dorminhocos: 1, ligeiros: 1, imitadores: 0, abrir: 0.85, memoria: 6, palmas: 10,
    dica: "O de pernas compridas corre quase tanto quanto você." },
  { nome: "Quem disse isso?", largura: 10, altura: 8, sinos: 3, dorminhocos: 2, ligeiros: 0, imitadores: 1, abrir: 0.9, memoria: 5.5, palmas: 11,
    dica: "O imitador repete sua palma. Os outros vão atrás dele." },
  { nome: "Casa cheia", largura: 11, altura: 8, sinos: 3, dorminhocos: 3, ligeiros: 1, imitadores: 0, abrir: 0.9, memoria: 5, palmas: 12,
    dica: "Palma curta mostra pouco, mas acorda menos gente." },
  { nome: "Coro", largura: 12, altura: 9, sinos: 4, dorminhocos: 3, ligeiros: 1, imitadores: 1, abrir: 1, memoria: 4.5, palmas: 14,
    dica: "Use uma palma longe do caminho para tirar alguém do lugar." },
  { nome: "O último eco", largura: 13, altura: 9, sinos: 4, dorminhocos: 3, ligeiros: 2, imitadores: 2, abrir: 1, memoria: 4, palmas: 15,
    dica: "Quatro sinos, sete moradores. Ande como quem não está." },
];
