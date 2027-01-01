// Regras do jogo, sem nada de tela ou som.
import { FASES } from "./fases.js";
import {
  criarSorteio, DIRECOES, gerarLabirinto, medirDistancias, proximoPasso, temParede,
} from "./labirinto.js";
import { avancarOnda, criarOnda, ondaAcabou, passouPor } from "./ondas.js";

export const VIDAS = 3;
export const ALCANCE_MIN = 2.5;
export const ALCANCE_MAX = 9;
export const TEMPO_DE_CARGA = 0.9; // segundos segurando até a palma mais forte
const TEMPO_DO_PASSO = 0.22;
const ESPERA_DEPOIS_DA_BATIDA = 0.28;
const OUVE_PASSOS_A = 2; // casas de caminho
const TEMPO_FAREJANDO = 1.8;
const DISTANCIA_DO_SUSTO = 0.5;

const TIPOS = {
  dorminhoco: { velocidade: 2.3, demora: 0.7 },
  ligeiro: { velocidade: 3.5, demora: 0.9 },
  imitador: { velocidade: 0, demora: 1.4 },
};

const mesmaCasa = (a, b) => a.x === b.x && a.y === b.y;
const casa = (p) => ({ x: Math.round(p.x), y: Math.round(p.y) });

// emPe troca largura por altura, para o labirinto caber melhor no celular.
export function criarFase(numero, semente = 1, emPe = false) {
  const config = FASES[numero];
  if (!config) throw new RangeError(`Não existe a fase ${numero}`);
  const sorteio = criarSorteio(semente * 1009 + numero);
  const largura = emPe ? config.altura : config.largura;
  const altura = emPe ? config.largura : config.altura;
  let mapa;
  do mapa = montarMapa(config, largura, altura, sorteio);
  while (!mapa);

  return {
    numero,
    config,
    ...mapa,
    tempo: 0,
    situacao: "jogando", // jogando | venceu | perdeu
    vidas: VIDAS,
    sustos: 0,
    palmas: 0,
    jogador: { ...mapa.inicio, de: mapa.inicio, para: mapa.inicio, t: 1, direcao: null, espera: 0, carga: null, protegido: 0 },
    ondas: [],
    marcas: [],
    saidaAberta: false,
    proximoSom: 0,
    eventos: [],
  };
}

// Sorteia um labirinto e os lugares. Devolve null se alguém dormindo fechar a passagem.
function montarMapa(config, largura, altura, sorteio) {
  const lab = gerarLabirinto(largura, altura, sorteio, config.abrir);
  const inicio = { x: 0, y: altura - 1 };
  const distancia = medirDistancias(lab, inicio);
  const casas = [];
  for (let y = 0; y < altura; y++) for (let x = 0; x < largura; x++) casas.push({ x, y });
  embaralhar(casas, sorteio);

  const livres = casas.filter((c) => distancia(c.x, c.y) >= 4);
  const maisLonge = [...livres].sort((a, b) => distancia(b.x, b.y) - distancia(a.x, a.y));
  const saida = maisLonge[Math.floor(sorteio() * 3)];
  const ocupadas = [saida];
  const pegar = (folga) => {
    const escolhida = livres.find((c) => ocupadas.every((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) >= folga));
    if (escolhida) ocupadas.push(escolhida);
    return escolhida;
  };

  const sinos = Array.from({ length: config.sinos }, () => pegar(3) ?? pegar(1));
  const nomes = [
    ...Array(config.dorminhocos).fill("dorminhoco"),
    ...Array(config.ligeiros).fill("ligeiro"),
    ...Array(config.imitadores).fill("imitador"),
  ];
  const moradores = nomes.map((tipo) => ({ tipo, lugar: pegar(2) }));
  if (sinos.includes(undefined) || moradores.some((m) => !m.lugar)) return null;

  const dormindo = (x, y) => moradores.some((m) => mesmaCasa(m.lugar, { x, y }));
  const alcanca = medirDistancias(lab, inicio, dormindo);
  if ([...sinos, saida].some((c) => alcanca(c.x, c.y) === Infinity)) return null;

  return {
    lab,
    inicio,
    saida,
    sinos: sinos.map((c) => ({ ...c, pego: false, vistoHa: Infinity })),
    moradores: moradores.map(({ tipo, lugar }, i) => ({
      id: i, tipo, ...TIPOS[tipo], casa: lugar, ...novoSono(lugar), ronco: sorteio() * 3, vistoHa: Infinity,
    })),
  };
}

const novoSono = (lugar) => ({
  x: lugar.x, y: lugar.y, de: lugar, para: lugar, t: 1, estado: "dormindo", alvo: null, espera: 0,
});

function embaralhar(lista, sorteio) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
}

