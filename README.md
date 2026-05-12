# Wordle Multi — Reengenharia (DTPs 01, 02 e 03)

Reengenharia completa de um protótipo de jogo estilo Wordle bilíngue (Português / Inglês). O projeto original era um único arquivo HTML com lógica de negócio, manipulação de DOM e estado global misturados em ~150 linhas de "código espaguete". Esta versão aplica **MVC**, **boas práticas de construção (Code Complete / Kent Beck)** e **gerência de configuração com Git**.

---

## Como executar

Não há dependências, build ou bundler — é HTML/CSS/JS puro.

1. Clone o repositório:
   ```bash
   git clone <url-do-repositorio>
   cd wordle-multi
   ```
2. Abra `index.html` direto no navegador, **ou** sirva localmente para evitar restrições de `file://`:
   ```bash
   python3 -m http.server 8000
   ```
   Depois acesse <http://localhost:8000>.

### Como jogar

- Escolha o idioma na tela inicial (Português ou English).
- Digite uma palavra de 5 letras usando o teclado físico.
- Pressione **Enter** para validar a tentativa, **Backspace** para apagar.
- Verde: letra correta na posição correta (10 pts). Amarelo: letra existe em outra posição (5 pts). Cinza: letra ausente (0 pt).
- Cada rodada permite 6 tentativas. Acertando, abre uma nova rodada com nova palavra; esgotando, o jogo termina e exibe a palavra correta.

---

## Estrutura do projeto

```
wordle-multi/
├── index.html          # Estrutura HTML (sem CSS nem JS inline)
├── style.css           # Folha de estilo separada
├── js/
│   ├── config.js       # Constantes, dicionários e mensagens
│   ├── model.js        # Lógica de negócio (regras, pontuação, dicionário)
│   ├── view.js         # Camada de renderização (DOM)
│   ├── controller.js   # Mediador entre Model e View
│   └── main.js         # Bootstrap da aplicação
├── docs/
│   ├── RELATORIO_DTP01_MVC.md
│   └── RELATORIO_DTP02_CONSTRUCAO.md
└── README.md
```

A ordem de carregamento dos scripts em `index.html` reflete a dependência entre camadas: `config → model → view → controller → main`.

---

## Relatório de Code Smells (DTP 03)

Lista dos principais maus cheiros encontrados no código original e como foram resolvidos. Cada item aponta também o trecho do código de origem.

### 1. Nomes enigmáticos ("mysterious names")

**No original:**
```js
let r_a = 0; let c_a = 0;
let sc = 0; let rd = 1;
let p_s = '';
let m = [["","","","",""], ...];
```

O leitor é forçado a deduzir do contexto que `r_a` é "row atual", `c_a` é "column atual", `p_s` é "palavra secreta" e `m` é a matriz de letras digitadas. Isso aumenta o custo cognitivo e o risco de bugs em manutenção.

**Resolvido em:** `controller.js` e `model.js`.

```js
this.currentRowIndex = 0;
this.currentColumnIndex = 0;
this.currentRowLetters = [];
this.secretWord = "";
```

Cada variável agora *revela a intenção* (Code Complete, cap. 11).

### 2. Função "faz-tudo" no handler do teclado (God Function)

**No original:** o callback de `window.onkeydown` (linhas 88–127 do `index.html` antigo) faz, sozinho: detecção da tecla, atualização da matriz de letras, renderização DOM dos tiles, cálculo de cores, cálculo de pontuação, detecção de vitória/derrota, reset da rodada e reset do tabuleiro. Mais de uma dúzia de responsabilidades em um único bloco.

**Resolvido por:** decomposição em métodos curtos e em camadas. No `controller.js` o evento entra em `_handleKeyPress` (somente despacha) e é encaminhado para `_typeLetter`, `_eraseLastLetter` ou `_submitCurrentRow`. Toda a lógica de avaliação e pontuação foi extraída para `model.submitGuess()`. Toda manipulação de DOM foi extraída para métodos da `View`. Cada método agora cabe em uma tela e tem uma única razão para mudar (SRP).

### 3. Números mágicos espalhados pelo código

**No original:**
```js
for (let i = 0; i < 6; i++) { ... }     // 6 = tentativas
for (let j = 0; j < 5; j++) { ... }     // 5 = letras
if (c_a === 5) { ... }                  // 5 = letras
sc += 10;                                // 10 = pontos acerto
sc += 5;                                 // 5 = pontos parcial
if (r_a === 6) { ... }                  // 6 = limite
```

Mudar o tamanho da palavra ou a pontuação exige caçar valores literais em vários lugares — fonte clássica de bugs.

**Resolvido em:** `config.js` com o objeto `GameConfig` congelado:
```js
const GameConfig = Object.freeze({
    WORD_LENGTH:         5,
    MAX_ATTEMPTS:        6,
    POINTS_CORRECT_SPOT: 10,
    POINTS_WRONG_SPOT:   5,
    POINTS_ABSENT:       0
});
```

Toda a aplicação consome essas constantes. Para mudar o jogo para palavras de 7 letras com 8 tentativas, basta editar `config.js`.

### 4. Dado inválido aceito silenciosamente

**No original:** o dicionário em inglês continha `"CODE"` (4 letras), o que quebra o grid de 5 colunas se for sorteado. O próprio comentário do código admitia o problema (`// CODE tem 4 letras, vai dar erro no grid de 5! (Desafio extra)`).

**Resolvido em:** `model.js`, método `_validateDictionaries()`, chamado no construtor:
- Normaliza cada palavra (caixa alta, `trim`).
- Descarta entradas com tamanho diferente de `WORD_LENGTH`.
- Lança erro explícito se algum idioma ficar sem palavras válidas.

Falhar cedo é melhor do que sortear uma palavra inválida no meio da partida.

### 5. Acoplamento total entre regras e DOM

**No original:** o trecho que decide se a letra é verde/amarelo/cinza está dentro do mesmo `for` que pinta o tile via `tile.style.background = "..."`. Não há como testar pontuação sem ter um navegador rodando.

**Resolvido em:** o `Model` retorna apenas dados (`letterStatuses`, `pointsEarned`, `isCorrect`...) e nunca toca o DOM. A `View` recebe esses dados e aplica classes CSS semânticas (`tile--correct`, `tile--present`, `tile--absent`). Isso permite escrever testes unitários do Model em Node, sem navegador (foi feito durante o desenvolvimento — ver relatório DTP 02).

---

## Documentação adicional

- [`docs/RELATORIO_DTP01_MVC.md`](docs/RELATORIO_DTP01_MVC.md) — refatoração para MVC.
- [`docs/RELATORIO_DTP02_CONSTRUCAO.md`](docs/RELATORIO_DTP02_CONSTRUCAO.md) — boas práticas de construção.

## Histórico Git

O histórico segue branching strategy com uma branch por DTP, mergeadas via Pull Request:

- `feature/mvc-architecture` → main (DTP 01)
- `feature/code-quality` → main (DTP 02)
- `feature/docs-and-history` → main (DTP 03)

Os commits são incrementais (ex.: "extrai Model", "remove magic numbers do controller", "valida dicionário no construtor") — não há "commit único".
