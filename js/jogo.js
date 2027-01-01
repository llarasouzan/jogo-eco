// Liga as regras à tela: controles, laço do jogo, telas e progresso salvo.
import { criarDesenho } from "./desenho.js";
import { FASES } from "./fases.js";
import {
  andarPara, avancar, colherEventos, criarFase, estrelas, prepararPalma, soltarPalma, VIDAS,
} from "./regras.js";
import { definirSom, iniciarSom, tocar } from "./som.js";

const PASSO = 1 / 60;
const CHAVE = "eco";
const $ = (id) => document.getElementById(id);

const tela = $("tela");
const desenho = criarDesenho(tela);

export let partida = null;
let modo = "inicio"; // inicio | jogando | pausa | fim
let acumulado = 0;
let ultimo = performance.now();
let tempoTotal = 0;
let revelar = 0;
let focarAviso;
let direcoes = []; // teclas apertadas; vale a última

const progresso = lerProgresso();

function lerProgresso() {
  const novo = { liberadas: 1, estrelas: [], som: true };
  try {
    return { ...novo, ...JSON.parse(localStorage.getItem(CHAVE)) };
  } catch {
    return novo;
  }
}

function salvarProgresso() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(progresso));
  } catch {
    // Sem espaço ou em aba restrita: o jogo continua, só não guarda.
  }
}

// ---------- Painel ----------

const sinoPequeno = (pego) =>
  `<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M4 19q3-3 3-8a6 6 0 0 1 12 0q0 5 3 8zM11 22h4" fill="${pego ? "#fff8e3" : "none"}" stroke="#1d1a3a" stroke-width="2"/></svg>`;
const carinha = (viva) =>
  `<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="10" fill="${viva ? "#1f6f8b" : "none"}" stroke="#1d1a3a" stroke-width="2" ${viva ? "" : 'stroke-dasharray="3 4"'}/>${
    viva ? '<circle cx="9.500" cy="11" r="2.300" fill="#fff8e3"/><circle cx="16.500" cy="11" r="2.300" fill="#fff8e3"/>' : ""
  }</svg>`;
const estrela = (acesa) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 1 3.200 7.300 7.800.8-5.900 5.200L18.800 22 12 18l-6.800 4 1.700-7.700L1 9.100l7.800-.8z" fill="${acesa ? "#f5bd2a" : "none"}" stroke="#f5bd2a" stroke-width="1.500"/></svg>`;

function atualizarPainel() {
  const { numero, config, sinos, vidas, palmas } = partida;
  const pegos = sinos.filter((s) => s.pego).length;
  $("nome-fase").textContent = `Fase ${numero + 1}: ${config.nome}`;
  $("sinos").innerHTML = sinoPequeno(true).repeat(pegos) + sinoPequeno(false).repeat(sinos.length - pegos);
  $("sinos").setAttribute("aria-label", `${pegos} de ${sinos.length} sinos`);
  $("vidas").innerHTML = carinha(true).repeat(vidas) + carinha(false).repeat(VIDAS - vidas);
  $("vidas").setAttribute("aria-label", `${vidas} de ${VIDAS} vidas`);
  $("palmas").textContent = `${palmas} ${palmas === 1 ? "palma" : "palmas"}`;
}

function atualizarInicio() {
  $("botao-jogar").textContent = progresso.liberadas > 1 ? "Continuar" : "Começar";
  $("lista-fases").replaceChildren(
    ...FASES.map((fase, i) => {
      const item = document.createElement("li");
      const botao = document.createElement("button");
      const ganhas = progresso.estrelas[i] ?? 0;
      botao.type = "button";
      botao.disabled = i >= progresso.liberadas;
      botao.innerHTML = `${i + 1}<small aria-hidden="true">${"★".repeat(ganhas)}</small>`;
      botao.setAttribute("aria-label", `Fase ${i + 1}, ${fase.nome}, ${ganhas} de 3 estrelas`);
      botao.addEventListener("click", () => comecar(i));
      item.append(botao);
      return item;
    }),
  );
}

// ---------- Troca de telas ----------

function mostrar(novoModo) {
  modo = novoModo;
  $("inicio").hidden = modo !== "inicio";
  $("jogo").hidden = modo === "inicio";
  $("aviso").hidden = modo !== "pausa" && modo !== "fim";
  $("botao-pausa").disabled = modo !== "jogando";
}

