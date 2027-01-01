// Desenha o que o som revelou. Cada marca de parede é um traço curto,
// então o labirinto aparece como um desenho a giz, e some do mesmo jeito.
import { temParede } from "./labirinto.js";
import { ALCANCE_MAX, alcanceDaCarga } from "./regras.js";

const COR = {
  fundo: "#f5bd2a", tinta: "#1d1a3a", claro: "#fff8e3", alerta: "#d3261a", chao: "#eab01c", pele: "#1f6f8b",
};
const COR_DO_SOM = {
  jogador: COR.tinta, batida: COR.tinta, sino: COR.claro, saida: COR.claro, passo: COR.alerta, imitador: COR.alerta,
};

export function criarDesenho(tela) {
  const g = tela.getContext("2d");
  let escala = 40;
  let densidade = 1;
  let efeitos = [];

  function ajustar(lab) {
    const { clientWidth: largura, clientHeight: altura } = tela;
    densidade = Math.min(window.devicePixelRatio || 1, 2);
    tela.width = Math.round(largura * densidade);
    tela.height = Math.round(altura * densidade);
    escala = Math.min(largura / (lab.largura + 0.3), altura / (lab.altura + 0.3));
  }

  // Deixa as contas em casas do labirinto: 1 é a largura de uma casa.
  function prepararMundo(lab) {
    const k = escala * densidade;
    g.setTransform(
      k, 0, 0, k,
      tela.width / 2 - ((lab.largura - 1) / 2) * k,
      tela.height / 2 - ((lab.altura - 1) / 2) * k,
    );
  }

  function pintar(jogo, { tempo, dt, revelar = 0 }) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, tela.width, tela.height);
    prepararMundo(jogo.lab);
    g.lineCap = "round";
    g.lineJoin = "round";
    pintarChao(jogo);
    for (const onda of jogo.ondas) pintarOnda(onda);
    pintarMarcas(jogo);
    if (revelar) pintarMapa(jogo, revelar);
    for (const sino of jogo.sinos) pintarSino(sino, tempo, revelar);
    pintarSaida(jogo, tempo, revelar);
    for (const morador of jogo.moradores) pintarMorador(morador, tempo, revelar);
    pintarJogador(jogo, tempo);
    pintarEfeitos(dt);
  }

  function pintarChao({ lab }) {
    g.fillStyle = COR.chao;
    g.beginPath();
    g.roundRect(-0.5, -0.5, lab.largura, lab.altura, 0.12);
    g.fill();
    // Um ponto por casa ajuda a medir as distâncias sem entregar as paredes.
    g.fillStyle = "rgb(29 26 58 / .2)";
    for (let y = 0; y < lab.altura; y++) {
      for (let x = 0; x < lab.largura; x++) {
        g.beginPath();
        g.arc(x, y, 0.035, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function pintarOnda(onda) {
    const { raios, alcance, dono } = onda;
    g.strokeStyle = COR_DO_SOM[dono];
    g.lineWidth = dono === "jogador" || dono === "imitador" ? 0.07 : 0.045;
    for (let i = 0; i < raios.length; i++) {
      const a = raios[i];
      const b = raios[(i + 1) % raios.length];
      // Raios vizinhos que bateram em paredes diferentes não são mais ligados.
      if (a.resta <= 0 || b.resta <= 0 || Math.hypot(a.x - b.x, a.y - b.y) > 0.45) continue;
      g.globalAlpha = Math.min(0.85, (a.resta / alcance) * 1.1);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function pintarMarcas({ marcas, config }) {
    g.lineWidth = 0.1;
    for (const m of marcas) {
      const resta = 1 - m.idade / config.memoria;
      g.globalAlpha = m.forca * Math.min(1, resta * 1.6) * (m.dono === "passo" ? 0.5 : 0.8);
      g.strokeStyle = COR_DO_SOM[m.dono];
      g.beginPath();
      g.moveTo(m.x - (m.vertical ? 0 : 0.07), m.y - (m.vertical ? 0.07 : 0));
      g.lineTo(m.x + (m.vertical ? 0 : 0.07), m.y + (m.vertical ? 0.07 : 0));
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // No fim da fase, o labirinto inteiro aparece.
  function pintarMapa({ lab }, forca) {
    g.globalAlpha = forca;
    g.strokeStyle = COR.tinta;
    g.lineWidth = 0.1;
    g.beginPath();
    for (let y = 0; y < lab.altura; y++) {
      for (let x = 0; x < lab.largura; x++) {
        if (temParede(lab, x, y, 1, 0)) {
          g.moveTo(x + 0.5, y - 0.5);
          g.lineTo(x + 0.5, y + 0.5);
        }
        if (temParede(lab, x, y, 0, 1)) {
          g.moveTo(x - 0.5, y + 0.5);
          g.lineTo(x + 0.5, y + 0.5);
        }
      }
    }
    g.rect(-0.5, -0.5, lab.largura, lab.altura);
    g.stroke();
    g.globalAlpha = 1;
  }

  function pintarSino(sino, tempo, revelar) {
    const forca = sino.pego ? 0 : Math.max(revelar, Math.min(1, 1.6 - sino.vistoHa / 4));
    if (forca <= 0) return;
    g.save();
    g.globalAlpha = forca;
    g.translate(sino.x, sino.y);
    g.rotate(sino.vistoHa < 1.2 ? Math.sin(tempo * 22) * 0.3 * (1.2 - sino.vistoHa) : 0);
    g.fillStyle = COR.claro;
    g.strokeStyle = COR.tinta;
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(-0.24, 0.14);
    g.quadraticCurveTo(-0.15, 0.06, -0.15, -0.06);
    g.arc(0, -0.08, 0.15, Math.PI, 0);
    g.quadraticCurveTo(0.15, 0.06, 0.24, 0.14);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = COR.tinta;
    g.beginPath();
    g.arc(0, 0.2, 0.055, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function pintarSaida({ saida, saidaAberta }, tempo, revelar) {
    if (!saidaAberta && !revelar) return;
    g.save();
    g.globalAlpha = saidaAberta ? 1 : revelar * 0.5;
    g.translate(saida.x, saida.y);
    g.fillStyle = COR.tinta;
    g.beginPath();
    g.moveTo(-0.24, 0.32);
    g.lineTo(-0.24, -0.08);
    g.arc(0, -0.08, 0.24, Math.PI, 0);
    g.lineTo(0.24, 0.32);
    g.closePath();
    g.fill();
    g.fillStyle = COR.claro;
    g.globalAlpha *= 0.75 + 0.25 * Math.sin(tempo * 4);
    g.beginPath();
    g.moveTo(-0.14, 0.32);
    g.lineTo(-0.14, -0.06);
    g.arc(0, -0.06, 0.14, Math.PI, 0);
    g.lineTo(0.14, 0.32);
    g.closePath();
    g.fill();
    g.restore();
  }

  function pintarMorador(m, tempo, revelar) {
    const acordado = m.estado !== "dormindo";
    // Aparece quando o som passa por ele ou quando os próprios passos o entregam.
    const forca = Math.max(revelar, Math.min(1, 1.5 - m.vistoHa / 1.6));
    if (forca <= 0) return;
    const r = m.tipo === "ligeiro" ? 0.24 : 0.3;
    const passo = acordado ? Math.sin(tempo * 14) : 0;
    g.save();
    g.globalAlpha = forca;
    g.translate(m.x, m.y);
    g.strokeStyle = COR.tinta;
    g.fillStyle = COR.tinta;
    g.lineWidth = 0.06;

    if (m.tipo === "ligeiro") {
      for (const lado of [-1, 1]) {
        g.beginPath();
        g.moveTo(lado * 0.1, 0.1);
        g.lineTo(lado * (0.2 + 0.05 * passo * lado), 0.25);
        g.lineTo(lado * 0.17, 0.4);
        g.stroke();
      }
    }
    // Orelhas enormes: aqui todo mundo ouve muito bem.
    for (const lado of [-1, 1]) {
      g.beginPath();
      g.ellipse(lado * r * 0.75, -r * 0.95, r * 0.34, r * (acordado ? 0.72 : 0.5), lado * (acordado ? 0.3 : 1), 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.ellipse(0, acordado ? 0 : 0.06, r, r * (acordado ? 0.95 : 0.78 + 0.05 * Math.sin(tempo * 2)), 0, 0, Math.PI * 2);
    g.fill();

    if (m.tipo === "imitador") {
      g.fillStyle = COR.alerta;
      const abre = m.estado === "acordando" ? 0.11 + 0.03 * passo : 0.05;
      g.beginPath();
      g.ellipse(0, 0.08, 0.15, abre, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = COR.fundo;
    g.lineWidth = 0.035;
    for (const lado of [-1, 1]) {
      g.beginPath();
      if (acordado) {
        g.fillStyle = COR.claro;
        g.arc(lado * r * 0.38, -r * 0.2, r * 0.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = COR.alerta;
        g.beginPath();
        g.arc(lado * r * 0.38, -r * 0.2, r * 0.09, 0, Math.PI * 2);
        g.fill();
      } else {
        g.arc(lado * r * 0.38, -r * 0.1, r * 0.17, 0, Math.PI);
        g.stroke();
      }
    }
    g.restore();
  }

  function pintarJogador(jogo, tempo) {
    const { jogador } = jogo;
    const carga = jogador.carga;
    g.save();
    if (jogador.protegido > 0) g.globalAlpha = 0.5 + 0.4 * Math.sin(tempo * 20);
    g.translate(jogador.x, jogador.y);
    if (carga !== null) {
      // O anel mostra até onde o som iria se a palma fosse agora.
      g.strokeStyle = COR.tinta;
      g.lineWidth = 0.04;
      g.setLineDash([0.12, 0.12]);
      g.globalAlpha = 0.25 + 0.3 * (alcanceDaCarga(carga) / ALCANCE_MAX);
      g.beginPath();
      g.arc(0, 0, alcanceDaCarga(carga), 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 1;
    }
    const pulo = jogador.t < 1 ? Math.sin(jogador.t * Math.PI) * 0.06 : 0;
    g.translate(0, -pulo);
    g.fillStyle = COR.pele;
    g.strokeStyle = COR.tinta;
    g.lineWidth = 0.05;
    g.beginPath();
    g.ellipse(0, 0, 0.23, 0.26, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = COR.claro;
    for (const lado of [-1, 1]) {
      g.beginPath();
      g.arc(lado * 0.085, -0.07, 0.055, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = COR.tinta;
    const olha = jogador.direcao ?? { x: 0, y: 0 };
    for (const lado of [-1, 1]) {
      g.beginPath();
      g.arc(lado * 0.085 + olha.x * 0.025, -0.07 + olha.y * 0.025, 0.028, 0, Math.PI * 2);
      g.fill();
    }
    // As mãos se afastam enquanto a palma carrega.
    const abertura = carga === null ? 0.1 : 0.16 + 0.16 * Math.min(1, carga / 0.9);
    g.fillStyle = COR.claro;
    for (const lado of [-1, 1]) {
      g.beginPath();
      g.ellipse(lado * abertura, 0.13, 0.07, 0.1, lado * 0.4, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.restore();
  }

  // Avisos curtos que sobem e somem: "z" de quem ronca, "?!" de quem acorda.
  function escrever(x, y, texto, cor = COR.tinta, tamanho = 0.34) {
    efeitos.push({ x, y: y - 0.3, texto, cor, tamanho, vida: 1 });
  }

  function pintarEfeitos(dt) {
    efeitos = efeitos.filter((e) => (e.vida -= dt * 0.8) > 0);
    g.textAlign = "center";
    for (const e of efeitos) {
      e.y -= dt * 0.35;
      g.globalAlpha = Math.min(1, e.vida * 1.6);
      g.fillStyle = e.cor;
      g.font = `700 ${e.tamanho}px "Trebuchet MS", sans-serif`;
      g.fillText(e.texto, e.x + Math.sin(e.vida * 9) * 0.05, e.y);
    }
    g.globalAlpha = 1;
  }

  const limpar = () => { efeitos = []; };

  return { ajustar, pintar, escrever, limpar };
}
