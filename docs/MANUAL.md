# Manual do código — Truco de Turing

Este manual explica como o código do jogo está organizado, como rodar, testar e publicar, e como
estender o jogo (novo baralho, terreno, oponente, conquista ou verbete do Livro de conceitos).

A lista completa de módulos e funções, com a descrição de cada uma, fica em
[`docs/REFERENCIA.md`](REFERENCIA.md). Ela é gerada a partir dos comentários do código com
`npm run docs`; por isso, toda função nova deve ganhar um comentário `/** ... */` logo acima.

---

## 1. Visão geral

O jogo roda no navegador com **Phaser 3** (carregado do CDN). O código é escrito em **módulos ES**
(`import`/`export`) e em **português do Brasil**: pastas, arquivos, funções, variáveis e comentários.

A regra mais importante da arquitetura é a separação em camadas, em que cada camada só conhece as de baixo:

```
┌───────────────────────────────────────────────────────────────┐
│ principal.js        cria o Phaser.Game com as três cenas      │
├───────────────────────────────────────────────────────────────┤
│ cenas/              Phaser: carregamento, menu e mesa         │
│ interface/          HTML sobreposto: menu, telas, avisos, som │
├───────────────────────────────────────────────────────────────┤
│ arte/               desenho procedural em canvas (sem Phaser) │
│ conteudo/           textos, Livro de conceitos, conquistas, progresso │
├───────────────────────────────────────────────────────────────┤
│ nucleo/             camada de tradução e modo truco           │
├───────────────────────────────────────────────────────────────┤
│ motor/              regras do jogo: sem Phaser, sem DOM       │
└───────────────────────────────────────────────────────────────┘
```

- **`motor/`** é o motor de regras (estado da partida, ações, baralhos, terrenos, desempates e
  bots). Toda regra do jogo mora aqui. O código está em inglês; os arquivos e as decisões de regra
  estão em `src/motor/MOTOR.md`.
- **`nucleo/`** é a camada de tradução: guarda o estado do motor e entrega às telas a mão, as
  jogadas, a pontuação e os oponentes no formato da interface. Não decide nenhuma regra, com uma
  exceção: o modo truco (tentos e pedidos), que é do Truco de Turing. Como o motor, não usa Phaser
  nem `document`, por isso roda também no Node (testes e simulações em massa).
- **`arte/`** desenha cartas, versos, mesas, avatares e botões em `<canvas>`, em qualquer densidade
  de pixels. Não conhece o Phaser: devolve canvases que as cenas transformam em texturas.
- **`conteudo/`** guarda o que é texto ou dado: verbetes, conquistas, falas dos oponentes e o
  progresso salvo no navegador.
- **`interface/`** cuida das telas em HTML que ficam sobre o canvas (menu, regras, grimório,
  conquistas, sobre, caixas de confirmação e avisos) e do som.
- **`cenas/`** são as cenas do Phaser. A mesa (`cenas/mesa/`) é dividida em partes por assunto.

## 2. Estrutura de pastas