function comecar(numero) {
  iniciarSom();
  const emPe = window.innerHeight > window.innerWidth;
  partida = criarFase(numero, Math.floor(Math.random() * 1e6) + 1, emPe);
  revelar = 0;
  acumulado = 0;
  soltarTudo();
  desenho.limpar();
  mostrar("jogando");
  atualizarPainel();
  $("dica").textContent = partida.config.dica;
  desenho.ajustar(partida.lab);
  tela.focus();
}

function voltarAoInicio() {
  partida = null;
  atualizarInicio();
  mostrar("inicio");
  $("botao-jogar").focus();
}

function avisar({ titulo, texto, botao, acao, conquistas = [] }) {
  $("aviso-titulo").textContent = titulo;
  $("aviso-texto").textContent = texto;
  $("aviso-estrelas").innerHTML = conquistas.map(([nome, ganhou]) => `<li>${estrela(ganhou)}${nome}</li>`).join("");
  $("aviso-principal").textContent = botao;
  $("aviso-principal").onclick = acao;
  // Quem ainda aperta espaço quando a partida acaba pularia este aviso sem ler.
  clearTimeout(focarAviso);
  focarAviso = setTimeout(() => $("aviso").hidden || $("aviso-principal").focus(), modo === "fim" ? 700 : 0);
}

function pausar() {
  if (modo !== "jogando") return;
  soltarTudo();
  mostrar("pausa");
  avisar({ titulo: "Pausa", texto: "Silêncio total.", botao: "Continuar", acao: continuar });
}

function continuar() {
  mostrar("jogando");
  tela.focus();
}

function encerrar() {
  const { numero, sinos, palmas, sustos, config } = partida;
  soltarTudo();
  $("dica").textContent = "";
  mostrar("fim");
  if (partida.situacao === "perdeu") {
    tocar({ tipo: "perdeu" });
    const pegos = sinos.filter((s) => s.pego).length;
    avisar({
      titulo: "Pegaram você",
      texto: `Foram três sustos, com ${pegos} de ${sinos.length} sinos. Era este o labirinto.`,
      botao: "Tentar de novo",
      acao: () => comecar(numero),
    });
    return;
  }

  tocar({ tipo: "venceu" });
  const ultima = numero === FASES.length - 1;
  progresso.estrelas[numero] = Math.max(progresso.estrelas[numero] ?? 0, estrelas(partida));
  progresso.liberadas = Math.max(progresso.liberadas, Math.min(numero + 2, FASES.length));
  salvarProgresso();
  avisar({
    titulo: ultima ? "Silêncio, enfim" : "Você saiu",
    texto: ultima ? "Você atravessou os oito labirintos. Pode aplaudir." : "",
    conquistas: [
      ["Achou a saída", true],
      ["Não levou susto", sustos === 0],
      [`Até ${config.palmas} palmas (você bateu ${palmas})`, palmas <= config.palmas],
    ],
    botao: ultima ? "Jogar a última de novo" : "Próxima fase",
    acao: () => comecar(ultima ? numero : numero + 1),
  });
}

// ---------- Controles ----------

const DIRECAO_DA_TECLA = {
  ArrowUp: "cima", w: "cima", ArrowRight: "direita", d: "direita",
  ArrowDown: "baixo", s: "baixo", ArrowLeft: "esquerda", a: "esquerda",
};
const direcaoDa = (evento) => DIRECAO_DA_TECLA[evento.key.length === 1 ? evento.key.toLowerCase() : evento.key];

function apertar(direcao) {
  direcoes = [...direcoes.filter((d) => d !== direcao), direcao];
  if (modo === "jogando") andarPara(partida, direcao);
}

function soltar(direcao) {
  direcoes = direcoes.filter((d) => d !== direcao);
  if (partida) andarPara(partida, direcoes.at(-1) ?? null);
}

function soltarTudo() {
  direcoes = [];
  if (!partida) return;
  andarPara(partida, null);
  partida.jogador.carga = null;
  for (const botao of document.querySelectorAll(".apertado")) botao.classList.remove("apertado");
}

