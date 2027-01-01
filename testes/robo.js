// Robô que joga usando só os comandos de uma pessoa: andar e bater palma.
// Ele conhece o mapa, então prova que a fase tem saída, não que é fácil.
import { DIRECOES, medirDistancias, proximoPasso, temParede } from "../js/labirinto.js";
import { andarPara, avancar, prepararPalma, soltarPalma } from "../js/regras.js";

const PASSO = 1 / 60;
const nomeDa = (d) => Object.keys(DIRECOES).find((n) => DIRECOES[n] === d) ?? null;

// Devolve para onde andar: "cima", "direita", "baixo", "esquerda" ou null.
export function decidir(jogo) {
  const { lab, jogador, moradores } = jogo;
  const aqui = jogador.para;
  const perigos = moradores.map((m) => ({
    folga: m.estado === "dormindo" || m.tipo === "imitador" ? 0 : 2,
    distancia: medirDistancias(lab, m.para),
  }));
  const perigosa = (x, y) => perigos.some((p) => p.distancia(x, y) <= p.folga);

  const faltam = jogo.sinos.filter((s) => !s.pego);
  const destinos = faltam.length ? faltam : [jogo.saida];
  const distancia = medirDistancias(lab, aqui, perigosa);
  const destino = destinos
    .filter((c) => distancia(c.x, c.y) < Infinity)
    .sort((a, b) => distancia(a.x, a.y) - distancia(b.x, b.y))[0];
  if (destino && !perigosa(aqui.x, aqui.y)) return nomeDa(proximoPasso(lab, aqui, destino, perigosa));

  // Sem caminho seguro: vai para a casa vizinha mais longe de quem está acordado.
  const medo = ({ x, y }) => Math.min(...perigos.map((p) => (p.folga ? p.distancia(x, y) : p.distancia(x, y) === 0 ? -9 : 99)));
  const opcoes = [null, ...Object.keys(DIRECOES)]
    .filter((n) => !n || !temParede(lab, aqui.x, aqui.y, DIRECOES[n].x, DIRECOES[n].y))
    .map((n) => ({ n, nota: medo(n ? { x: aqui.x + DIRECOES[n].x, y: aqui.y + DIRECOES[n].y } : aqui) }));
  return opcoes.sort((a, b) => b.nota - a.nota)[0].n;
}

// Bate uma palma de tempos em tempos, como quem não conhece o mapa.
export function jogarFase(jogo, { decisao = decidir, palmaACada = 5, carga = 0.5, limite = 240 } = {}) {
  let proxima = 0.5;
  while (jogo.situacao === "jogando" && jogo.tempo < limite) {
    andarPara(jogo, decisao(jogo));
    if (jogo.tempo >= proxima) {
      prepararPalma(jogo);
      if (jogo.jogador.carga >= carga) {
        soltarPalma(jogo);
        proxima = jogo.tempo + palmaACada;
      }
    }
    for (let i = 0; i < 4; i++) avancar(jogo, PASSO);
    jogo.eventos.length = 0;
  }
  return jogo;
}