```
index.html                  página de desenvolvimento (carrega src/principal.js como módulo)
package.json                scripts npm
src/
  principal.js              ponto de entrada: cria o Phaser.Game
  aplicacao.js              estado fora da partida: opções, progresso, conquistas, navegação
  configuracao.js           tamanho do mundo, cores, fontes, resolução e densidade das texturas
  estilo.css                estilo dos painéis HTML
  motor/                    REGRAS (motor, em inglês; ver MOTOR.md)
    engine.js                 fachada do motor
    engine/                   core (estado, turnos, desempates), actions, decks, terrains,
                              registry (API de mods), util
    bot.js                    bots: aleatório, guloso e Monte Carlo
    sim.js                    partidas entre bots
  nucleo/                   CAMADA DE TRADUÇÃO (pura) e modo truco
    traducao.js               conversões: cartas, jogadas, situações, motivos de vitória
    partida.js                a mão vista pela interface: estado do motor (mao.estadoMotor), visão,
                              jogadas legais, aplicação de jogadas, eventos e registro
    pontuacao.js              pontuação do motor no formato das telas (neurônios, combos, notas)
    baralhos.js               baralhos: nome, resumo, manilhas e pontos de cada carta
    terrenos.js               terrenos (nome e resumo)
    cartas.js                 valores, naipes, nomes das cartas
    rede.js                   formato da rede: 3-5-5-5-5-5-4, nomes das camadas
    aleatorio.js              sorteios com semente (usados pelo menu)
    truco.js                  tentos, pedidos de TRUCO/SEIS/NOVE/DOZE, mão de onze
    oponentes/
      comum.js                  avaliação, determinização e simulação até o fim
      estrategias.js            jogada aleatória, gulosa e Monte Carlo
      index.js                  perfis dos oponentes e decisões de truco
  conteudo/
    grimorio.js               verbetes (conceito de ML + como aparece no jogo)
    dicasDeJogo.js            dicas de estratégia do modo dicas (só informação pública)
    conquistas.js             graduações e conquistas com seus testes
    textos.js                 ambientação das cartas e provocações dos oponentes
    progresso.js              carregar/salvar progresso no localStorage (com migração da v1)
  arte/
    paleta.js                 medidas-base das cartas e cores por naipe
    pincel.js                 utilitários de desenho (degradês, sombras, texto com quebra…)
    moldura.js                corpo da carta, placas e gemas
    emblemas.js               emblemas dos naipes espanhóis
    cenarios.js               paisagens de fundo (montanhas, estrelas, raios…)
    figuras.js                Valete, Dama e Rei
    cartas.js                 carta completa e carta da mesa
    versos.js                 verso de cada baralho
    cartasDeTerreno.js        cartas de terreno (inspeção)
    mesas.js                  fundo da mesa de cada terreno
    avatares.js               retratos dos oponentes e dos jogadores
    botoes.js                 botões (paletas e cor de cada ação) e faíscas
    icones.js                 ícones SVG das conquistas
    retrato.js                retrato do professor em moldura medieval
  recursos/
    retratoProfessor.js       foto do professor embutida (data URI)
  interface/
    som.js                    efeitos sonoros sintetizados (WebAudio), fanfarras de vitória
    musica.js                 música de fundo por terreno (blues, valsa, épica, gótica)
    paineis.js                abrir/fechar painéis, avisos, fila de avisos de conquista e confirmações
    medalha.js                HTML da medalha de uma conquista (quadro, resultado e aviso do alto)
    menu.js                   menu inicial e configuração da mesa
    analise.js                Google Analytics: consentimento, carga do gtag.js e eventos
    telas/                    regras, grimório, conquistas (com estatisticas.js e conquistasGlobais.js), sobre e revisão da mão
  cenas/
    recursos.js               câmera, texto nítido, fundo e texturas sob demanda
    CenaCarregamento.js       espera fontes e gera texturas fixas
    CenaMenu.js               fundo animado do menu
    mesa/                     a cena da partida (ver seção 5)
ferramentas/
  empacotar.js              gera dist/truco-de-turing.html (arquivo único)
  simular.js                partidas em massa entre oponentes
  documentar.js             gera docs/REFERENCIA.md
  versionar.js              sobe a versão (package.json, src/versao.js, README, CHANGELOG)
  relatorios.js             roda todos os testes e escreve os relatórios
testes/
  unidade/                  testes de unidade (Node)
  interface/                testes do jogo no Chromium (Playwright)
  performance/              testes de performance com limites
  apoio/                    navegador de mentira, servidor, estados prontos, relator e medidas
relatorios/                 relatórios gerados (resultado, cobertura, performance, capturas)
docs/
  MANUAL.md                 este manual
  REFERENCIA.md             referência gerada das funções
```

## 3. Convenções de código

- **Idioma:** português do Brasil em nomes e comentários. Exceções são só os nomes impostos por
  bibliotecas (`create`, `update`, `preload` do Phaser; `ctx.fillStyle` do canvas) e as abreviações
  geométricas usuais no desenho (`x`, `y`, `w`, `h`, `W`, `H`, `S`, `ctx`).
- **Nomes:** funções com verbo (`pontuarRede`, `desenharVerso`, `abrirPainel`); perguntas com
  `eh`/`pode` (`ehFigura`, `podeTrucar`); constantes de tabela em MAIÚSCULAS (`BARALHOS`, `TERRENOS`).
- **Documentação:** cada arquivo começa com um bloco `@file` dizendo o que ele contém; cada função,
  constante exportada e método tem um comentário `/** ... */`. Regras sutis ganham comentário no ponto
  em que acontecem.
- **Módulos pequenos e com um assunto:** se um arquivo começa a tratar de dois assuntos, ele é dividido.
- **Regras só no motor:** a cena nunca decide uma regra; ela chama `nucleo/`, que traduz para o motor, e desenha o resultado.
- **Identificadores dos dados:** naipes `E` (espadas), `C` (copas), `P` (paus), `O` (ouros); uma
  carta é `{ id, valor, naipe }`, por exemplo `{ id: '7O', valor: '7', naipe: 'O' }`.

## 4. O motor e a camada de tradução

As regras ficam no motor (`src/motor/`). O núcleo (`src/nucleo/`) guarda o estado do motor
e o apresenta às telas com o vocabulário do Truco de Turing:

| Truco de Turing (interface) | Motor |
|---|---|
| `mao` (visão) | `state`, guardado em `mao.estadoMotor` |
| `jogadores[j].caminho`, `situacao` | `nets[j].path`, `finished` e `reason` |
| neurônio `{ id: 'C2N3', cartas, dono, removido }` | slot `layers[2][3]` com `card`, `stack`, `owner`, `removed` |
| carta `{ valor: 'K', naipe: 'E' }` | carta `{ rank: 13, suit: 'S' }` |
| jogada `ativar` | movimento `advance` |
| jogada `empilhar` | `tune` (no próprio neurônio) ou `overfit`, `earlystop`, `stackoverflow` (no do rival, pelo tamanho final da pilha) |
| `dropout`, `transfer`, `passar`, `inicio` | `dropout`, `transfer`, `pass`, `reveal` |