window.addEventListener("keydown", (evento) => {
  const tecla = evento.key.toLowerCase();
  if (tecla === "p" || tecla === "escape") {
    if (modo === "jogando") pausar();
    else if (modo === "pausa") continuar();
    return;
  }
  if (tecla === "m") return alternarSom();
  // Com o foco em um botão, espaço e setas continuam sendo do botão.
  if (modo !== "jogando" || evento.target.closest("button")) return;
  const direcao = direcaoDa(evento);
  if (!direcao && evento.key !== " ") return;
  evento.preventDefault();
  if (evento.repeat) return;
  if (direcao) apertar(direcao);
  else prepararPalma(partida);
});

window.addEventListener("keyup", (evento) => {
  const direcao = direcaoDa(evento);
  if (direcao) soltar(direcao);
  else if (evento.key === " " && modo === "jogando") soltarPalma(partida);
});

function ligarBotaoDeToque(botao, aoApertar, aoSoltar) {
  botao.addEventListener("pointerdown", (evento) => {
    evento.preventDefault();
    botao.setPointerCapture(evento.pointerId);
    botao.classList.add("apertado");
    aoApertar();
  });
  for (const nome of ["pointerup", "pointercancel"]) {
    botao.addEventListener(nome, () => {
      botao.classList.remove("apertado");
      aoSoltar();
    });
  }
  botao.addEventListener("contextmenu", (evento) => evento.preventDefault());
}

for (const botao of document.querySelectorAll("[data-direcao]")) {
  const { direcao } = botao.dataset;
  ligarBotaoDeToque(botao, () => apertar(direcao), () => soltar(direcao));
}
ligarBotaoDeToque(
  $("botao-palma"),
  () => modo === "jogando" && prepararPalma(partida),
  () => modo === "jogando" && soltarPalma(partida),
);

function alternarSom() {
  progresso.som = !progresso.som;
  salvarProgresso();
  aplicarSom();
}

function aplicarSom() {
  definirSom(progresso.som);
  $("botao-som").textContent = progresso.som ? "Som ligado" : "Som desligado";
  $("botao-som").setAttribute("aria-pressed", progresso.som);
}

$("botao-som").addEventListener("click", () => {
  alternarSom();
  if (modo === "jogando") tela.focus();
});
$("botao-pausa").addEventListener("click", pausar);
$("aviso-inicio").addEventListener("click", voltarAoInicio);
$("botao-jogar").addEventListener("click", () => {
  const semEstrela = FASES.findIndex((_, i) => i < progresso.liberadas && !progresso.estrelas[i]);
  comecar(semEstrela >= 0 ? semEstrela : progresso.liberadas - 1);
});
window.addEventListener("resize", () => partida && desenho.ajustar(partida.lab));
window.addEventListener("blur", soltarTudo);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pausar();
});

// ---------- Laço ----------

const PAINEL_MUDA = new Set(["palma", "pegouSino", "susto"]);

function reagir(evento) {
  tocar(evento);
  const { tipo, morador } = evento;
  if (PAINEL_MUDA.has(tipo)) atualizarPainel();
  if (tipo === "ronco") desenho.escrever(morador.x, morador.y, "z", "#1d1a3a", 0.3);
  if (tipo === "acordou") desenho.escrever(morador.x, morador.y, morador.tipo === "imitador" ? "…" : "?!", "#b01c12", 0.42);
  if (tipo === "susto") desenho.escrever(evento.x, evento.y, "ai!", "#b01c12", 0.5);
  if (tipo === "saidaAberta") $("dica").textContent = "A saída abriu. Siga o som.";
}

function quadro(agora) {
  const dt = Math.min(0.1, (agora - ultimo) / 1000);
  ultimo = agora;
  tempoTotal += dt;
  if (modo === "jogando") {
    // As regras andam sempre em passos iguais, em qualquer velocidade de tela.
    acumulado += dt;
    while (acumulado >= PASSO && modo === "jogando") {
      acumulado -= PASSO;
      avancar(partida, PASSO);
      colherEventos(partida).forEach(reagir);
      if (partida.situacao !== "jogando") encerrar();
    }
  } else if (modo === "fim") {
    revelar = Math.min(1, revelar + dt * 1.2);
  }
  if (partida) desenho.pintar(partida, { tempo: tempoTotal, dt: modo === "pausa" ? 0 : dt, revelar });
  requestAnimationFrame(quadro);
}

aplicarSom();
atualizarInicio();
mostrar("inicio");
requestAnimationFrame(quadro);
