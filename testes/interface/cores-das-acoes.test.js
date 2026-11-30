/**
 * @file Testes de interface das cores das ações (issue #125): cada botão de ação da mesa tem a
 * cor da sua ação (a do truco continua vinho), os estados normal, foco e apagado usam a cor certa
 * e o rótulo cabe em 640x360, 844x390 e 1280x800; a ajuda das ações e a aba Ações das regras
 * mostram o nome de cada ação com as mesmas cores do botão.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { subirServidor, abrirJogo, comecarPartida, carregarMontagem, naCena, esperarCena, capturar } from '../apoio/navegador.js';
import { instalarNavegadorFalso } from '../apoio/ambiente.js';

instalarNavegadorFalso();
const { COR_DA_ACAO, COR_DO_ROTULO, COR_DO_ROTULO_APAGADO, PALETAS } = await import('../../src/arte/botoes.js');
const { BARRA_DE_ACOES } = await import('../../src/cenas/mesa/layout.js');

let servidor;
before(async () => { servidor = await subirServidor(); });
after(() => servidor.fechar());

const TELAS = [{ width: 640, height: 360 }, { width: 844, height: 390 }, { width: 1280, height: 800 }];
const ACOES = BARRA_DE_ACOES.map(([id]) => id);
const rgb = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ') + ')';

const iniciar = async (pagina) => {
  await comecarPartida(pagina, { oponente: 'aleatorio', terreno: 'neutro', partida: '12', inicio: 'sorteio' });
  await carregarMontagem(pagina);
  await esperarCena(pagina, 'return cena.mao.fase === "jogo" && cena.ehVezDoHumano()');
  /* uma quadra (acende o Transfer learning) e uma carta selecionada (acende o Limpar) */
  await naCena(pagina, 'M.darMao(cena.mao, 0, ["7E", "7C", "7P", "7O", "2E"]); cena.redesenhar(); cena.aoClicarNaCarta(cena.mao.jogadores[0].mao.find((c) => c.id.startsWith("2E")).id);');
};
const naJanela = (pagina, botao, seletor) => naCena(pagina, `const b = cena.painel[arg]; b.emit('pointerover', { wasTouch: false }); b.emit('pointerdown'); b.emit('pointerup'); b.emit('pointerout');`, botao);

describe('cores das ações', () => {
  it('cada botão de ação tem a cor da sua ação, o truco é vinho, e o rótulo cabe nas três telas', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina);
      const botoes = await naCena(pagina, `return Object.fromEntries([...Object.entries(cena.painel.acoes), ['truco', cena.painel.truco]].map(([id, b]) => [id, { variante: b.variante, textura: b.list[0].texture.key, habilitado: b.habilitado }]));`);
      for (const id of ACOES) {
        assert.equal(botoes[id].variante, COR_DA_ACAO[id], id + ': variante');
        assert.match(botoes[id].textura, new RegExp('^botao:' + COR_DA_ACAO[id] + ':'), id + ': a textura é da cor da ação');
      }
      assert.equal(botoes.truco.variante, 'vinho');
      assert.equal(new Set(ACOES.map((id) => botoes[id].variante)).size, ACOES.length, 'cada ação com uma cor diferente');
      assert.equal(ACOES.some((id) => botoes[id].variante === 'ouro'), false, 'nenhuma ação dourada');
      assert.equal(botoes.transfer.habilitado && botoes.limpar.habilitado, true, 'o estado de teste acende Transfer e Limpar');
      for (const tela of TELAS) {
        await pagina.setViewportSize(tela);
        await pagina.waitForTimeout(250);
        const r = await naCena(pagina, `
          const cabe = (b) => { const t = b.texto.getBounds(), c = b.getBounds(); return t.width <= c.width && t.height <= c.height; };
          return { cabem: Object.entries(cena.painel.acoes).filter(([, b]) => !cabe(b)).map(([id]) => id) };`);
        assert.deepEqual(r.cabem, [], `${tela.width}x${tela.height}: rótulo passa do botão`);
        await capturar(pagina, `45-cores-das-acoes-${tela.width}x${tela.height}`);
      }
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('foco e botão apagado: a textura muda e o rótulo fica legível em cada cor', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina);
      for (const id of ['transfer', 'limpar']) {
        const estado = (acao) => naCena(pagina, `const b = cena.painel.acoes[arg]; ${acao}; return { textura: b.list[0].texture.key.split(':').pop(), cor: b.texto.style.color };`, id);
        assert.equal((await estado('')).textura, 'normal');
        assert.equal((await estado("b.emit('pointerover', { wasTouch: false })")).textura, 'foco', id + ': cursor em cima');
        const normal = await estado("b.emit('pointerout')");
        assert.equal(normal.textura, 'normal');
        assert.equal(normal.cor.toLowerCase(), COR_DO_ROTULO[COR_DA_ACAO[id]], id + ': cor do rótulo');
      }
      /* sem jogada possível o botão apaga: textura apagada e rótulo na cor de apagado, legível */
      const apagado = await naCena(pagina, `const b = cena.painel.acoes.stackoverflow; return { habilitado: b.habilitado, textura: b.list[0].texture.key.split(':').pop(), cor: b.texto.style.color };`);
      assert.equal(apagado.habilitado, false);
      assert.equal(apagado.textura, 'inativo');
      assert.equal(apagado.cor.toLowerCase(), COR_DO_ROTULO_APAGADO.padrao);
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('a ajuda das ações e a aba Ações das regras mostram cada ação com as cores do botão', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina);
      const conferir = async (seletor, ids) => {
        for (const id of ids) {
          const r = await pagina.locator(`${seletor}[data-cor="${COR_DA_ACAO[id]}"]`).first().evaluate((el) => {
            const e = getComputedStyle(el);
            return { cor: e.color, fundo: e.backgroundImage };
          });
          const V = PALETAS[COR_DA_ACAO[id]];
          assert.equal(r.cor, rgb(COR_DO_ROTULO[COR_DA_ACAO[id]]), id + ': cor do texto do selo');
          assert.ok(r.fundo.includes(rgb(V[1])) && r.fundo.includes(rgb(V[2])), id + ': o fundo do selo tem o degradê do botão');
        }
      };
      const comBotao = ACOES.filter((id) => id !== 'limpar');
      /* ajuda das ações (botão "?"): um selo por cartão, menos "Avançar", que não tem botão colorido */
      await naJanela(pagina, 'botaoAjuda');
      await pagina.waitForSelector('.cartao-acao');
      assert.equal(await pagina.locator('.cartao-acao h3 .selo-acao').count(), 7);
      assert.equal(await pagina.locator('.cartao-acao[data-acao="avancar"] .selo-acao').count(), 0);
      await conferir('.cartao-acao h3 .selo-acao', comBotao);
      await capturar(pagina, '46-ajuda-das-acoes-com-cores');
      await pagina.locator('.camada [data-fechar] >> nth=0').click();
      /* regras > Ações */
      await naCena(pagina, `const b = cena.painel.botaoRegras; b.emit('pointerdown'); b.emit('pointerup');`);
      await pagina.click('.janela-da-mesa [data-opcao="regras"]');
      await pagina.click('.abas [data-aba="acoes"]');
      await pagina.waitForSelector('.tabela-partida .selo-acao');
      assert.equal(await pagina.locator('.tabela-partida .selo-acao').count(), 7);
      await conferir('.tabela-partida .selo-acao', comBotao);
      await capturar(pagina, '47-regras-acoes-com-cores');
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });
});
