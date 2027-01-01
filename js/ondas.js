// O som. Cada onda é um anel de raios que anda reto, bate nas paredes e volta
// mais fraco. Onde um raio bate, a parede ganha uma marca e fica visível.
import { temParede } from "./labirinto.js";

const VELOCIDADE = 8.5; // casas por segundo
const PERDA_NO_ECO = 0.55; // quanto sobra do alcance depois de bater

export function criarOnda({ x, y }, alcance, dono, raios = 200) {
  return {
    dono, // jogador | imitador | sino | saida | passo | batida
    alcance,
    origem: { x, y },
    raios: Array.from({ length: raios }, (_, i) => {
      const a = ((i + 0.5) / raios) * Math.PI * 2;
      return { x, y, dx: Math.cos(a), dy: Math.sin(a), resta: alcance };
    }),
  };
}

// Anda com a onda e devolve os pontos de parede atingidos.
export function avancarOnda(onda, lab, dt) {
  const marcas = [];
  for (const raio of onda.raios) {
    if (raio.resta > 0) andar(raio, lab, VELOCIDADE * dt, onda, marcas);
  }
  return marcas;
}

export const ondaAcabou = (onda) => onda.raios.every((r) => r.resta <= 0);

function andar(raio, lab, falta, onda, marcas) {
  // As casas têm centro em números inteiros e divisas em meios (0.5, 1.5...).
  while (falta > 1e-6 && raio.resta > 0) {
    const cx = Math.round(raio.x);
    const cy = Math.round(raio.y);
    const sx = Math.sign(raio.dx);
    const sy = Math.sign(raio.dy);
    const ateX = sx ? (cx + sx * 0.5 - raio.x) / raio.dx : Infinity;
    const ateY = sy ? (cy + sy * 0.5 - raio.y) / raio.dy : Infinity;
    const passo = Math.min(falta, raio.resta, Math.max(0, Math.min(ateX, ateY)));
    raio.x += raio.dx * passo;
    raio.y += raio.dy * passo;
    raio.resta -= passo;
    falta -= passo;
    if (passo < Math.min(ateX, ateY) - 1e-9) return; // parou antes de chegar à divisa

    const vertical = ateX <= ateY;
    const bateu = temParede(lab, cx, cy, vertical ? sx : 0, vertical ? 0 : sy);
    if (bateu) {
      marcas.push({ x: raio.x, y: raio.y, vertical, forca: Math.min(1, 0.35 + raio.resta / onda.alcance), dono: onda.dono });
      if (vertical) raio.dx *= -1;
      else raio.dy *= -1;
      raio.resta *= PERDA_NO_ECO;
    }
    // Um empurrãozinho tira o raio de cima da divisa, para o lado certo.
    const lado = bateu ? -1 : 1;
    if (vertical) raio.x = cx + sx * (0.5 + lado * 1e-6);
    else raio.y = cy + sy * (0.5 + lado * 1e-6);
  }
}

export function passouPor(onda, ponto, distancia) {
  return onda.raios.some(
    (r) => r.resta > 0 && Math.abs(r.x - ponto.x) < distancia && Math.abs(r.y - ponto.y) < distancia,
  );
}
