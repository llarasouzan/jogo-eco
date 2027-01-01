// Labirintos feitos à mão para os testes. "|" e "_" são paredes:
//   corredor(4) é uma fila de quatro casas sem paredes entre elas.
import { avancar, colherEventos, criarFase } from "../js/regras.js";

export function corredor(largura) {
  return { largura, altura: 1, direita: Array(largura).fill(false), baixo: Array(largura).fill(true) };
}

const ser = (x) => ({ x, y: 0, de: { x, y: 0 }, para: { x, y: 0 }, t: 1 });

export function cena({ largura = 10, jogador = 0, moradores = [], sinos = [], saida = largura - 1, lab = corredor(largura) } = {}) {
  const jogo = criarFase(0);
  Object.assign(jogo, { lab, inicio: { x: jogador, y: 0 }, saida: { x: saida, y: 0 } });
  Object.assign(jogo.jogador, ser(jogador));
  jogo.sinos = sinos.map((x) => ({ x, y: 0, pego: false, vistoHa: Infinity }));
  jogo.moradores = moradores.map(({ x, tipo = "dorminhoco", velocidade = 2.3 }, id) => ({
    id, tipo, velocidade, demora: 0.5, casa: { x, y: 0 }, ...ser(x),
    estado: "dormindo", alvo: null, espera: 0, ronco: 99, vistoHa: Infinity,
  }));
  return jogo;
}

export function passar(jogo, segundos) {
  const tipos = [];
  for (let i = 0; i < Math.round(segundos * 60); i++) {
    avancar(jogo, 1 / 60);
    tipos.push(...colherEventos(jogo).map((e) => e.tipo));
  }
  return tipos;
}