### 4.1 Estado de uma mão (`nucleo/partida.js`)

`novaMao(opcoes)` cria a partida no motor (`newGame`) e monta a visão. Depois de cada jogada,
`atualizarVisao(mao)` refaz a visão a partir de `mao.estadoMotor`. Os campos principais:

| Campo | Conteúdo |
|---|---|
| `config` | `{ baralho, terreno, inicio }` escolhidos no menu |
| `estadoMotor` | estado do motor: a fonte da verdade (é o que os bots e as simulações usam) |
| `camadas` | lista de camadas; cada uma é uma lista de neurônios |
| `neuronios` | mapa `id → { id, camada, posicao, cartas, revelado, dono, removido, conhecido }` |
| `jogadores` | `{ nome, tipo: 'humano'|'oponente', oponente, mao, caminho, situacao, dropouts, transferUsado, cartaInicial, estatisticas }` |
| `limbo`, `cemiterio` | cartas fora de jogo |
| `vez`, `primeiro`, `rodada`, `turno` | controle de turnos |
| `fase` | `'inicio'` → `'jogo'` → `'fim'` |
| `eventos` | eventos para a interface animar (esvaziados pela cena) |
| `registro`, `historico` | linhas do registro de jogadas e curva de treino |
| `resultado` | `{ somas, vencedor, motivo, travados }` ao fim |

`situacao` de um jogador: `'construindo'`, `'concluida'` (chegou à saída), `'earlystop'`, `'overflow'`
ou `'travada'` (ficou sem neurônio livre na camada seguinte e a rede foi finalizada).

A visão é só leitura: quem precisa montar uma situação (testes, ferramentas) altera `mao.estadoMotor` e chama
`atualizarVisao`. As funções de `testes/apoio/montagem.js` fazem isso (`darMao`, `montarRede`,
`finalizarRede`…).

### 4.2 Jogadas

As jogadas são objetos simples. `jogadasLegais(mao, j)` traduz a lista do motor (`legalMoves`) e
`aplicarJogada(mao, jogada)` traduz a jogada, entrega ao motor (`applyMove`) e refaz a visão; se a
jogada for inválida, lança erro e o estado não muda:

| Jogada | Formato |
|---|---|
| Escolher a carta de início | `{ tipo: 'inicio', jogador, carta }` |
| Ativar neurônio | `{ tipo: 'ativar', jogador, neuronio }` |
| Empilhar cartas (tunagem e ataques) | `{ tipo: 'empilhar', jogador, neuronio, cartas: [ids] }` |
| Dropout | `{ tipo: 'dropout', jogador, n, pagamento: [ids] }` |
| Transfer learning | `{ tipo: 'transfer', jogador, cartas: [4 ids] }` |
| Passar a vez | `{ tipo: 'passar', jogador }` |

O efeito de empilhar depende do tamanho final da pilha (`efeitoDoEmpilhamento`): 2 cartas = tunagem
(própria rede) ou overfit (adversário); 3 = early stop; 4 = stack overflow. Dropout e transfer
learning não gastam a vez. `jogadaParaND` e `jogadaParaTT` fazem a tradução nos dois sentidos.

