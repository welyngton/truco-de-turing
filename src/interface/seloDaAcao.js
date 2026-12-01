/**
 * @file Selo com o nome de uma ação nas cores do botão dela na mesa (issue #125): a ajuda das ações
 * e a aba Ações das regras mostram o nome assim, para o jogador ligar o botão à explicação.
 */
import { COR_DO_ROTULO, COR_DA_ACAO, paradasDoBotao } from '../arte/botoes.js';
import { escaparHtml } from './paineis.js';

/**
 * HTML do nome de uma ação num selo com o degradê e a cor de rótulo do botão dela. Ações sem botão
 * colorido (como "Avançar") saem como texto simples.
 * @param {string} id Id da ação (chave de `COR_DA_ACAO`).
 * @param {string} texto Nome mostrado.
 */
export function seloDaAcao(id, texto) {
  const variante = COR_DA_ACAO[id];
  if (!variante) return escaparHtml(texto);
  const degrade = paradasDoBotao(variante).map(([posicao, cor]) => cor + ' ' + Math.round(posicao * 100) + '%').join(', ');
  return '<span class="selo-acao" data-cor="' + variante + '" style="background:linear-gradient(180deg,' + degrade + ');color:' + COR_DO_ROTULO[variante] + '">' + escaparHtml(texto) + '</span>';
}
