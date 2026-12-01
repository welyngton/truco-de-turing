/**
 * @file Contas de cor para os testes de acessibilidade: luminância e contraste (WCAG), distância
 * entre cores (CIE76, em Lab) e simulação de daltonismo (Machado e outros, 2009, gravidade 1).
 */

/** '#rrggbb' → [r, g, b] de 0 a 255. */
export const hexParaRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const linear = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const gama = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** Luminância relativa (WCAG) de uma cor [r, g, b]. */
export function luminancia(rgb) {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste (WCAG), de 1 a 21, entre duas cores [r, g, b]. */
export function contraste(a, b) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

/** Mistura duas cores [r, g, b]: `t` = 0 dá `a`, 1 dá `b`. */
export const misturar = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Cor no ponto `t` (0 a 1) de um degradê vertical de paradas [posição, '#rrggbb']. */
export function corNoDegrade(paradas, t) {
  for (let i = 1; i < paradas.length; i++) {
    const [t0, c0] = paradas[i - 1], [t1, c1] = paradas[i];
    if (t <= t1) return misturar(hexParaRgb(c0), hexParaRgb(c1), (t - t0) / (t1 - t0));
  }
  return hexParaRgb(paradas[paradas.length - 1][1]);
}

/** Cor [r, g, b] → [L, a, b] (CIE Lab, iluminante D65). */
export function paraLab(rgb) {
  const [r, g, b] = rgb.map(linear);
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Diferença entre duas cores [r, g, b] (distância em Lab; perto de 2 já é perceptível, acima de 15 é bem clara). */
export const diferencaDeCor = (a, b) => Math.hypot(...paraLab(a).map((v, i) => v - paraLab(b)[i]));

const MATRIZES = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
/** Tipos de daltonismo simulados por `comoVeQuemTem`. */
export const DALTONISMOS = Object.keys(MATRIZES);

/** Como uma cor [r, g, b] é vista por quem tem o daltonismo `tipo` (um de `DALTONISMOS`). */
export function comoVeQuemTem(rgb, tipo) {
  const l = rgb.map(linear), m = MATRIZES[tipo];
  return m.map((linha) => gama(Math.min(1, Math.max(0, linha.reduce((s, k, j) => s + k * l[j], 0)))));
}