// ---------- O que a pessoa pode fazer ----------

export function andarPara(jogo, direcao) {
  jogo.jogador.direcao = direcao ? DIRECOES[direcao] : null;
}

export function prepararPalma(jogo) {
  if (jogo.situacao === "jogando" && jogo.jogador.carga === null) jogo.jogador.carga = 0;
}

export function soltarPalma(jogo) {
  const { jogador } = jogo;
  if (jogador.carga === null || jogo.situacao !== "jogando") return;
  const alcance = alcanceDaCarga(jogador.carga);
  jogador.carga = null;
  jogo.palmas++;
  jogo.ondas.push(criarOnda(jogador, alcance, "jogador"));
  jogo.eventos.push({ tipo: "palma", forca: alcance / ALCANCE_MAX });
}

export const alcanceDaCarga = (carga) =>
  ALCANCE_MIN + (ALCANCE_MAX - ALCANCE_MIN) * Math.min(1, carga / TEMPO_DE_CARGA);

// ---------- Passagem do tempo ----------

export function avancar(jogo, dt) {
  if (jogo.situacao !== "jogando") return jogo;
  jogo.tempo += dt;
  const { jogador } = jogo;
  if (jogador.carga !== null) jogador.carga += dt;
  jogador.protegido = Math.max(0, jogador.protegido - dt);

  moverJogador(jogo, dt);
  moverOndas(jogo, dt);
  for (const morador of jogo.moradores) moverMorador(jogo, morador, dt);
  tocarSaida(jogo, dt);
  recolherSinos(jogo, dt);
  conferirSusto(jogo);
  conferirSaida(jogo);
  return jogo;
}

// Quem usa as regras lê os eventos de uma vez e esvazia a lista.
export function colherEventos(jogo) {
  return jogo.eventos.splice(0);
}

function deslizar(ser, dt, tempoPorCasa) {
  ser.t = Math.min(1, ser.t + dt / tempoPorCasa);
  ser.x = ser.de.x + (ser.para.x - ser.de.x) * ser.t;
  ser.y = ser.de.y + (ser.para.y - ser.de.y) * ser.t;
  return ser.t === 1;
}

function moverJogador(jogo, dt) {
  const { jogador, lab } = jogo;
  jogador.espera = Math.max(0, jogador.espera - dt);
  if (!deslizar(jogador, dt, TEMPO_DO_PASSO) || !jogador.direcao || jogador.espera > 0) return;
  const d = jogador.direcao;
  const aqui = jogador.para;
  if (temParede(lab, aqui.x, aqui.y, d.x, d.y)) {
    // Dar de cara com a parede também mostra onde ela está.
    jogador.espera = ESPERA_DEPOIS_DA_BATIDA;
    jogo.ondas.push(criarOnda(jogador, 0.9, "batida", 40));
    jogo.eventos.push({ tipo: "batida" });
    return;
  }
  jogador.de = aqui;
  jogador.para = { x: aqui.x + d.x, y: aqui.y + d.y };
  jogador.t = 0;
  jogo.eventos.push({ tipo: "passo" });
  ouvirPassos(jogo);
}

function ouvirPassos(jogo) {
  const distancia = medirDistancias(jogo.lab, jogo.jogador.para);
  for (const m of jogo.moradores) {
    if (m.estado === "dormindo" || m.estado === "acordando" || m.tipo === "imitador") continue;
    if (distancia(m.para.x, m.para.y) <= OUVE_PASSOS_A) {
      m.alvo = jogo.jogador.para;
      m.estado = "indo";
    }
  }
}

function moverOndas(jogo, dt) {
  for (const marca of jogo.marcas) marca.idade += dt;
  jogo.marcas = jogo.marcas.filter((m) => m.idade < jogo.config.memoria);
  for (const onda of jogo.ondas) {
    for (const marca of avancarOnda(onda, jogo.lab, dt)) jogo.marcas.push({ ...marca, idade: 0 });
    if (onda.dono === "jogador" || onda.dono === "imitador") escutar(jogo, onda);
  }
  jogo.ondas = jogo.ondas.filter((onda) => !ondaAcabou(onda));
}

function escutar(jogo, onda) {
  onda.ouvidaPor ??= new Set();
  for (const morador of jogo.moradores) {
    if (onda.ouvidaPor.has(morador) || !passouPor(onda, morador, 0.3)) continue;
    onda.ouvidaPor.add(morador);
    morador.vistoHa = 0;
    if (morador.tipo === "imitador") {
      // Só repete a palma da pessoa. Sem isso, dois imitadores nunca parariam.
      if (onda.dono === "jogador" && morador.estado === "dormindo") acordar(jogo, morador, null);
    } else {
      acordar(jogo, morador, casa(onda.origem));
    }
  }
  if (onda.dono !== "jogador") return;
  for (const sino of jogo.sinos) {
    if (sino.pego || onda.ouvidaPor.has(sino) || !passouPor(onda, sino, 0.3)) continue;
    onda.ouvidaPor.add(sino);
    sino.vistoHa = 0;
    jogo.ondas.push(criarOnda(sino, 1.6, "sino", 60));
    jogo.eventos.push({ tipo: "sino" });
  }
}

