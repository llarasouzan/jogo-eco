// O labirinto: casas quadradas com paredes finas entre elas.

export const DIRECOES = {
  cima: { x: 0, y: -1 },
  direita: { x: 1, y: 0 },
  baixo: { x: 0, y: 1 },
  esquerda: { x: -1, y: 0 },
};

// Sorteio que se repete quando a semente é a mesma.
export function criarSorteio(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dentro = (lab, x, y) => x >= 0 && y >= 0 && x < lab.largura && y < lab.altura;
const indice = (lab, x, y) => y * lab.largura + x;

// Cada casa guarda a parede da direita e a de baixo. As outras duas são dos vizinhos.
export function temParede(lab, x, y, dx, dy) {
  if (!dentro(lab, x, y) || !dentro(lab, x + dx, y + dy)) return true;
  if (dx === 1) return lab.direita[indice(lab, x, y)];
  if (dx === -1) return lab.direita[indice(lab, x - 1, y)];
  if (dy === 1) return lab.baixo[indice(lab, x, y)];
  return lab.baixo[indice(lab, x, y - 1)];
}

function derrubar(lab, x, y, dx, dy) {
  if (dx === 1) lab.direita[indice(lab, x, y)] = false;
  else if (dx === -1) lab.direita[indice(lab, x - 1, y)] = false;
  else if (dy === 1) lab.baixo[indice(lab, x, y)] = false;
  else lab.baixo[indice(lab, x, y - 1)] = false;
}

export function gerarLabirinto(largura, altura, sorteio, abrir = 0) {
  const total = largura * altura;
  const lab = { largura, altura, direita: Array(total).fill(true), baixo: Array(total).fill(true) };
  const sortear = (lista) => lista[Math.floor(sorteio() * lista.length)];

  // Cava um caminho até não ter para onde ir, volta e tenta de novo.
  const visitadas = new Set([0]);
  const pilha = [{ x: 0, y: 0 }];
  while (pilha.length) {
    const { x, y } = pilha.at(-1);
    const opcoes = Object.values(DIRECOES).filter(
      (d) => dentro(lab, x + d.x, y + d.y) && !visitadas.has(indice(lab, x + d.x, y + d.y)),
    );
    if (!opcoes.length) {
      pilha.pop();
      continue;
    }
    const d = sortear(opcoes);
    derrubar(lab, x, y, d.x, d.y);
    visitadas.add(indice(lab, x + d.x, y + d.y));
    pilha.push({ x: x + d.x, y: y + d.y });
  }

  // Abre alguns becos, para sempre haver mais de um caminho.
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      const fechadas = Object.values(DIRECOES).filter((d) => temParede(lab, x, y, d.x, d.y));
      if (fechadas.length < 3 || sorteio() > abrir) continue;
      const d = sortear(fechadas.filter((f) => dentro(lab, x + f.x, y + f.y)));
      derrubar(lab, x, y, d.x, d.y);
    }
  }
  return lab;
}

// Distância em passos, a partir de uma casa, para todas as outras.
export function medirDistancias(lab, origem, bloqueada = () => false) {
  const distancias = Array(lab.largura * lab.altura).fill(Infinity);
  distancias[indice(lab, origem.x, origem.y)] = 0;
  const fila = [origem];
  for (const { x, y } of fila) {
    for (const d of Object.values(DIRECOES)) {
      const nx = x + d.x;
      const ny = y + d.y;
      if (temParede(lab, x, y, d.x, d.y) || bloqueada(nx, ny)) continue;
      if (distancias[indice(lab, nx, ny)] !== Infinity) continue;
      distancias[indice(lab, nx, ny)] = distancias[indice(lab, x, y)] + 1;
      fila.push({ x: nx, y: ny });
    }
  }
  return (x, y) => distancias[indice(lab, x, y)];
}

// Próxima direção no caminho mais curto, ou null se já chegou ou não há caminho.
export function proximoPasso(lab, de, para, bloqueada) {
  const ate = medirDistancias(lab, para, bloqueada);
  let melhor = null;
  let menor = ate(de.x, de.y);
  if (menor === Infinity) {
    // A própria casa pode estar bloqueada. O que importa é ter um vizinho livre.
    if (!bloqueada?.(de.x, de.y)) return null;
  }
  for (const d of Object.values(DIRECOES)) {
    if (temParede(lab, de.x, de.y, d.x, d.y)) continue;
    const distancia = ate(de.x + d.x, de.y + d.y);
    if (distancia < menor) {
      menor = distancia;
      melhor = d;
    }
  }
  return melhor;
}
