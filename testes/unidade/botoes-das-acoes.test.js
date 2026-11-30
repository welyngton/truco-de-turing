/**
 * @file Testes da paleta dos botões de ação (issue #124): uma cor por ação, rótulo com contraste de
 * pelo menos 4,5:1 sobre o fundo do botão e cores que continuam distintas para quem tem
 * deuteranopia, protanopia ou tritanopia. Também confere que o botão de cada cor é desenhado.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { instalarNavegadorFalso, pixelsPintados } from '../apoio/ambiente.js';
import { hexParaRgb, contraste, corNoDegrade, diferencaDeCor, comoVeQuemTem, DALTONISMOS } from '../apoio/cores.js';

instalarNavegadorFalso();
const { PALETAS, COR_DO_ROTULO, COR_DO_ROTULO_APAGADO, COR_DA_ACAO, paradasDoBotao, desenharBotao, MARGEM_BOTAO } = await import('../../src/arte/botoes.js');
const { BARRA_DE_ACOES } = await import('../../src/cenas/mesa/layout.js');

const ACOES = BARRA_DE_ACOES.map(([id]) => id);
/** Cor do botão no meio (onde fica o rótulo), sem o brilho do topo nem a sombra da base. */
const corDoMeio = (variante) => corNoDegrade(paradasDoBotao(variante), 0.5);

describe('paleta dos botões de ação (issue #124)', () => {
  it('cada ação da barra tem uma variante própria, e o truco continua vinho', () => {
    for (const id of ACOES) assert.ok(COR_DA_ACAO[id], 'sem cor para ' + id);
    assert.equal(COR_DA_ACAO.truco, 'vinho');
    const variantes = Object.values(COR_DA_ACAO);
    assert.equal(new Set(variantes).size, variantes.length, 'duas ações com a mesma cor');
    for (const v of variantes) {
      assert.equal(PALETAS[v].length, 4, v + ': quatro tons (claro, médio, escuro, borda)');
      assert.ok(PALETAS[v].every((c) => /^#[0-9a-f]{6}$/.test(c)), v);
      assert.ok(COR_DO_ROTULO[v], v + ': sem cor de rótulo');
    }
    assert.equal(variantes.includes('ouro'), false, 'nenhuma ação fica dourada');
  });

  it('o rótulo passa de 4,5:1 de contraste, no estado normal e no foco, em toda a altura em que o texto pode ficar', () => {
    for (const id of ACOES) {
      const v = COR_DA_ACAO[id], rotulo = hexParaRgb(COR_DO_ROTULO[v]);
      for (const estado of ['normal', 'foco']) {
        for (const t of [0.28, 0.4, 0.5, 0.6, 0.72]) {
          const c = contraste(rotulo, corNoDegrade(paradasDoBotao(v, estado), t));
          assert.ok(c >= 4.5, `${id} (${v}, ${estado}) a ${Math.round(t * 100)}% da altura: contraste ${c.toFixed(2)}`);
        }
      }
    }
  });

  it('o botão apagado continua legível (pelo menos 3:1) em cada cor', () => {
    for (const id of ACOES) {
      const v = COR_DA_ACAO[id], rotulo = hexParaRgb(COR_DO_ROTULO_APAGADO.padrao);
      for (const t of [0.28, 0.5, 0.72]) {
        const c = contraste(rotulo, corNoDegrade(paradasDoBotao(v, 'inativo'), t));
        assert.ok(c >= 3, `${id} (${v}) apagado a ${Math.round(t * 100)}% da altura: contraste ${c.toFixed(2)}`);
      }
    }
  });

  it('as cores continuam distintas para visão normal, deuteranopia, protanopia e tritanopia', () => {
    const variantes = [...new Set(Object.values(COR_DA_ACAO))];
    for (const tipo of [null, ...DALTONISMOS]) {
      const minimo = tipo ? 15 : 20;
      for (let i = 0; i < variantes.length; i++) {
        for (let j = i + 1; j < variantes.length; j++) {
          const [a, b] = [variantes[i], variantes[j]].map((v) => (tipo ? comoVeQuemTem(corDoMeio(v), tipo) : corDoMeio(v)));
          const d = diferencaDeCor(a, b);
          assert.ok(d >= minimo, `${variantes[i]} e ${variantes[j]} ficam parecidas (${tipo || 'visão normal'}): diferença ${d.toFixed(1)}`);
        }
      }
    }
  });

  it('as medidas não são vazias: o dourado antigo não passaria em 4,5:1 e a simulação muda as cores', () => {
    assert.ok(contraste(hexParaRgb('#2a1606'), hexParaRgb('#a3741f')) < 4.5, 'o dourado antigo não passaria no critério de 4,5:1');
    assert.ok(diferencaDeCor(corDoMeio('ouro'), corDoMeio('ouro')) === 0);
    assert.ok(diferencaDeCor(corDoMeio('verde'), comoVeQuemTem(corDoMeio('verde'), 'deuteranopia')) > 5, 'a simulação muda as cores');
  });

  it('desenharBotao pinta cada variante em cada estado', () => {
    for (const variante of Object.keys(PALETAS)) {
      for (const estado of ['normal', 'foco', 'inativo']) {
        const c = desenharBotao(120, 40, 1, variante, estado);
        assert.deepEqual([c.width, c.height], [120 + 2 * MARGEM_BOTAO, 40 + 2 * MARGEM_BOTAO]);
        assert.ok(pixelsPintados(c) > 0.5, variante + estado);
      }
    }
  });
});
