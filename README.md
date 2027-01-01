# Eco

Jogo de navegador em um labirinto invisível. Cada palma solta uma onda de som que bate nas paredes, volta e as desenha por um instante. O problema é que tem gente dormindo ali, e palma acorda.

![Partida na fase 4: a palma desenhou as paredes, um sino respondeu e um morador de orelhas grandes acordou](capturas/palma.png)

## Como jogar

**[Jogar agora](https://llarasouzan.github.io/jogo-eco/)**

Funciona no computador e no celular, sem instalar nada.

- **Bata palma** para ver as paredes. Segurar por mais tempo leva o som mais longe.
- **Pegue todos os sinos.** Eles respondem quando o som passa por eles. Depois, siga o som da saída.
- **Quem acorda vai até o lugar da palma.** Bata e saia de perto.
- **Parado, você não faz barulho.** Acordados, os moradores ouvem passos a até duas casas.
- Três sustos encerram a fase.

São oito fases, com labirintos sorteados a cada partida. Aparecem três tipos de moradores: o dorminhoco, o ligeiro, que corre quase tanto quanto você, e o imitador, que não sai do lugar mas repete a sua palma e atrai os outros.

Cada fase vale até três estrelas: uma por sair, uma por não levar susto e uma por usar poucas palmas.

| | Andar | Bater palma | Pausar | Som |
| --- | --- | --- | --- | --- |
| Teclado | setas ou WASD | espaço (segure para mais força) | P ou Esc | M |
| Toque | setas na tela | botão Palma | botão Pausar | botão Som |

![Ondas de som correndo por um corredor, e o rastro vermelho deixado pelos passos do ligeiro](capturas/ligeiro.png)

![Fim da última fase: o labirinto inteiro aparece](capturas/final.png)

<img src="capturas/celular.png" width="300" alt="Partida no celular, com o labirinto em pé e os botões embaixo">

## Como funciona o som

Cada palma é um anel de 200 raios. Cada raio anda em linha reta, bate nas paredes como uma bola de bilhar e perde força a cada batida. Onde ele bate, fica uma marca, e as marcas juntas formam o desenho da parede. Os moradores usam os mesmos raios: só acorda quem o som de fato alcançou.

## Tecnologias

- JavaScript puro, com módulos, sem framework nem dependências
- Canvas 2D para o desenho
- Web Audio para os sons, todos criados na hora pelo código, com um eco de verdade
- Busca em largura para gerar os caminhos dos moradores e conferir se a fase tem saída
- `localStorage` para guardar as fases liberadas e as estrelas

## Como rodar no seu computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo. Não há nada para instalar.

```
npm start
```

Depois abra http://localhost:3000.

## Como testar

```
npm test
```

São 35 testes. Eles conferem o labirinto, o som (nenhum raio atravessa parede), os moradores, os sinos e as estrelas. Um robô também joga as oito fases em labirintos diferentes, para provar que todas têm saída.

## Como está organizado

| Arquivo | Função |
| --- | --- |
| `js/labirinto.js` | sorteia o labirinto e acha caminhos |
| `js/ondas.js` | os raios de som e as batidas nas paredes |
| `js/regras.js` | jogador, moradores, sinos e fim de fase |
| `js/fases.js` | as oito fases |
| `js/desenho.js` | pinta o que o som revelou |
| `js/som.js` | cria os sons |
| `js/jogo.js` | controles, telas e progresso salvo |
| `testes/robo.js` | o robô que joga as fases |

## Limites conhecidos

- Virar o celular no meio da fase não gira o labirinto. Ele só se ajusta na fase seguinte.

## Próximos passos

- Usar o microfone, para jogar com palmas de verdade
- Labirinto do dia, igual para todo mundo
- Um morador que só ouve quem corre

## Créditos

Desenhos e sons feitos por código, para este jogo.
