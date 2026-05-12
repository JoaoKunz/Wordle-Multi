# Relatório DTP 01 — Arquitetura e Padrão MVC

## Objetivo

Refatorar o protótipo monolítico do Wordle Multi para o padrão **Model–View–Controller**, separando regras de negócio, apresentação e coordenação em camadas independentes e modularizando o código em múltiplos arquivos.

## Diagnóstico do código original

O arquivo `index.html` original concentrava em um único `<script>`:

- Variáveis globais misturando estado de jogo (`p_s`, `r_a`, `c_a`, `sc`, `rd`) e estado de UI (`end`, `i_escolhido`).
- A função `comecar()` fazia: troca de tela (DOM), tradução de instruções (DOM), sorteio de palavra (regra) e renderização do tabuleiro (DOM).
- O handler `window.onkeydown` lia teclado, atualizava matriz, criava tiles, calculava cores, atualizava pontuação, detectava vitória/derrota e reiniciava o tabuleiro — tudo no mesmo bloco.
- Não havia nenhuma fronteira entre "o que" o jogo faz e "como" ele aparece na tela.

Como consequência, qualquer mudança (ex.: trocar 5 letras por 7) implicava editar vários pontos do mesmo arquivo, e era impossível testar a lógica do jogo sem rodar um navegador.

## Solução aplicada

O projeto foi dividido em arquivos com responsabilidades únicas:

| Arquivo            | Camada      | Responsabilidade                                               |
|--------------------|-------------|----------------------------------------------------------------|
| `index.html`       | —           | Apenas a estrutura HTML, sem lógica nem estilos inline.        |
| `style.css`        | —           | Todos os estilos, com variáveis CSS para o tema escuro.        |
| `js/config.js`     | —           | Constantes (`GameConfig`), dicionários e mensagens i18n.       |
| `js/model.js`      | **Model**   | Sorteio de palavra, avaliação de tentativa, pontuação, estado. |
| `js/view.js`       | **View**    | Manipulação do DOM: telas, tiles, cores, mensagens.            |
| `js/controller.js` | **Controller** | Recebe input do usuário e coordena Model ↔ View.            |
| `js/main.js`       | —           | Bootstrap: instancia as três camadas e inicia o controller.    |

### Como cada camada se materializa

#### Model (`GameModel`)

- Recebe `GameConfig` e `Dictionaries` por **injeção de dependência** no construtor — não importa nada global.
- Mantém `score`, `round`, `secretWord`, `currentAttempt`, `language`.
- API pública: `startNewGame(lang)`, `submitGuess(word)`, `advanceRound()`, getters.
- O método `submitGuess` devolve um objeto-resultado (`{letterStatuses, pointsEarned, isCorrect, isGameOver, ...}`) — **não toca o DOM**.
- O construtor valida os dicionários (descarta palavras com tamanho errado, lança erro se algum ficar vazio).

#### View (`GameView`)

- Faz cache de elementos no construtor (`_cacheDomElements`).
- Expõe métodos imperativos para o Controller: `renderEmptyBoard`, `setTileLetter`, `paintRow`, `updateScore`, `updateRound`, `showMessage`, `showGameScreen`, etc.
- Expõe **hooks** (`onLanguageSelected`, `onRestart`) que o Controller registra — assim a View dispara eventos sem conhecer quem os trata.
- Não tem nenhuma regra de jogo. Não sabe quanto vale uma letra correta nem quando o jogo acaba.

#### Controller (`GameController`)

- Única classe que conhece simultaneamente Model e View.
- Registra listeners de teclado no `document` e os hooks da View.
- Mantém **estado puramente de UI** (`currentRowIndex`, `currentColumnIndex`, `currentRowLetters`, `acceptingInput`) — não pertence ao Model porque não é regra de negócio, é digitação em andamento.
- Em `_submitCurrentRow`: pede avaliação ao Model, pega o resultado, manda a View pintar e atualizar score, e decide a transição (continuar rodada, abrir nova rodada, ou encerrar).

#### Bootstrap (`main.js`)

```js
document.addEventListener("DOMContentLoaded", () => {
    const model      = new GameModel(GameConfig, Dictionaries);
    const view       = new GameView(GameConfig);
    const controller = new GameController(model, view);
    controller.start();
});
```

É o **único ponto** onde as três camadas se encontram.

## Fluxo de uma tentativa, ilustrando o MVC

1. Usuário pressiona "ENTER" com 5 letras na linha.
2. `document` → `controller._handleKeyPress` → `controller._submitCurrentRow`.
3. Controller chama `model.submitGuess("PLANT")`.
4. Model avalia letra a letra (com regra clássica do Wordle para letras repetidas), calcula pontos, atualiza `score`, retorna `{letterStatuses, totalScore, isCorrect, isGameOver}`.
5. Controller chama `view.paintRow(rowIndex, letterStatuses)` e `view.updateScore(totalScore)`.
6. Se `isCorrect`, Controller agenda nova rodada via `model.advanceRound()` + `view.renderEmptyBoard()`.

Repare que **a View nunca pergunta nada ao Model** e **o Model nunca toca o DOM**. Toda a comunicação passa pelo Controller.

## Comprovação de que o MVC está aplicado

| Critério                                                                                            | Atende? |
|-----------------------------------------------------------------------------------------------------|---------|
| Model gerencia dicionários, sorteio, pontuação e estado da partida                                  | ✅      |
| View é responsável exclusivamente pela renderização e captura visual da seleção de idioma          | ✅      |
| Controller atua como mediador entre Model e View                                                    | ✅      |
| Projeto modularizado em `index.html`, `style.css` e scripts MVC separados                           | ✅      |
| Lógica do Model testável sem navegador (verificado em Node durante o desenvolvimento)               | ✅      |

## Conclusão

A separação em três camadas tornou o código:
- **Legível** — cada arquivo cabe em uma cabeça inteira.
- **Testável** — o Model roda em Node sem DOM.
- **Evoluível** — adicionar um teclado virtual, por exemplo, é só acrescentar métodos à View; o Model não muda.
- **Internacionalizável** — todos os textos passaram para `Messages` em `config.js`.

Nada do que o jogo faz mudou para o usuário final: a interface, as regras e a pontuação são as mesmas. A diferença está toda na sustentabilidade do código.