Na mesa, o botão Transfer learning nunca troca sozinho (issue #123): `valoresParaTransfer` lista cada
valor com quatro ou mais cartas na mão e `perguntarTransfer` (`interface/transfer.js`) abre uma janela
com a quadra em mini-cartas ("Troca estas 4 cartas por 4 do limbo") e os botões Trocar e Cancelar. Com
mais de uma quadra, cada uma tem o seu Trocar e só a escolhida é trocada. Cancelar, clicar fora ou
fechar não gasta o uso (uma vez por partida) nem a vez. Os bots escolhem sozinhos, pelo motor.

### 4.3 Eventos

Cada jogada emite eventos em `mao.eventos`, gerados pela camada de tradução comparando o antes e o
depois. A cena da mesa os anima em `efeitos.js` (um método `animar_<tipo>` por evento):

`inicio`, `ativacao`, `completa`, `tunagem`, `overfit`, `earlystop`, `stackoverflow`, `dropout`,
`transfer`, `passe`, `travada`, `vento`, `powerbi`, `fim`.

### 4.4 Pontuação (`nucleo/pontuacao.js`)

`pontuarRede(mao, j)` pede a pontuação ao motor (`score`) e devolve `{ total, neuronios, combos,
vanishing }`. Cada neurônio traz os pontos já com tunagem, terreno e baralho e uma lista `notas`
explicando os ajustes; as sequências de figuras (par, trio, quadra) vêm em `combos`. A soma dos
neurônios mais a dos combos dá o total.

### 4.5 Truco (`nucleo/truco.js`)

`novaPartida(alvo)` cria o placar; `pedirTruco`, `responderTruco('aceitar'|'correr'|'aumentar')`,
`marcarTentos` e `proximaMao` implementam a escada 1 → 3 → 6 → 9 → 12 e a mão de onze. O modo truco
roda por cima das mãos do motor e não depende dele.

### 4.6 Oponentes (`nucleo/oponentes/`)

São os bots do motor (`motor/bot.js`); o núcleo só traduz a jogada escolhida.

| Chave | Nome | Nível | Bot do motor |
|---|---|---|---|
| `aleatorio` | Zé do Ruído | Fácil | `randomPolicy`: sorteia uma jogada válida |
| `guloso` | Gradiente Guloso | Médio | `greedyMove`: melhor ganho imediato |
| `montecarlo` | Mestre Monte Carlo | Difícil | `monteCarloResults`: sorteia as cartas ocultas (determinização) e simula partidas até o fim |

`escolherJogada(mao, j)`, `querTrucar(mao, j, perfil)` e `responderAoTruco(...)` são as três decisões
de um oponente. As de truco usam `chanceDeVitoria`, estimada por simulação.

### 4.7 Conjuntos de regras do motor

`newGame({ rules })` aceita `'fusao'` (padrão: regras com as decisões do professor e do grupo) e
`'original'` (as regras anteriores a essas decisões). O teste `motor-equivalencia` joga 1.000 partidas
com `'original'` e compara com o resumo gravado; o `motor-regras` cobre o que mudou.

## 5. A cena da mesa (`cenas/mesa/`)

A classe `CenaMesa` é pequena: o comportamento fica em arquivos por assunto, cujos métodos são
copiados para o protótipo com `Object.assign` no fim de `CenaMesa.js`. Dentro deles, `this` é a cena.

| Arquivo | Responsabilidade |
|---|---|
| `layout.js` | geometria (posições dos painéis e dos neurônios), cores e textos que encolhem para caber |
| `cenario.js` | molduras fixas, criação de botões e de todos os textos dos painéis (`this.painel`) |
| `desenho.js` | `redesenhar()`: neurônios, mãos, placar, curva de treino, dica e alvos destacados |
| `entrada.js` | cliques e toques: neurônios, cartas da mão, botões de ação |
| `turnos.js` | fluxo da mão: `iniciarMao`, `executarJogada`, `avancar`, vez do oponente, troca de aparelho |
| `truco.js` | pedir, anunciar e responder truco |
| `efeitos.js` | animação de cada evento, faíscas, faixas, balão de fala e avisos do Livro de conceitos |
| `resultado.js` | conquistas na hora da jogada e no fim da mão, tentos, comemoração da vitória e tela de resultado |
| `dicas.js` | modo dicas: sugestão de jogada (busca gulosa) e dicas flutuantes dos botões |
| `tutorial.js` | modo tutorial: partida do roteiro, bloqueio de jogadas fora dele, rival roteirizado e o assistente Percy (ver 5.2) |

O ciclo de uma jogada:

```
clique → entrada.js → executarJogada(jogada)
                       ├─ nucleo: aplicarJogada(mao, jogada)
                       ├─ conferirConquistasDaJogada() → aviso no alto da tela
                       ├─ redesenhar()
                       ├─ animarEventos(eventos) → espera N ms
                       └─ avancar()
                            ├─ fase 'fim'      → encerrarMao()
                            ├─ vez do oponente → vezDoOponente() → executarJogada(...)
                            └─ vez do humano   → libera os cliques
```

Estado da cena: `this.partida` (tentos), `this.mao` (mão atual), `this.quemVe` (jogador olhando a tela;
−1 durante a troca de aparelho), `this.modo` (`'livre'`, `'inicio'`, `'dropout'`, `'pagarDropout'`),
`this.selecao` (cartas escolhidas), `this.alvos` (neurônios clicáveis), `this.ocupada` (bloqueia
cliques durante animações) e `this.encerrada`.

### 5.1 Dicas, revisão e música

- **Botões de som** (`controlesDeSom.js`, só no menu principal): dois botões de ícone, um para os efeitos
  sonoros e outro para a música. Na mesa eles não existem mais no painel "Detalhe da carta": som e música
  ficam só dentro da janela MENU da mesa. Os dois lugares leem `progresso.mudo` e `progresso.musica`,
  chamam `alternarSom` e `alternarMusica`, e a `Aplicacao` avisa quem se registrou com `aoMudarAudio`,
  então ficam sempre em acordo.
- **Ordem da mão** (`ordenarMao` em `nucleo/cartas.js`; botão em `criarBotaoDeOrdem`, `cenario.js`): um
  botão só, de ícone (letras A e K, setas para cima e para baixo, copa e espada; arte em
  `desenharIconeDeOrdem`, `arte/botoes.js`), à esquerda da mão. Ele só muda a ordem de exibição
  (`cartasNaOrdemDaMao` em `desenho.js`); a mão do estado do jogo não é tocada. O primeiro toque ordena
  por tamanho; cada toque seguinte alterna entre tamanho e naipe, e o ícone acende o grupo ativo (letras
  ou naipes). Tamanho usa a ordem natural (Ás, 2 a 10, Valete, Dama, Rei) com desempate por naipe
  (espadas, copas, paus, ouros); Naipe usa a ordem dos naipes com desempate por tamanho. A direção é
  sempre crescente (`ordenarMao` ainda aceita `desc`). Como a ordem é refeita a cada desenho, ela
  continua depois de jogar, comprar e do transfer learning.
- **Limites do baralho** (`LIMITES_DO_BARALHO` e `normalizarConfiguracao` em `nucleo/partida.js`): o
  Yin-yang só joga com 1 baralho e a arquitetura curta (faltam cartas distintas para mais). `novaMao`
  aplica isso em toda partida (local, sala online, tutorial); as opções salvas do menu não mudam. A
  constante sai quando houver coringas.
- **Tela Sobre** (`telas/sobre.js`): duas abas, "O jogo" e "Equipe". A Equipe vem de `conteudo/equipe.js`
  (o professor e os autores: `nome`, `papel`, `miniCV` opcional, `foto` só de quem autorizou).
- **Botões da mesa** (`cenario.js` e `entrada.js`): o painel esquerdo tem só **REGRAS** (janela com
  Regras, Ajuda das ações, Livro de conceitos e a chave das dicas) e **MENU** (janela com som, música, voltar ao jogo e sair
  da partida); o direito tem TRUCO e a linha Dropout · Transfer · Passar. Os botões são grandes e
  quase quadrados, ficam longe da borda de baixo (gestos do celular) e a área de toque passa
  `FOLGA_DE_TOQUE` da borda desenhada. O Phaser acompanha vários dedos (`TOQUES_SIMULTANEOS`), para
  que o polegar apoiado na tela não bloqueie os botões.
- **Dicas** (`dicas.js` e `conteudo/dicasDeJogo.js`): a chave "Ativar dicas" (na janela REGRAS) fica em
  `Aplicacao.dicasLigadas` (só na sessão). Ligada, a cada vez do humano `escolherDicaDeJogo` escolhe
  uma dica de jogo (oportunidade de ataque ou tunagem, risco, terreno, placar ou estratégia geral) e a
  mostra com o conceito do Livro de conceitos ligado a ela. As dicas usam **só informação pública** e nunca
  apontam qual neurônio oculto ativar; um teste em `testes/unidade/conteudo.test.js` sorteia de novo tudo o que
  está escondido e confere que a dica não muda. Os botões que recebem `opcoes.dica` em `criarBotao`
  ganham dicas flutuantes (mouse: ao passar; toque: segurar 0,45 s, e soltar depois de segurar não
  executa a ação). A mão fica marcada em `this.dicasNaMao` e, no fim, não é registrada em
  `Aplicacao.registrarMao` (sem conquistas nem estatísticas).
- **Revisão** (`interface/telas/revisao.js`): cada jogada e cada lance de truco viram um passo em
  `this.linhaDoTempo` (`anotarNaLinhaDoTempo`, em `turnos.js`), com as somas depois do passo. A revisão
  desenha a curva em SVG, aponta maior salto, golpe mais duro e virada, e liga cada tipo de passo ao
  verbete do Livro de conceitos. `this.historicoDaPartida` guarda o placar mão a mão.
- **Música** (`interface/musica.js`): cada terreno tem uma música definida por andamento, acordes por
  compasso e uma função `tocar` chamada a cada passo. Um agendador marca as notas 0,4 s à frente no
  relógio do WebAudio. A música começa ligada até a pessoa escolher (`progresso.musicaEscolhida`). Para uma música nova, acrescente uma entrada em `MUSICAS` com a chave do terreno.

### 5.2 Tutorial (`nucleo/tutorial.js`, `cenas/mesa/tutorial.js`, `interface/assistente.js`)

O tutorial é uma mão de verdade, mas **determinística**: `conteudo/roteiroDoTutorial.js` fixa a semente
(4703), a configuração (Planície, baralho clássico, 2 baralhos para a mão ter 10 cartas) e a lista de
passos. Cada passo é um diálogo (o Percy fala e o jogador toca em Próximo), uma jogada guiada do jogador
(`jogadaEsperada`, com as cartas pelo rótulo `valor+naipe` e os neurônios pelo id `C<camada>N<posição>`)
ou uma jogada do rival, que o roteiro executa sem passar pelo bot. As falas ficam em
`conteudo/textosDoTutorial.js` (até 2 frases por balão).

- `nucleo/tutorial.js` é lógica pura, sem Phaser: `criarTutorial(ROTEIRO)` cria a mão e responde `aceita(jogada)`,
  `permite(entrada)` (o que a mesa pode tocar no passo), `destaques()` (o que o balão aponta), `jogar` e
  `jogarDoRival`. `rodarTudo()` percorre o roteiro por código: o teste `testes/unidade/tutorial.test.js` o usa
  para garantir que, se o motor mudar, o roteiro acusa em vez de quebrar na frente do jogador.
- `cenas/mesa/tutorial.js` liga isso à cena: a cena nasce com `scene.start('Mesa', { tutorial: { origem } })`;
  `entrada.js`, `truco.js` e `paineis.js` perguntam a `tutorialPermite` antes de agir; `executarJogada` e
  `avancar` desviam para o roteiro; nada é gravado (sem estatísticas, conquistas, analytics nem `encerrarMao`).
- `interface/assistente.js` desenha o balão, o escurecimento com buracos (SVG `evenodd`) e os anéis pulsantes;
  `posicionarBalao` (função pura, testada em 640x360, 844x390 e 1280x800) escolhe um lugar que não cubra nenhum destaque.
- Para acrescentar um passo, inclua-o em `PASSOS` e a fala em `TEXTOS` (o teste confere que todo passo tem fala);
  se a jogada depender de cartas novas, troque a semente e confira com o teste do roteiro.
- `progresso.tutorialVisto` é por aparelho: não vai para a conta, porque as regras do Firestore (`firestore.rules`)
  só aceitam os campos conhecidos do progresso.

## 6. Arte e nitidez

- O mundo do jogo tem sempre **1280×720** unidades. A câmera aplica o zoom para cada tela
  (`ajustarCamera` em `cenas/recursos.js`), conferindo o tamanho a cada quadro porque o modo EXPAND do
  Phaser não redimensiona a câmera ao girar o aparelho.
- O canvas tem a **resolução física** da tela (`RESOLUCAO` em `configuracao.js`, até 3×); textos são
  criados nessa resolução (`prepararTextoNitido`).
- Toda arte é **procedural**: cada função de `arte/` desenha em coordenadas-base e recebe a densidade
  `S`. As texturas são geradas sob demanda com chaves descritivas (`'carta-mesa:truco:4P'`,
  `'verso-mao@yinyang'`) e as cartas da mão são liberadas a cada mão para poupar memória.
- O redesenho das cartas segue o [guia visual](GUIA-VISUAL-CARTAS.md): o que sai e o que fica na carta, a
  ordem de leitura e o símbolo central escolhido (medalhão com o naipe francês).
- Botões e faíscas são texturas (e não gráficos com degradê ou `tint`) para ficarem iguais nos
  renderizadores WebGL e Canvas. `?renderer=canvas` força o Canvas e `?res=2` força a resolução.

## 7. Como rodar, testar e publicar

```bash
npm install          # instala o esbuild (empacotador) e o Phaser (usado nos testes de navegador)
npm start            # servidor local em http://localhost:8080 (módulos ES exigem http, não file://)
npm run testar       # testes de unidade (Node)
npm run testar:interface    # testes de interface (Chromium, via Playwright)
npm run testar:performance  # testes de performance
npm run relatorios   # roda tudo e escreve os relatórios em relatorios/
npm run simular      # 300 mãos entre o Gradiente Guloso e o Zé do Ruído
node ferramentas/simular.js 60 montecarlo guloso truco oceano
npm run build        # gera dist/truco-de-turing.html, um arquivo único que abre até com duplo clique
npm run docs         # atualiza docs/REFERENCIA.md
```

**Publicação gratuita:** o GitHub Pages serve a pasta do repositório como está (o `index.html` carrega
os módulos de `src/`). Alternativas: enviar `dist/truco-de-turing.html` ao itch.io (projeto HTML),
Netlify Drop ou Cloudflare Pages.

**Estatísticas de uso.** `interface/analise.js` liga o Google Analytics 4 (ID `G-C39CQS6CGH`) só em
`https://welyngton.github.io` e só depois do "Aceitar" na faixa de consentimento (a escolha fica no
`localStorage` e muda na tela Sobre). Para um evento novo, chame `registrarEvento('nome', { ... })`:
ele não faz nada fora do site publicado, sem consentimento ou nos testes (navegador automatizado).
Quem publicar o jogo em outro endereço deve trocar `ID_GOOGLE_ANALYTICS` e `HOSTS_MEDIDOS`. Para
separar jogadores, `atualizarJogador({...})` muda as propriedades do usuário (só as de
`PROPRIEDADES_DO_JOGADOR`) e `definirConta(uid, metodo)` liga ou desliga o `user_id` da conta; nome e
e-mail nunca vão para o Google.

### Versões

`ferramentas/versionar.js` controla o número da versão (MAIOR.MENOR.CORREÇÃO) em `package.json`,
`src/versao.js` (mostrada na tela Sobre), na linha entre `<!-- versao -->` e `<!-- /versao -->` do
README e no `CHANGELOG.md`. O workflow `.github/workflows/versao.yml` o executa:

- em cada **pull request** para a main: testes, empacotamento e a próxima versão no resumo do job;
- em cada **merge ou push na main**: sobe a versão, refaz `dist/` e `docs/REFERENCIA.md`, faz o commit
  `Versão X.Y.Z [versao]`, cria a tag `vX.Y.Z` e a release. O commit do robô (que começa com "Versão ") não gera outra versão.

O tipo vem do pull request: rótulo `versao:maior`/`versao:menor`, ou o título (`feat`, `nova`, `novo` →
menor; `!:` ou BREAKING → maior); nos demais casos, correção. À mão:
`node ferramentas/versionar.js --tipo menor --titulo "Descrição"` (ou `--simular` para só ver o número).

**Autores.** Em cada merge de pull request, o workflow junta quem abriu o PR e quem fez commits nele
(sem robôs) e passa para `versionar.js` (variável `AUTORES`, `login:Nome` por linha). Quem ainda não
está na lista do README, entre `<!-- autores -->` e `<!-- /autores -->`, é acrescentado com o nome do
perfil do GitHub e o @login; a entrada do CHANGELOG ganha "por @login". As linhas já existentes, inclusive
as escritas à mão, ficam como estão: a pessoa é reconhecida pelo `[@login]` da linha.

## 8. Como estender

### Novo baralho
1. No motor: escreva o baralho no formato de `motor/engine/decks.js` (`id`, `name`, `score` e,
   se precisar, `build`, `cardValue`, `stackValue`) e registre com `Motor.registerDeck`.
2. Em `nucleo/traducao.js`, acrescente a chave em `BARALHO_MOTOR`; em `nucleo/baralhos.js`, a entrada em
   `BARALHOS` com `nome` e `resumo` (e `manilhas` ou `figurasValem`, se for o caso).
3. Em `arte/versos.js`, escreva `versoNovo(ctx, W, H, aleatorio)` e registre em `VERSOS`.
4. O menu lista os baralhos automaticamente. Rode `npm run testar` e uma simulação com o baralho.

### Novo terreno
1. No motor: escreva o terreno no formato de `motor/engine/terrains.js` (ganchos `neuronBonus`,
   `onRoundEnd`, `onCardPlayed`…) e registre com `Motor.registerTerrain`.
2. `nucleo/traducao.js`: chave em `TERRENO_MOTOR`; `nucleo/terrenos.js`: entrada em `TERRENOS` com `nome` e `resumo`.
3. `arte/mesas.js`: o fundo da mesa (registre na tabela de `desenharMesa`).
4. `arte/cartasDeTerreno.js`: a paleta e a paisagem da carta de terreno.

### Novo oponente
1. Escreva a estratégia em `nucleo/oponentes/estrategias.js`: recebe `mao` e `j`, escolhe um
   movimento do motor (de `motor.legalMoves(mao.estadoMotor, j)`) e o devolve traduzido com `jogadaParaTT`.
2. Registre o perfil em `OPONENTES` (`nucleo/oponentes/index.js`) e ligue-o em `escolherJogada`.
3. Desenhe o avatar em `arte/avatares.js` e acrescente a chave em `AVATARES` de `CenaCarregamento.js`.

### Nova conquista
Acrescente em `CONQUISTAS` (`conteudo/conquistas.js`) um objeto `{ id, nome, descricao, graduacao,
teste(ctx) }` e um ícone com o mesmo `id` em `arte/icones.js`. Se ela puder ser obtida numa mão
encerrada por truco, inclua o `id` em `VALEM_SEM_MAO_COMPLETA`. Se ela depender só do que o jogador já fez
(ações e dropouts, sem olhar o resultado da mão), inclua o `id` também em `VALEM_NA_HORA`: assim ela é
conferida logo depois de cada jogada e o aviso sobe na hora. Toda conquista nova aparece no alto da tela
(`avisarConquista`, em `interface/paineis.js`), uma de cada vez, e na lista da tela de resultado.
A conquista final (`CONQUISTA_FINAL`, "Convergência global") conta todas as outras sozinha (`progressoDaFinal`):
a conquista nova entra na conta sem mais nada. Mantenha a final no fim de `CONQUISTAS`.

**Conquistas que dependem do que aconteceu na mão.** O motor decide as regras, mas o que cada jogador *fez* e
*em que ordem* fica em `mao.lances` (`nucleo/partida.js`, seção "Lances"): um lance por jogada aplicada, com
`tipo` (`ativar`, `tunagem`, `overfit`, `earlystop`, `stackoverflow`, `dropout`, `transfer`, `passar` ou `travada`),
`jogador`, `camada`, `alvo`, `proprio`, `cartas` gastas, `consomeVez` e, nas ativações, o `valor` do neurônio depois de
todos os bônus; o dropout guarda as `camadas` desfeitas e `revelouMaior`, que diz se o neurônio ativado depois dele vale
mais que o desfeito. Simulações (`copiarMao`) não guardam lances. O teste da conquista lê essa lista (ver `lancesDa`,
`meusLances` e `ataqueMeu` em `conteudo/conquistas.js`); a soma da rede a cada jogada continua em `mao.historico`.
Contadores que atravessam as mãos ficam no progresso (`pontos`, para "Diga meu nome") e a hora de início da partida
em `partidaIniciadaEm` (guardada na cena da mesa e passada no contexto; para "Adeus, Namekusei"). Os testes com jogadas reais estão em
`testes/unidade/conquistas-lances.test.js`; os casos de cada conquista, em `conteudo.test.js`.

### Novo verbete do Livro de conceitos
Acrescente em `VERBETES` (`conteudo/grimorio.js`) `{ id, titulo, categoria, conceito, equacao, noJogo, limite }`
(e, se quiser, `figura`, com o nome de uma figura de `conteudo/figurasDaBiblioteca.js`, e `fonte`). A equação é
MathML montada com os auxiliares do topo do arquivo. Para
o aviso aparecer durante a partida, chame `this.avisarVerbete('id')` no ponto certo de `efeitos.js`.

Opcionalmente, acrescente `ideia` (comparação do dia a dia, mostrada como "A ideia"), `autoria` e, para
uma segunda matemática além da equação, `aprofundar` (texto com fórmulas na linha, montadas com `na(...)`)
com `formula` (fórmula em destaque, montada com `bloco(...)`), que aparecem em "Para se aprofundar". Como a
equação, essas fórmulas são MathML, desenhado pelo próprio navegador: funcionam sem rede e no arquivo
único, sem biblioteca externa. Fora das fórmulas, `aprofundar` é texto puro (sem `<`, `>` nem `&`). O
verbete de Overfitting é um bom modelo.

## 9. Testes e relatórios

Os testes usam o executor nativo do Node (`node:test`), sem framework extra:

| Pasta | O que testa | Como |
|---|---|---|
| `testes/unidade/` | regras, oponentes, conteúdo, arte, telas HTML, som, música, aplicação e ferramentas; em `regras-de-negocio.test.js`, os testes de aceitação RN-01 a RN-40 (ver `relatorios/validacao/`) | Node; `testes/apoio/ambiente.js` cria um navegador de mentira (jsdom + canvas de verdade do `@napi-rs/canvas` + WebAudio que registra os nós) |
| `testes/interface/` | o jogo inteiro: menu, partidas contra cada oponente, duas pessoas, cada ação, truco, dicas (mouse e toque), celular | Chromium via Playwright; `testes/apoio/navegador.js` sobe um servidor local, serve os módulos sem empacotar e acelera o tempo da cena |
| `testes/performance/` | tempos e limites do motor, oponentes, arte, empacotamento e do jogo no navegador | `testes/apoio/medidas.js` cronometra e confere cada limite |

`npm run relatorios` (`ferramentas/relatorios.js`) roda as três suítes e escreve em `relatorios/`:
resumo geral, um relatório por suíte (com JUnit XML), capturas de tela dos testes de interface,
todas as medidas de performance e a **cobertura** juntando Node e navegador (o Chromium mede os
mesmos arquivos de `src/`), com a lista de cada função e método e quantas vezes foi executado.

No GitHub, o workflow `.github/workflows/testes.yml` faz o mesmo em cada pull request e push na
main e publica os relatórios como artefato da execução.

As regras têm três níveis de teste: `motor-equivalencia` (o motor joga como o resumo gravado do
conjunto de regras original), `motor-regras` e `motor-inicio` (o que as decisões de regra mudaram no motor) e `regras-de-negocio`
(os 40 testes RN da especificação, pela interface do núcleo). Para montar uma situação com cartas
escolhidas, use `testes/apoio/montagem.js` (`darMao`, `montarRede`, `finalizarRede`, `encerrar`…),
que altera o estado do motor e refaz a visão; nos testes de interface, `carregarMontagem(pagina)`
deixa as mesmas funções disponíveis na página como `M`.

Em máquinas sem o Chromium do Playwright, aponte `CHROMIUM_DO_SISTEMA` para um Chrome ou Chromium
já instalado (`CHROMIUM_DO_SISTEMA=/usr/bin/google-chrome npm run testar:interface`).

Para testar algo novo: uma função pura vai num arquivo de `testes/unidade/`; uma mudança de
tela ou de fluxo da mesa ganha um caso em `testes/interface/` usando `comecarPartida`, `naCena` e
`esperarCena`. A cena fica acessível na página por `__TRUCO_DE_TURING__.jogo.scene.getScene('Mesa')`.