function acordar(jogo, morador, alvo) {
  morador.alvo = alvo;
  if (morador.estado === "dormindo") {
    morador.estado = "acordando";
    morador.espera = morador.demora;
    jogo.eventos.push({ tipo: "acordou", morador });
  } else if (morador.estado !== "acordando") {
    morador.estado = "indo";
  }
}

function moverMorador(jogo, m, dt) {
  m.vistoHa += dt;
  if (m.estado === "dormindo") {
    m.ronco -= dt;
    if (m.ronco <= 0) {
      m.ronco = 3.2;
      jogo.eventos.push({ tipo: "ronco", morador: m });
    }
    return;
  }
  if (m.estado === "acordando" || m.estado === "farejando") {
    m.espera -= dt;
    if (m.espera > 0) return;
    if (m.tipo === "imitador") {
      jogo.ondas.push(criarOnda(m, 6, "imitador"));
      jogo.eventos.push({ tipo: "imitou", morador: m });
      m.estado = "dormindo";
      return;
    }
    m.estado = m.estado === "acordando" ? "indo" : "voltando";
  }
  if (!deslizar(m, dt, 1 / m.velocidade)) return;

  const destino = m.estado === "voltando" ? m.casa : m.alvo;
  if (mesmaCasa(m.para, destino)) {
    if (m.estado === "voltando") {
      Object.assign(m, novoSono(m.casa));
    } else {
      m.estado = "farejando";
      m.espera = TEMPO_FAREJANDO;
    }
    return;
  }
  const d = proximoPasso(jogo.lab, m.para, destino);
  m.de = m.para;
  m.para = { x: m.para.x + d.x, y: m.para.y + d.y };
  m.t = 0;
  m.vistoHa = 0;
  jogo.ondas.push(criarOnda(m.de, 0.75, "passo", 32));
  jogo.eventos.push({ tipo: "passoMorador", morador: m });
}

function recolherSinos(jogo, dt) {
  for (const sino of jogo.sinos) {
    sino.vistoHa += dt;
    if (sino.pego || !encostou(jogo.jogador, sino)) continue;
    sino.pego = true;
    jogo.eventos.push({ tipo: "pegouSino", ordem: jogo.sinos.filter((s) => s.pego).length });
    if (jogo.sinos.every((s) => s.pego)) {
      jogo.saidaAberta = true;
      jogo.eventos.push({ tipo: "saidaAberta" });
    }
  }
}

const encostou = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 0.35;

// Aberta, a saída toca sozinha: é só seguir o som.
function tocarSaida(jogo, dt) {
  if (!jogo.saidaAberta) return;
  jogo.proximoSom -= dt;
  if (jogo.proximoSom > 0) return;
  jogo.proximoSom = 2.2;
  jogo.ondas.push(criarOnda(jogo.saida, 3, "saida", 90));
  jogo.eventos.push({ tipo: "chamadoDaSaida" });
}

function conferirSusto(jogo) {
  const { jogador } = jogo;
  if (jogador.protegido > 0) return;
  const morador = jogo.moradores.find((m) => Math.hypot(m.x - jogador.x, m.y - jogador.y) < DISTANCIA_DO_SUSTO);
  if (!morador) return;
  jogo.vidas--;
  jogo.sustos++;
  jogo.eventos.push({ tipo: "susto", x: jogador.x, y: jogador.y });
  if (jogo.vidas === 0) {
    jogo.situacao = "perdeu";
    return;
  }
  // Volta ao começo, e todo mundo volta a dormir. Os sinos já pegos ficam.
  const { inicio } = jogo;
  Object.assign(jogador, { ...inicio, de: inicio, para: inicio, t: 1, espera: 0.4, carga: null, protegido: 0.8 });
  for (const m of jogo.moradores) Object.assign(m, novoSono(m.casa));
  jogo.ondas = [];
}

function conferirSaida(jogo) {
  if (jogo.situacao === "jogando" && jogo.saidaAberta && encostou(jogo.jogador, jogo.saida)) {
    jogo.situacao = "venceu";
  }
}

// Uma por sair, uma por não levar susto e uma por não passar do limite de palmas.
export function estrelas(jogo) {
  if (jogo.situacao !== "venceu") return 0;
  return 1 + (jogo.sustos === 0) + (jogo.palmas <= jogo.config.palmas);
}
