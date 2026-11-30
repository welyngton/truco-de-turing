/**
 * @file Texturas dos botões da mesa e da faísca das explosões. São imagens próprias porque o renderizador Canvas do Phaser não tem degradês nem tint.
 *
 * Convenção da arte: cada função desenha em coordenadas-base e recebe `S` (densidade). O canvas
 * resultante tem (tamanho-base × S) pixels, o que mantém a arte nítida em qualquer tela.
 */
import { brilho, caminhoArredondado, criarTela, degradeLinear, geradorComSemente, granulado, hashDoTexto, semSombra, sombraSuave, tonalizar } from './pincel.js';
import { desenharEmblema } from './emblemas.js';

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
 * Textura de um botão de w × h (base).
 * @param {'ouro'|'vinho'|'pedra'} variante Dourado (ações), vinho (truco) ou pedra (utilidades).
 * @param {'normal'|'foco'|'inativo'} estado
 */
export function desenharBotao(w, h, S, variante, estado) {
  let pad = MARGEM_BOTAO, o = criarTela(w + pad * 2, h + pad * 2, S || 1), ctx = o.ctx;
  let x = pad, y = pad - 1, r = Math.min(10, h / 3.2);
  let V = {
    ouro: ['#fff1bf', '#e2bb5c', '#a3741f', '#5c3d0a'],
    vinho: ['#f08a8a', '#c0303e', '#7a1424', '#3a0810'],
    pedra: ['#cbbd9a', '#8a7a5a', '#5a4c32', '#2a2214'],
  }[variante] || [];
  if (estado === 'inativo') V = variante === 'vinho' ? ['#5a2a30', '#3e1a1f', '#2c1015', '#160709'] : ['#4a4232', '#342e22', '#262118', '#120f0a'];
  if (estado === 'foco') V = V.map(function (c) { return tonalizar(c, 0.18); });
  sombraSuave(ctx, 5, 2.5, estado === 'inativo' ? 0.35 : 0.6);
  ctx.fillStyle = '#0b0907'; caminhoArredondado(ctx, x, y + 1.5, w, h, r); ctx.fill();
  semSombra(ctx);
  ctx.fillStyle = degradeLinear(ctx, 0, y, 0, y + h, [[0, V[0]], [0.12, V[1]], [0.75, V[2]], [1, V[3]]]);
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

/** Seta de contorno escuro e miolo dourado, centrada em (cx, cy): `h` de altura, `w` de largura da ponta. */
function desenharSetaDeOrdem(ctx, cx, cy, h, w, paraCima) {
  const t = h / 2, base = -t + h * 0.46, haste = w * 0.38;
  ctx.save();
  ctx.translate(cx, cy);
  if (!paraCima) ctx.scale(1, -1);
  ctx.beginPath();
  ctx.moveTo(0, -t); ctx.lineTo(w / 2, base); ctx.lineTo(haste / 2, base); ctx.lineTo(haste / 2, t);
  ctx.lineTo(-haste / 2, t); ctx.lineTo(-haste / 2, base); ctx.lineTo(-w / 2, base);
  ctx.closePath();
  ctx.fillStyle = degradeLinear(ctx, 0, -t, 0, t, [[0, '#fff1bf'], [0.5, '#e2bb5c'], [1, '#a3741f']]);
  ctx.fill();
  ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#140d06'; ctx.stroke();
  ctx.restore();
}

/**
 * Ícone do botão que ordena a mão (issue #162), de l × a (base), sem fundo: vai por cima de um botão
 * de pedra. À esquerda as letras A e K (do Ás ao Rei), no meio duas setas (para cima e para baixo) e à
 * direita a copa e a espada, os mesmos emblemas das cartas.
 * @param {'neutro'|'tamanho'|'naipe'} estado Sem ordem escolhida (os dois grupos médios), ordem por
 *   tamanho (letras acesas, naipes apagados) ou por naipe (o contrário).
 */
export function desenharIconeDeOrdem(l, a, S, estado) {
  const o = criarTela(l, a, S || 1), ctx = o.ctx;
  const cima = a * 0.27, baixo = a * 0.73, xLetras = l * 0.2, xNaipes = l * 0.8;
  const luzDasLetras = estado === 'naipe' ? 0.5 : estado === 'tamanho' ? 1 : 0.8;
  const luzDosNaipes = estado === 'tamanho' ? 0.5 : estado === 'naipe' ? 1 : 0.8;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = '900 21px Cinzel, Georgia, serif';
  ctx.globalAlpha = luzDasLetras;
  for (const [letra, y] of [['A', cima], ['K', baixo]]) {
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#140d06'; ctx.strokeText(letra, xLetras, y + 1);
    ctx.fillStyle = degradeLinear(ctx, 0, y - 10, 0, y + 10, [[0, '#fff1bf'], [1, '#e2bb5c']]);
    ctx.fillText(letra, xLetras, y + 1);
  }
  ctx.globalAlpha = 0.95;
  desenharSetaDeOrdem(ctx, l * 0.42, a / 2, a * 0.62, 11, true);
  desenharSetaDeOrdem(ctx, l * 0.58, a / 2, a * 0.62, 11, false);
  ctx.globalAlpha = luzDosNaipes;
  desenharEmblema(ctx, 'copa', xNaipes, cima - 2, 30, 0, { sombra: false });
  desenharEmblema(ctx, 'espada', xNaipes, baixo, 30, 0, { sombra: false });
  ctx.globalAlpha = 1;
  return o.c;
}
