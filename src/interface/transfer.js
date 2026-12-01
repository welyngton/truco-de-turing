/**
 * @file Janela de confirmação do transfer learning (issue #123): mostra a quadra (ou cada quadra, se
 * houver mais de uma) em mini-cartas e só troca depois que o jogador escolhe "Trocar". Cancelar,
 * clicar fora ou voltar não gasta o uso do transfer nem a vez.
 */
import { abrirPainel, escaparHtml } from './paineis.js';
import { desenharCartaDaMesa } from '../arte/cartas.js';
import { rotuloCarta } from '../nucleo/cartas.js';

/** Mini-cartas já desenhadas (endereço da imagem por baralho e carta), para não redesenhar a cada abertura. */
const miniaturas = {};

/** Endereço da imagem da carta no tamanho da janela, desenhada na primeira vez. Vazio se o desenho falhar. */
function miniaturaDaCarta(carta, baralho) {
  const chave = baralho + ':' + carta.valor + carta.naipe;
  if (miniaturas[chave] === undefined) {
    try { miniaturas[chave] = desenharCartaDaMesa(carta, baralho, 0.6).toDataURL(); } catch (e) { miniaturas[chave] = ''; }
  }
  return miniaturas[chave];
}

/**
 * Abre a janela de confirmação do transfer learning.
 * @param {{quadras: {valor: string, cartas: object[]}[], baralho: string, aoTrocar: (valor: string) => void}} dados
 *   `cartas` são as 4 cartas que seriam trocadas em cada quadra; `aoTrocar` recebe o valor escolhido.
 * @returns {import('./paineis.js').Painel}
 */
export function perguntarTransfer({ quadras, baralho, aoTrocar }) {
  const varias = quadras.length > 1;
  const blocos = quadras.map((q) =>
    '<div class="quadra-transfer" data-quadra="' + escaparHtml(q.valor) + '">' +
    '<div class="cartas-da-quadra">' +
    q.cartas.map((c) => '<img alt="' + escaparHtml(rotuloCarta(c)) + '" src="' + miniaturaDaCarta(c, baralho) + '">').join('') +
    '</div>' +
    '<p class="texto-da-quadra">Troca estas 4 cartas por 4 do limbo.</p>' +
    '<button class="botao" data-trocar="' + escaparHtml(q.valor) + '" aria-label="Trocar a quadra de ' + escaparHtml(q.valor) + '">Trocar</button>' +
    '</div>').join('');
  const painel = abrirPainel(
    '<div class="folha estreita janela-transfer"><h2>Transfer learning</h2>' +
    '<p>' + (varias ? 'Você tem mais de uma quadra na mão. Escolha qual trocar; só essa será trocada. ' : '') +
    'Vale uma vez por partida e não gasta a sua vez.</p>' + blocos +
    '<div class="linha fim" style="margin-top:16px"><button class="botao discreto" data-fechar>Cancelar</button></div></div>',
    { fechaAoClicarFora: true });
  painel.elemento.querySelectorAll('[data-trocar]').forEach((botao) => botao.addEventListener('click', () => {
    painel.fechar();
    aoTrocar(botao.dataset.trocar);
  }));
  return painel;
}
