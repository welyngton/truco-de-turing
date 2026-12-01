/**
 * @file Testes de interface da confirmação do transfer learning (issue #123): o botão nunca troca
 * sozinho, a janela mostra a quadra em mini-cartas, com duas quadras o jogador escolhe uma e a outra
 * fica na mão, cancelar (botão, clique fora ou teclado) não gasta o uso nem a vez, e a janela
 * funciona no teclado e no toque e cabe em 640x360, 844x390 e 1280x800.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { subirServidor, abrirJogo, comecarPartida, carregarMontagem, naCena, esperarCena, capturar } from '../apoio/navegador.js';

let servidor;
before(async () => { servidor = await subirServidor(); });
after(() => servidor.fechar());

const TELAS = [{ width: 640, height: 360 }, { width: 844, height: 390 }, { width: 1280, height: 800 }];
const QUADRA_DE_SETES = ['7E', '7C', '7P', '7O'];
const QUADRA_DE_REIS = ['KE', 'KC', 'KP', 'KO'];

const iniciar = async (pagina, cartas) => {
  await comecarPartida(pagina, { oponente: 'aleatorio', terreno: 'neutro', partida: '12', inicio: 'sorteio' });
  await carregarMontagem(pagina);
  await esperarCena(pagina, 'return cena.mao.fase === "jogo" && cena.ehVezDoHumano()');
  await naCena(pagina, `M.darMao(cena.mao, 0, ${JSON.stringify(cartas)}); cena.redesenhar();`);
};
const apertarTransfer = (pagina) => naCena(pagina, `const b = cena.painel.botaoTransfer; b.emit('pointerover', { wasTouch: false }); b.emit('pointerdown'); b.emit('pointerup'); b.emit('pointerout');`);
const estado = (pagina) => naCena(pagina, `
  const j = cena.mao.jogadores[0];
  return { mao: j.mao.map((c) => c.id).sort(), usado: j.transferUsado, minhaVez: cena.ehVezDoHumano(), botao: cena.painel.botaoTransfer.habilitado };`);
/** Ids completos (com o número do baralho) das cartas da mão com o valor dado. */
const idsDoValor = async (pagina, valor) => (await estado(pagina)).mao.filter((id) => id.startsWith(valor));
const esperarMinhaVez = (pagina) => esperarCena(pagina, 'return cena.ehVezDoHumano()');
const janela = (pagina) => pagina.locator('.janela-transfer');

