/**
 * @file Texturas dos botões da mesa e da faísca das explosões. São imagens próprias porque o renderizador Canvas do Phaser não tem degradês nem tint.
 *
 * Convenção da arte: cada função desenha em coordenadas-base e recebe `S` (densidade). O canvas
 * resultante tem (tamanho-base × S) pixels, o que mantém a arte nítida em qualquer tela.
 */
import { brilho, caminhoArredondado, criarTela, degradeLinear, geradorComSemente, granulado, hashDoTexto, semSombra, sombraSuave, tonalizar } from './pincel.js';

/** Faísca radial (32x32 base) usada nas explosões de partículas, na cor pedida. */
export function desenharFaisca(S, cor) {
  let o = criarTela(32, 32, S || 1), ctx = o.ctx;
  brilho(ctx, 16, 16, 16, cor || '#ffffff', 1);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16, 16, 3.5, 0, Math.PI * 2); ctx.fill();
  return o.c;
}

/** Margem em volta do botão, reservada para a sombra. */
export const MARGEM_BOTAO = 5;

/**
 * Paleta de cada variante de botão: quatro tons, do brilho do topo ao contorno (claro, médio,
 * escuro, borda). Os três primeiros (`ouro`, `vinho`, `pedra`) são os de sempre; as outras oito
 * (issue #124) são uma cor por ação da mesa, escolhidas para o rótulo passar de 4,5:1 de contraste
 * e para as cores continuarem distintas entre si para quem tem deuteranopia, protanopia ou
 * tritanopia (os dois critérios são conferidos em `testes/unidade/botoes-das-acoes.test.js`).
 */
export const PALETAS = {
  ouro: ['#fff1bf', '#e2bb5c', '#a3741f', '#5c3d0a'],
  vinho: ['#f08a8a', '#c0303e', '#7a1424', '#3a0810'],
  pedra: ['#cbbd9a', '#8a7a5a', '#5a4c32', '#2a2214'],
  verde: ['#c6f1c9', '#adebb2', '#6cda75', '#165a1c'],
  laranja: ['#fdd6b9', '#fba060', '#f97110', '#6d2f03'],
  rubi: ['#f43b2a', '#df1d0c', '#ae1709', '#300603'],
  orquidea: ['#edc6f1', '#db8de2', '#c74bd2', '#54165a'],
  turquesa: ['#bff8f6', '#7ef1ed', '#35e9e3', '#0b6562'],
  indigo: ['#6d4bd2', '#44279b', '#321d72', '#120a29'],
  aco: ['#848d9a', '#5c6470', '#454b54', '#17191c'],
  areia: ['#e0ddd7', '#b7b1a4', '#938976', '#3f3a31'],
};

/** Rótulo escuro (para botões claros) e claro (para botões escuros) das variantes de ação. */
const ROTULO_ESCURO = '#1c1209', ROTULO_CLARO = '#fff7ea';

/** Cor do rótulo de cada variante: escuro nas claras e claro nas escuras (ver `PALETAS`). */
export const COR_DO_ROTULO = {
  ouro: '#2a1606', vinho: '#fff0e0', pedra: '#f6ecd6',
  verde: ROTULO_ESCURO, laranja: ROTULO_ESCURO, rubi: ROTULO_CLARO, orquidea: ROTULO_ESCURO,
  turquesa: ROTULO_ESCURO, indigo: ROTULO_CLARO, aco: ROTULO_CLARO, areia: ROTULO_ESCURO,
};

/** Cor do rótulo do botão apagado (sem jogada possível): a do truco e a das demais variantes. */
export const COR_DO_ROTULO_APAGADO = { vinho: '#a77a7a', padrao: '#8c7f63' };

/**
 * Variante de cada ação da mesa (issue #124): uma cor por ação, para o jogador gravar cada função.
 * O truco continua vinho. Os tons de verde, laranja, rubi, orquídea e turquesa lembram o contorno
 * que destaca o alvo de cada ação no tabuleiro. A cor nunca é o único sinal: o rótulo continua no botão.
 */
