import assert from "node:assert/strict";
import { test } from "node:test";
import { criarSorteio, DIRECOES, gerarLabirinto, medirDistancias, proximoPasso, temParede } from "../js/labirinto.js";
import { avancarOnda, criarOnda, ondaAcabou, passouPor } from "../js/ondas.js";
import { corredor } from "./apoio.js";

const gerar = (semente, abrir = 0) => gerarLabirinto(9, 7, criarSorteio(semente), abrir);
const contarAbertas = (lab) => {
  let total = 0;
  for (let y = 0; y < lab.altura; y++) {
    for (let x = 0; x < lab.largura; x++) total += !temParede(lab, x, y, 1, 0) + !temParede(lab, x, y, 0, 1);
  }
  return total;
};

test("toda casa do labirinto pode ser alcançada", () => {
  for (let s = 1; s <= 30; s++) {
    const distancia = medirDistancias(gerar(s), { x: 0, y: 0 });
    for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) assert.ok(distancia(x, y) < Infinity);
  }
});

test("a mesma semente gera o mesmo labirinto", () => {
  assert.deepEqual(gerar(5), gerar(5));
  assert.notDeepEqual(gerar(5), gerar(6));
});

test("abrir becos cria caminhos a mais", () => {
  assert.equal(contarAbertas(gerar(3, 0)), 9 * 7 - 1);
  assert.ok(contarAbertas(gerar(3, 1)) > 9 * 7 - 1);
});

test("a parede é a mesma vista dos dois lados, e a borda é fechada", () => {
  const lab = gerar(2);
  for (let x = 0; x < 8; x++) assert.equal(temParede(lab, x, 3, 1, 0), temParede(lab, x + 1, 3, -1, 0));
  assert.equal(temParede(lab, 0, 0, -1, 0), true);
  assert.equal(temParede(lab, 8, 6, 0, 1), true);
});

test("o próximo passo segue o caminho mais curto e respeita casas bloqueadas", () => {
  const lab = corredor(5);
  assert.equal(proximoPasso(lab, { x: 0, y: 0 }, { x: 4, y: 0 }), DIRECOES.direita);
  assert.equal(proximoPasso(lab, { x: 4, y: 0 }, { x: 4, y: 0 }), null);
  assert.equal(proximoPasso(lab, { x: 0, y: 0 }, { x: 4, y: 0 }, (x) => x === 2), null);
});

test("nenhum raio de som atravessa parede nem sai do labirinto", () => {
  for (let s = 1; s <= 10; s++) {
    const lab = gerar(s, 0.5);
    const onda = criarOnda({ x: 4, y: 3 }, 9, "jogador");
    while (!ondaAcabou(onda)) {
      const antes = onda.raios.map((r) => ({ x: Math.round(r.x), y: Math.round(r.y) }));
      avancarOnda(onda, lab, 1 / 60);
      onda.raios.forEach((r, i) => {
        assert.ok(r.x > -0.51 && r.x < 8.51 && r.y > -0.51 && r.y < 6.51, "saiu do labirinto");
        const dx = Math.round(r.x) - antes[i].x;
        const dy = Math.round(r.y) - antes[i].y;
        if (Math.abs(dx) + Math.abs(dy) === 1) assert.equal(temParede(lab, antes[i].x, antes[i].y, dx, dy), false);
      });
    }
  }
});

test("o som marca a parede onde bate e volta mais fraco", () => {
  const onda = criarOnda({ x: 0, y: 0 }, 5, "jogador", 4);
  Object.assign(onda.raios[0], { dx: 1, dy: 0 });
  onda.raios.length = 1;
  const marcas = avancarOnda(onda, corredor(3), 0.4);
  assert.equal(marcas.length, 1);
  assert.ok(Math.abs(marcas[0].x - 2.5) < 1e-6);
  assert.equal(onda.raios[0].dx, -1);
  assert.ok(onda.raios[0].resta < 2.5 * 0.56);
});

test("a onda só passa por quem está no alcance", () => {
  const alcancou = (alcance) => {
    const onda = criarOnda({ x: 0, y: 0 }, alcance, "jogador");
    let passou = false;
    while (!ondaAcabou(onda)) {
      avancarOnda(onda, corredor(10), 1 / 60);
      passou ||= passouPor(onda, { x: 6, y: 0 }, 0.3);
    }
    return passou;
  };
  assert.equal(alcancou(3), false);
  assert.equal(alcancou(8), true);
});
