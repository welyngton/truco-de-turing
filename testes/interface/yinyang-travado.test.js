/**
 * @file Testes de interface do Yin-yang travado no menu (issue #131): ao escolher o Yin-yang,
 * arquitetura e baralhos ficam em "Curta" e "1 baralho", desabilitados, com a explicação; ao trocar
 * de baralho eles voltam livres, com o valor que o jogador tinha; a partida e a sala online usam a
 * configuração já normalizada.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { subirServidor, abrirJogo, esperarMenu, naCena, esperarCena, capturar } from '../apoio/navegador.js';

let servidor;
before(async () => { servidor = await subirServidor(); });
after(() => servidor.fechar());

const TELAS = [{ width: 640, height: 360 }, { width: 844, height: 390 }, { width: 1280, height: 800 }];

describe('Yin-yang travado no menu', () => {
  it('trava arquitetura e baralhos, explica o porquê e devolve os valores ao trocar de baralho', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await esperarMenu(pagina);
      await pagina.selectOption('#m-arquitetura', 'profunda');
      await pagina.selectOption('#m-baralhos', '3');
      assert.equal(await pagina.locator('#m-limite-dica').isHidden(), true);
      await pagina.selectOption('#m-baralho', 'yinyang');
      assert.equal(await pagina.inputValue('#m-arquitetura'), 'curta');
      assert.equal(await pagina.inputValue('#m-baralhos'), '1');
      assert.equal(await pagina.locator('#m-arquitetura').isDisabled(), true);
      assert.equal(await pagina.locator('#m-baralhos').isDisabled(), true);
      assert.match(await pagina.locator('#m-limite-dica').textContent(), /Yin-yang só joga com 1 baralho e rede curta, até existirem coringas para equilibrar/);
      assert.match(await pagina.locator('#m-mesa-dica').textContent(), /Mão de 5 cartas/);
      for (const tela of TELAS) {
        await pagina.setViewportSize(tela);
        await pagina.waitForTimeout(200);
        await capturar(pagina, `48-yinyang-travado-${tela.width}x${tela.height}`);
      }
      /* trocar de baralho solta os campos com o que o jogador tinha */
      await pagina.selectOption('#m-baralho', 'classico');
      assert.equal(await pagina.inputValue('#m-arquitetura'), 'profunda');
      assert.equal(await pagina.inputValue('#m-baralhos'), '3');
      assert.equal(await pagina.locator('#m-arquitetura').isDisabled(), false);
      assert.equal(await pagina.locator('#m-baralhos').isDisabled(), false);
      assert.equal(await pagina.locator('#m-limite-dica').isHidden(), true);
      /* mudar o valor livre e passar pelo Yin-yang de novo mantém a nova escolha */
      await pagina.selectOption('#m-arquitetura', 'larga');
      await pagina.selectOption('#m-baralho', 'yinyang');
      await pagina.selectOption('#m-baralho', 'backprop');
      assert.equal(await pagina.inputValue('#m-arquitetura'), 'larga');
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });

  it('a partida (e a sala online, que usa as opções do menu) sai com a configuração normalizada e o menu guarda as escolhas livres', async () => {
    const jogo = await abrirJogo(servidor.url, { consulta: '?res=1' });
    const { pagina } = jogo;
    try {
      await esperarMenu(pagina);
      await pagina.selectOption('#m-arquitetura', 'profunda');
      await pagina.selectOption('#m-baralhos', '2');
      await pagina.selectOption('#m-baralho', 'yinyang');
      await pagina.selectOption('#m-oponente', 'aleatorio');
      await pagina.click('#m-online');
      await pagina.waitForSelector('.camada:not(.transparente) h2');
      await pagina.locator('.camada:not(.transparente) [data-fechar] >> nth=0').click();
      const guardadas = await pagina.evaluate(async () => { const { Aplicacao } = await import('/src/aplicacao.js'); return { a: Aplicacao.opcoes.arquitetura, b: Aplicacao.opcoes.baralhos, d: Aplicacao.opcoes.baralho }; });
      assert.deepEqual(guardadas, { a: 'profunda', b: 2, d: 'yinyang' });
      await pagina.click('#m-jogar');
      await pagina.locator('.camada .botao', { hasText: 'Pular tutorial' }).click().catch(() => {});
      await esperarCena(pagina, 'return !!cena.mao');
      const config = await naCena(pagina, 'return { arq: cena.mao.config.arquitetura, bar: cena.mao.config.baralhos, maoDoJogador: cena.mao.jogadores[0].mao.length };');
      assert.deepEqual(config, { arq: 'curta', bar: 1, maoDoJogador: 5 });
      assert.deepEqual(jogo.erros, []);
    } finally { await jogo.fechar(); }
  });
});
