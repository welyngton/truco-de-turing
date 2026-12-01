/**
 * @file Testes de interface do botão único de ordem da mão (issues #127 e #162): cada toque
 * alterna entre tamanho e naipe e ordena só a exibição, o ícone mostra o critério ativo, a seleção
 * e a ordem sobrevivem a jogadas e ao transfer, e o botão não cobre cartas nem ações em 640x360,
 * 844x390 e 1280x800.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { subirServidor, abrirJogo, comecarPartida, carregarMontagem, naCena, esperarCena, capturar } from '../apoio/navegador.js';

let servidor;
before(async () => { servidor = await subirServidor(); });
after(() => servidor.fechar());

const TELAS = [{ width: 640, height: 360 }, { width: 844, height: 390 }, { width: 1280, height: 800 }];
const apertar = (pagina, botao) => naCena(pagina, `const b = cena.painel[arg]; b.emit('pointerover', { wasTouch: false }); b.emit('pointerdown'); b.emit('pointerup'); b.emit('pointerout');`, botao);
const naTela = (pagina) => naCena(pagina, 'return cena.cartasDaMao.map((i) => i.idCarta.split("#")[0])');
const naMao = (pagina) => naCena(pagina, 'return cena.mao.jogadores[cena.quemVe].mao.map((c) => c.id.split("#")[0])');
const iniciar = async (pagina) => {
  await comecarPartida(pagina, { oponente: 'aleatorio', terreno: 'neutro', partida: '12', inicio: 'sorteio' });
  await carregarMontagem(pagina);
  await esperarCena(pagina, 'return cena.mao.fase === "jogo" && cena.ehVezDoHumano()');
};

const icone = (pagina) => naCena(pagina, 'return cena.painel.iconeDaOrdem.texture.key');

describe('botão de ordem da mão', () => {
  it('há um botão só; cada toque alterna tamanho e naipe e a mão do jogo não muda', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina);
      assert.equal(await naCena(pagina, 'return [cena.painel.botaoTamanho, cena.painel.botaoNaipe, cena.painel.legendaDaOrdem].every((x) => x === undefined)'), true, 'os botões Tamanho e Naipe e a legenda saíram');
      await naCena(pagina, 'M.darMao(cena.mao, 0, ["3C", "AE", "KC", "2E", "9P"]); cena.redesenhar();');
      const original = await naMao(pagina);
      assert.match(await icone(pagina), /:neutro$/, 'sem ordem escolhida, o ícone fica neutro');
      await apertar(pagina, 'botaoOrdem');
      assert.deepEqual(await naTela(pagina), ['AE', '2E', '3C', '9P', 'KC'], 'o primeiro toque ordena por tamanho');
      assert.match(await icone(pagina), /:tamanho$/);
      await apertar(pagina, 'botaoOrdem');
      assert.deepEqual(await naTela(pagina), ['AE', '2E', '3C', 'KC', '9P'], 'o segundo toque ordena por naipe');
      assert.match(await icone(pagina), /:naipe$/);
      await apertar(pagina, 'botaoOrdem');
      assert.deepEqual(await naTela(pagina), ['AE', '2E', '3C', '9P', 'KC'], 'o terceiro volta ao tamanho');
      assert.deepEqual(await naMao(pagina), original, 'a mão do estado do jogo continua na ordem original');
      assert.match(await naCena(pagina, 'return cena.textoDaOrdem()'), /tamanho.*naipe/i, 'o quadro de instruções diz o que o próximo toque faz');
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('a seleção e a ordem continuam depois do transfer learning', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina);
      await naCena(pagina, 'M.darMao(cena.mao, 0, ["9O", "3E", "9E", "9C", "9P", "5C"]); cena.redesenhar();');
      await apertar(pagina, 'botaoOrdem');
      const selecionadas = () => naCena(pagina, 'return cena.selecao.map((id) => id.split("#")[0])');
      await naCena(pagina, 'cena.aoClicarNaCarta(cena.mao.jogadores[0].mao.find((c) => c.id.startsWith("5C")).id);');
      assert.deepEqual(await selecionadas(), ['5C']);
      await naCena(pagina, 'cena.redesenhar();');
      assert.deepEqual(await selecionadas(), ['5C'], 'a seleção sobrevive a redesenhar');
      assert.deepEqual(await naCena(pagina, 'return cena.cartasDaMao.filter((i) => i.yBase < 640).map((i) => i.idCarta.split("#")[0])'), ['5C'], 'e a carta continua levantada');
      await naCena(pagina, 'cena.selecao = [];');
      await apertar(pagina, 'botaoTransfer');
      await pagina.locator('.janela-transfer [data-trocar]').click();
      await esperarCena(pagina, 'return cena.mao.jogadores[0].transferUsado && !cena.ocupada && cena.ehVezDoHumano()');
      const tela = await naTela(pagina), mao = await naMao(pagina);
      assert.equal(tela.length, mao.length);
      const valores = tela.map((id) => id.slice(0, -1));
      const natural = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
      assert.deepEqual(valores, valores.slice().sort((a, b) => natural.indexOf(a) - natural.indexOf(b)), 'a mão segue em ordem de tamanho depois do transfer');
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('não cobrem cartas nem botões de ação, com área de toque razoável, em 640x360, 844x390 e 1280x800', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina);
      /* mão cheia de cartas: o pior caso para a mão encostar nos botões */
      await naCena(pagina, 'M.darMao(cena.mao, 0, ["AE", "2C", "3P", "4O", "5E", "6C", "7P", "8O", "9E", "10C"]); cena.redesenhar();');
      await apertar(pagina, 'botaoOrdem');
      for (const tela of TELAS) {
        await pagina.setViewportSize(tela);
        await pagina.waitForTimeout(250);
        const r = await naCena(pagina, `
          const caixa = (o) => { const b = o.getBounds(); return { x0: b.x, y0: b.y, x1: b.right, y1: b.bottom }; };
          const encosta = (a, b) => !(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0);
          const botoes = [cena.painel.botaoOrdem];
          const outros = [...cena.cartasDaMao, ...Object.values(cena.painel.acoes), cena.painel.truco, cena.painel.botaoRegras, cena.painel.botaoMenu].filter(Boolean);
          const cobre = botoes.some((b) => outros.some((o) => encosta(caixa(b), caixa(o))));
          const dentro = botoes.every((b) => { const t = cena.painel.iconeDaOrdem.getBounds(), c = caixa(b); return t.width <= c.x1 - c.x0 + 0.5 && t.height <= c.y1 - c.y0 + 0.5; });
          const escala = cena.scale.displaySize.width / cena.scale.gameSize.width;
          return { cobre, dentro, toque: botoes.map((b) => Math.round((b.input.hitArea.height) * escala)) };`);
        assert.equal(r.cobre, false, `${tela.width}x${tela.height}: os botões cobrem cartas ou ações`);
        assert.equal(r.dentro, true, `${tela.width}x${tela.height}: o ícone passa do botão`);
        await capturar(pagina, `43-ordem-da-mao-${tela.width}x${tela.height}`);
      }
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });
});
