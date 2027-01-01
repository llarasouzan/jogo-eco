// Prova, com o robô jogando, que cada fase pode ser vencida e também perdida.
import assert from "node:assert/strict";
import { test } from "node:test";
import { FASES } from "../js/fases.js";
import { DIRECOES, proximoPasso } from "../js/labirinto.js";
import { criarFase } from "../js/regras.js";
import { jogarFase } from "./robo.js";

const SEMENTES = [1, 2, 3, 4, 5, 6, 7, 8];

// Vai direto ao destino, batendo palma sem parar e sem olhar quem acordou.
function semCuidado(jogo) {
  const destino = jogo.sinos.find((s) => !s.pego) ?? jogo.saida;
  const d = proximoPasso(jogo.lab, jogo.jogador.para, destino);
  return Object.keys(DIRECOES).find((n) => DIRECOES[n] === d) ?? null;
}

FASES.forEach((fase, n) => {
  test(`fase ${n + 1}, "${fase.nome}": dá para vencer`, () => {
    for (const s of SEMENTES) assert.equal(jogarFase(criarFase(n, s, s % 2 === 0)).situacao, "venceu", `semente ${s}`);
  });
});

test("nas fases finais, quem anda sem cuidado costuma perder", () => {
  for (const n of [6, 7]) {
    const derrotas = SEMENTES.filter(
      (s) => jogarFase(criarFase(n, s), { decisao: semCuidado, palmaACada: 2 }).situacao === "perdeu",
    ).length;
    assert.ok(derrotas >= 5, `fase ${n + 1}: ${derrotas} derrotas`);
  }
});