describe('transfer learning com confirmação', () => {
  it('uma quadra: a janela mostra as 4 cartas; cancelar, clicar fora ou fechar não troca; Trocar troca e gasta o uso', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina, [...QUADRA_DE_SETES, '2E']);
      const antes = await estado(pagina), setes = await idsDoValor(pagina, '7');
      assert.equal(antes.botao, true);
      assert.equal(setes.length, 4);
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      assert.equal(await pagina.locator('.janela-transfer .quadra-transfer').count(), 1);
      assert.equal(await pagina.locator('.janela-transfer .cartas-da-quadra img').count(), 4);
      assert.match(await janela(pagina).innerText(), /Troca estas 4 cartas por 4 do limbo/);
      assert.deepEqual(await estado(pagina), antes, 'só abrir a janela não troca nada');
      /* Cancelar */
      await pagina.locator('.janela-transfer [data-fechar]').click();
      assert.equal(await janela(pagina).count(), 0);
      assert.deepEqual(await estado(pagina), antes, 'cancelar não gasta o uso, a vez nem as cartas');
      /* clicar fora */
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      await pagina.mouse.click(4, 4);
      assert.equal(await janela(pagina).count(), 0);
      assert.deepEqual(await estado(pagina), antes, 'clicar fora também cancela');
      /* Trocar */
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      await pagina.locator('.janela-transfer [data-trocar]').click();
      await esperarCena(pagina, 'return cena.mao.jogadores[0].transferUsado');
      await esperarMinhaVez(pagina);
      const depois = await estado(pagina);
      assert.equal(depois.mao.length, 5, 'saem 4 e entram 4 do limbo');
      assert.equal(depois.mao.some((id) => setes.includes(id)), false, 'os quatro 7 foram trocados');
      assert.ok(depois.mao.some((id) => id.startsWith('2E')), 'a carta que não era da quadra continua');
      assert.equal(depois.minhaVez, true, 'o transfer não gasta a vez');
      assert.equal(depois.botao, false, 'uma vez por partida');
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('duas quadras: lista as duas, troca só a escolhida e a outra continua na mão', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina, [...QUADRA_DE_SETES, ...QUADRA_DE_REIS, '2E']);
      const setes = await idsDoValor(pagina, '7'), reis = await idsDoValor(pagina, 'K');
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      assert.equal(await pagina.locator('.janela-transfer .quadra-transfer').count(), 2);
      assert.match(await janela(pagina).innerText(), /Escolha qual trocar/);
      assert.deepEqual(await pagina.locator('.janela-transfer [data-trocar]').evaluateAll((bs) => bs.map((b) => b.dataset.trocar)), ['7', 'K']);
      await pagina.locator('.janela-transfer [data-trocar="K"]').click();
      await esperarCena(pagina, 'return cena.mao.jogadores[0].transferUsado');
      const depois = await estado(pagina);
      assert.equal(depois.mao.some((id) => reis.includes(id)), false, 'os quatro Reis foram trocados');
      assert.equal(setes.every((id) => depois.mao.includes(id)), true, 'a quadra de 7 continua na mão');
      assert.equal(depois.mao.length, 9);
      assert.equal(depois.botao, false, 'e não dá para trocar a outra: é uma vez por partida');
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('no teclado: Enter confirma o Trocar e Tab até o Cancelar cancela', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina, [...QUADRA_DE_SETES, '2E']);
      const antes = await estado(pagina), setes = await idsDoValor(pagina, '7');
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      await pagina.waitForFunction(() => document.activeElement && document.activeElement.matches('.janela-transfer [data-trocar]'));
      await pagina.keyboard.press('Tab');
      assert.equal(await pagina.evaluate(() => document.activeElement.hasAttribute('data-fechar')), true, 'o Tab leva ao Cancelar');
      await pagina.keyboard.press('Enter');
      assert.equal(await janela(pagina).count(), 0);
      assert.deepEqual(await estado(pagina), antes, 'Enter no Cancelar não troca');
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      await pagina.waitForFunction(() => document.activeElement && document.activeElement.matches('.janela-transfer [data-trocar]'));
      await pagina.keyboard.press('Enter');
      await esperarCena(pagina, 'return cena.mao.jogadores[0].transferUsado');
      assert.equal((await estado(pagina)).mao.some((id) => setes.includes(id)), false);
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('no toque (celular deitado): tocar em Trocar troca, e o toque em Cancelar não', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1', dispositivo: 'iPhone 13', deitado: true });
    const { pagina } = jogo;
    try {
      await iniciar(pagina, [...QUADRA_DE_SETES, '2E']);
      const antes = await estado(pagina), setes = await idsDoValor(pagina, '7');
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      await pagina.locator('.janela-transfer [data-fechar]').tap();
      assert.deepEqual(await estado(pagina), antes);
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      await pagina.locator('.janela-transfer [data-trocar]').tap();
      await esperarCena(pagina, 'return cena.mao.jogadores[0].transferUsado');
      assert.equal((await estado(pagina)).mao.some((id) => setes.includes(id)), false);
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('a janela com duas quadras cabe na tela, com os botões à vista, em 640x360, 844x390 e 1280x800', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await iniciar(pagina, [...QUADRA_DE_SETES, ...QUADRA_DE_REIS, '2E']);
      await apertarTransfer(pagina);
      await janela(pagina).waitFor();
      for (const tela of TELAS) {
        await pagina.setViewportSize(tela);
        await pagina.waitForTimeout(250);
        const r = await pagina.evaluate(() => {
          const caixa = (el) => { const b = el.getBoundingClientRect(); return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; };
          const folha = document.querySelector('.janela-transfer');
          const botoes = [...folha.querySelectorAll('.botao')].map(caixa);
          return { folha: caixa(folha), rolagem: folha.scrollHeight - folha.clientHeight, botoes, w: innerWidth, h: innerHeight };
        });
        assert.ok(r.folha.x0 >= 0 && r.folha.y0 >= 0 && r.folha.x1 <= r.w && r.folha.y1 <= r.h, `${tela.width}x${tela.height}: a janela passa da tela`);
        assert.equal(r.rolagem <= 1, true, `${tela.width}x${tela.height}: a janela precisa rolar (${r.rolagem}px)`);
        assert.ok(r.botoes.every((b) => b.y1 <= r.h && b.x1 <= r.w), `${tela.width}x${tela.height}: botão fora da tela`);
        await capturar(pagina, `44-transfer-learning-janela-${tela.width}x${tela.height}`);
      }
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });
});