export const COR_DA_ACAO = {
  tunagem: 'verde', overfit: 'laranja', earlystop: 'rubi', stackoverflow: 'orquidea',
  dropout: 'turquesa', transfer: 'indigo', passar: 'aco', limpar: 'areia', truco: 'vinho',
};

/** Paradas do degradê vertical de uma paleta de quatro tons: [posição de 0 a 1, cor]. O rótulo fica no meio, entre a 2ª e a 3ª. */
function paradasDaPaleta(V) {
  return [[0, V[0]], [0.12, V[1]], [0.75, V[2]], [1, V[3]]];
}

/** Paradas do degradê do botão de uma variante num estado (as mesmas que `desenharBotao` pinta). */
export function paradasDoBotao(variante, estado = 'normal') {
  return paradasDaPaleta(paletaDoEstado(PALETAS[variante] ? variante : 'ouro', estado));
}

/** Quanto a paleta clareia no estado de foco (cursor em cima): pouco nos botões de rótulo claro, para ele não perder contraste. */
function luzDoFoco(variante) {
  return COR_DO_ROTULO[variante] === ROTULO_CLARO ? 0.06 : 0.18;
}

/**
 * Os quatro tons de um botão num estado: a paleta da variante; clareada no foco; e, apagado, um
 * marrom escuro igual para todas as cores (o do truco é avermelhado).
 * @param {keyof typeof PALETAS} variante
 * @param {'normal'|'foco'|'inativo'} estado
 */
export function paletaDoEstado(variante, estado) {
  let V = PALETAS[variante] || [];
  if (estado === 'inativo') V = variante === 'vinho' ? ['#5a2a30', '#3e1a1f', '#2c1015', '#160709'] : ['#4a4232', '#342e22', '#262118', '#120f0a'];
  if (estado === 'foco') V = V.map(function (c) { return tonalizar(c, luzDoFoco(variante)); });
  return V;
}

/**
 * Textura de um botão de w × h (base).
 * @param {keyof typeof PALETAS} variante Dourado, vinho (truco) ou pedra (utilidades), ou uma das cores das ações.
 * @param {'normal'|'foco'|'inativo'} estado
 */
export function desenharBotao(w, h, S, variante, estado) {
  let pad = MARGEM_BOTAO, o = criarTela(w + pad * 2, h + pad * 2, S || 1), ctx = o.ctx;
  let x = pad, y = pad - 1, r = Math.min(10, h / 3.2);
  let V = paletaDoEstado(variante, estado);
  sombraSuave(ctx, 5, 2.5, estado === 'inativo' ? 0.35 : 0.6);
  ctx.fillStyle = '#0b0907'; caminhoArredondado(ctx, x, y + 1.5, w, h, r); ctx.fill();
  semSombra(ctx);
  ctx.fillStyle = degradeLinear(ctx, 0, y, 0, y + h, paradasDaPaleta(V));
  caminhoArredondado(ctx, x, y, w, h, r); ctx.fill();
  ctx.save(); caminhoArredondado(ctx, x, y, w, h, r); ctx.clip();
  if (estado !== 'inativo') {
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, y - h * 0.15, w * 0.62, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  granulado(ctx, x, y, w, h, geradorComSemente(hashDoTexto(variante + w + h)), 0.06, 0.08);
  ctx.restore();
  ctx.lineWidth = 1.4; ctx.strokeStyle = '#0b0907'; caminhoArredondado(ctx, x, y, w, h, r); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = estado === 'inativo' ? 'rgba(217,178,96,.22)' : 'rgba(255,255,255,.45)';
  caminhoArredondado(ctx, x + 1.6, y + 1.6, w - 3.2, h - 3.2, r - 1.5); ctx.stroke();
  return o.c;
}
