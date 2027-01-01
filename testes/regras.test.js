import assert from "node:assert/strict";
import { test } from "node:test";
import { FASES } from "../js/fases.js";
import { medirDistancias } from "../js/labirinto.js";
import { alcanceDaCarga, andarPara, criarFase, estrelas, prepararPalma, soltarPalma } from "../js/regras.js";
import { cena, corredor, passar } from "./apoio.js";

function palma(jogo, segurar = 0) {
  prepararPalma(jogo);
  passar(jogo, segurar);
  soltarPalma(jogo);
}

test("no silêncio, ninguém acorda e nenhuma parede aparece", () => {
  const jogo = cena({ moradores: [{ x: 4 }] });
  passar(jogo, 5);
  assert.equal(jogo.moradores[0].estado, "dormindo");
  assert.equal(jogo.marcas.length, 0);
});

test("a palma desenha as paredes, que somem depois", () => {
  const jogo = cena();
  palma(jogo);
  passar(jogo, 1);
  assert.ok(jogo.marcas.length > 50);
  passar(jogo, jogo.config.memoria + 1);
  assert.equal(jogo.marcas.length, 0);
});

test("segurar a palma aumenta o alcance, até o limite", () => {
  assert.ok(alcanceDaCarga(0) < alcanceDaCarga(0.5));
  assert.equal(alcanceDaCarga(0.9), alcanceDaCarga(5));
});

test("palma curta não acorda quem está longe; palma longa acorda", () => {
  const curta = cena({ moradores: [{ x: 6 }] });
  palma(curta);
  assert.ok(!passar(curta, 2).includes("acordou"));
  const longa = cena({ moradores: [{ x: 6 }] });
  palma(longa, 1);
  assert.ok(passar(longa, 2).includes("acordou"));
});

test("quem acorda vai até o lugar da palma, fareja, volta e dorme de novo", () => {
  // O jogador bate palma na casa 5 e é levado para a 0 em silêncio.
  const jogo = cena({ jogador: 5, moradores: [{ x: 8 }] });
  palma(jogo, 0.5);
  Object.assign(jogo.jogador, { x: 0, de: { x: 0, y: 0 }, para: { x: 0, y: 0 } });
  const morador = jogo.moradores[0];
  passar(jogo, 2.6);
  assert.equal(morador.x, 5);
  assert.equal(morador.estado, "farejando");
  passar(jogo, 5);
  assert.equal(morador.x, 8);
  assert.equal(morador.estado, "dormindo");
});

test("acordado, ele ouve passos de perto e muda de rumo", () => {
  const jogo = cena({ jogador: 3, moradores: [{ x: 6 }] });
  const morador = jogo.moradores[0];
  Object.assign(morador, { estado: "farejando", espera: 9 });
  andarPara(jogo, "direita");
  passar(jogo, 0.1);
  andarPara(jogo, null);
  assert.equal(morador.estado, "indo");
  assert.deepEqual(morador.alvo, { x: 4, y: 0 });
});

test("dormindo, ele não ouve passos", () => {
  const jogo = cena({ jogador: 3, moradores: [{ x: 6 }] });
  andarPara(jogo, "direita");
  passar(jogo, 0.1);
  assert.equal(jogo.moradores[0].estado, "dormindo");
});

test("o imitador repete a palma e atrai os outros para ele", () => {
  const jogo = cena({ jogador: 0, moradores: [{ x: 3, tipo: "imitador", velocidade: 0 }, { x: 8 }] });
  palma(jogo, 0.15);
  const eventos = passar(jogo, 2.5);
  assert.equal(eventos.filter((e) => e === "imitou").length, 1);
  assert.deepEqual(jogo.moradores[1].alvo, { x: 3, y: 0 });
});

test("dois imitadores não ficam respondendo um ao outro", () => {
  const jogo = cena({ moradores: [{ x: 3, tipo: "imitador", velocidade: 0 }, { x: 5, tipo: "imitador", velocidade: 0 }] });
  palma(jogo, 1);
  assert.equal(passar(jogo, 12).filter((e) => e === "imitou").length, 2);
});

test("encostar em um morador custa uma vida e volta ao começo", () => {
  const jogo = cena({ moradores: [{ x: 2 }] });
  andarPara(jogo, "direita");
  const eventos = passar(jogo, 0.5);
  andarPara(jogo, null);
  passar(jogo, 0.1);
  assert.ok(eventos.includes("susto"));
  assert.equal(jogo.vidas, 2);
  assert.equal(jogo.jogador.x, 0);
});

test("três sustos encerram a fase", () => {
  const jogo = cena({ moradores: [{ x: 4 }] });
  andarPara(jogo, "direita");
  passar(jogo, 12);
  assert.equal(jogo.situacao, "perdeu");
  assert.equal(estrelas(jogo), 0);
});

test("parede barra o passo e o encontrão mostra onde ela está", () => {
  const lab = corredor(3);
  lab.direita[0] = true;
  const jogo = cena({ largura: 3, lab });
  andarPara(jogo, "direita");
  assert.ok(passar(jogo, 0.2).includes("batida"));
  assert.equal(jogo.jogador.x, 0);
  assert.ok(jogo.marcas.length > 0);
});

test("o sino responde à palma e é guardado ao passar por ele", () => {
  const jogo = cena({ sinos: [2, 5] });
  palma(jogo);
  assert.ok(passar(jogo, 0.5).includes("sino"));
  andarPara(jogo, "direita");
  assert.ok(passar(jogo, 0.6).includes("pegouSino"));
  assert.deepEqual(jogo.sinos.map((s) => s.pego), [true, false]);
});

test("a saída só abre depois de todos os sinos", () => {
  const jogo = cena({ largura: 6, sinos: [4], saida: 2 });
  andarPara(jogo, "direita");
  passar(jogo, 0.7);
  assert.equal(jogo.situacao, "jogando");
  passar(jogo, 0.6);
  assert.ok(jogo.saidaAberta);
  andarPara(jogo, "esquerda");
  passar(jogo, 1);
  assert.equal(jogo.situacao, "venceu");
  assert.equal(estrelas(jogo), 3);
});

test("susto e palmas demais tiram estrelas", () => {
  const jogo = cena();
  jogo.situacao = "venceu";
  jogo.palmas = jogo.config.palmas + 1;
  assert.equal(estrelas(jogo), 2);
  jogo.sustos = 1;
  assert.equal(estrelas(jogo), 1);
});

test("o labirinto em pé troca largura por altura", () => {
  assert.deepEqual([criarFase(7).lab.largura, criarFase(7).lab.altura], [13, 9]);
  assert.deepEqual([criarFase(7, 1, true).lab.largura, criarFase(7, 1, true).lab.altura], [9, 13]);
});

test("em todas as fases há caminho até os sinos e a saída sem pisar em quem dorme", () => {
  for (let n = 0; n < FASES.length; n++) {
    for (let s = 1; s <= 25; s++) {
      const jogo = criarFase(n, s, s % 2 === 0);
      const dormindo = (x, y) => jogo.moradores.some((m) => m.x === x && m.y === y);
      const distancia = medirDistancias(jogo.lab, jogo.inicio, dormindo);
      for (const c of [...jogo.sinos, jogo.saida]) assert.ok(distancia(c.x, c.y) < Infinity, `fase ${n + 1}, semente ${s}`);
    }
  }
});

test("fase que não existe dá erro", () => {
  assert.throws(() => criarFase(8), RangeError);
});
