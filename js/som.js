// Todos os sons são criados na hora pelo navegador. Um atraso que se repete
// (o "eco") deixa tudo com som de corredor vazio.
let contexto;
let saida;
let eco;
let ligado = true;

// O navegador só libera o som depois de um clique, toque ou tecla.
export function iniciarSom() {
  if (contexto) return contexto.resume();
  const Contexto = window.AudioContext;
  if (!Contexto) return;
  contexto = new Contexto();
  saida = contexto.createGain();
  saida.gain.value = ligado ? 0.7 : 0;
  saida.connect(contexto.destination);

  eco = contexto.createDelay(1);
  eco.delayTime.value = 0.19;
  const volta = contexto.createGain();
  volta.gain.value = 0.42;
  const abafado = contexto.createBiquadFilter();
  abafado.frequency.value = 1800;
  eco.connect(abafado).connect(volta).connect(eco);
  volta.connect(saida);
}

export function definirSom(valor) {
  ligado = valor;
  if (saida) saida.gain.setTargetAtTime(ligado ? 0.7 : 0, contexto.currentTime, 0.03);
}

function envelope(inicio, volume, ataque, duracao, comEco) {
  const ganho = contexto.createGain();
  ganho.gain.setValueAtTime(0.0001, inicio);
  ganho.gain.exponentialRampToValueAtTime(volume, inicio + ataque);
  ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  ganho.connect(saida);
  if (comEco) ganho.connect(eco);
  return ganho;
}

function nota(frequencia, { tipo = "sine", volume = 0.2, ataque = 0.005, duracao = 0.4, atraso = 0, ate, comEco = false } = {}) {
  const inicio = contexto.currentTime + atraso;
  const oscilador = contexto.createOscillator();
  oscilador.type = tipo;
  oscilador.frequency.setValueAtTime(frequencia, inicio);
  if (ate) oscilador.frequency.exponentialRampToValueAtTime(ate, inicio + duracao);
  oscilador.connect(envelope(inicio, volume, ataque, duracao, comEco));
  oscilador.start(inicio);
  oscilador.stop(inicio + duracao + 0.05);
}

function estalo({ volume, duracao, frequencia, qualidade = 1, atraso = 0, comEco = false }) {
  const inicio = contexto.currentTime + atraso;
  const buffer = contexto.createBuffer(1, Math.ceil(contexto.sampleRate * duracao), contexto.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  const fonte = contexto.createBufferSource();
  fonte.buffer = buffer;
  const filtro = contexto.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = frequencia;
  filtro.Q.value = qualidade;
  fonte.connect(filtro).connect(envelope(inicio, volume, 0.002, duracao, comEco));
  fonte.start(inicio);
}

// Um sino soa como sino porque as notas que o formam não são múltiplas exatas.
function sino(base, volume, atraso = 0) {
  [1, 2.76, 5.4].forEach((m, i) => nota(base * m, { volume: volume / (i + 1), duracao: 1.2 / (i + 1), atraso, comEco: true }));
}

const ESCALA = [523, 587, 698, 784, 880];

const SONS = {
  palma({ forca }) {
    // Uma palma são vários estalos muito juntos.
    [0, 0.009, 0.021].forEach((atraso) =>
      estalo({ volume: 0.5 + forca, duracao: 0.09, frequencia: 1300, atraso, comEco: true }));
  },
  imitou() {
    [0, 0.014, 0.034].forEach((atraso) =>
      estalo({ volume: 0.9, duracao: 0.12, frequencia: 620, qualidade: 2, atraso, comEco: true }));
  },
  passo() { estalo({ volume: 0.14, duracao: 0.05, frequencia: 380 }); },
  batida() { nota(120, { tipo: "triangle", volume: 0.3, duracao: 0.12, ate: 60 }); },
  passoMorador() { nota(85, { tipo: "triangle", volume: 0.28, duracao: 0.14, ate: 48 }); },
  ronco() { nota(62, { tipo: "sawtooth", volume: 0.05, ataque: 0.35, duracao: 0.9, ate: 44 }); },
  acordou() {
    nota(190, { tipo: "square", volume: 0.07, duracao: 0.1 });
    nota(270, { tipo: "square", volume: 0.07, duracao: 0.16, atraso: 0.12 });
  },
  sino() { sino(880, 0.07); },
  pegouSino({ ordem }) { sino(ESCALA[ordem - 1], 0.2); },
  saidaAberta() { [523, 659, 784].forEach((f, i) => sino(f, 0.12, 0.25 + i * 0.12)); },
  chamadoDaSaida() { nota(330, { volume: 0.09, ataque: 0.2, duracao: 0.9, comEco: true }); },
  susto() { nota(420, { tipo: "sawtooth", volume: 0.2, duracao: 0.45, ate: 70 }); },
  venceu() { ESCALA.forEach((f, i) => sino(f, 0.14, 0.15 + i * 0.13)); },
  perdeu() { [330, 277, 220, 165].forEach((f, i) => nota(f, { tipo: "triangle", volume: 0.2, duracao: 0.6, atraso: 0.2 + i * 0.22, comEco: true })); },
};

export function tocar(evento) {
  if (contexto && ligado) SONS[evento.tipo]?.(evento);
}
