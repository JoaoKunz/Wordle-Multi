# Relatório DTP 02 — Construção de Software (Code Complete & Kent Beck)

## Objetivo

Melhorar a qualidade interna do código aplicando padrões de implementação descritos por McConnell (*Code Complete*) e Beck (*Implementation Patterns*): nomes que revelem intenção, funções coesas, dados validados, ausência de números mágicos e responsabilidade única por unidade.

## Padrões aplicados

### 1. Nomes que revelam intenção (Code Complete, cap. 11)

| Original                | Refatorado                          | Justificativa                                           |
|-------------------------|-------------------------------------|---------------------------------------------------------|
| `r_a`                   | `currentRowIndex`                   | Índice da linha atualmente sendo digitada.              |
| `c_a`                   | `currentColumnIndex`                | Índice da coluna atualmente sendo digitada.             |
| `sc`                    | `score`                             | Pontuação total acumulada.                              |
| `rd`                    | `round`                             | Número da rodada.                                       |
| `p_s`                   | `secretWord`                        | A palavra-secreta da rodada.                            |
| `m`                     | `currentRowLetters`                 | Letras digitadas na linha atual (não a "matriz toda"). |
| `i_escolhido`           | `language`                          | Código do idioma escolhido.                             |
| `end`                   | `acceptingInput` (sentido invertido)| Estado mais positivo: a flag indica se podemos digitar. |
| `dic`                   | `Dictionaries`                      | É uma constante exportável de configuração.             |
| `b`, `t`, `k`, `u_w`    | `board`, `tile`, `key`, `guessedWord` | Substituídos no escopo onde aparecem.                 |

Resultado: o código pode ser lido em voz alta como prosa.

### 2. Funções pequenas com uma única responsabilidade (Kent Beck — *Composed Method*)

O handler de teclado original tinha ~40 linhas com ifs aninhados misturando intenções. Foi quebrado em métodos curtos que se chamam entre si:

```
_handleKeyPress
   ├─ _isLetterKey
   ├─ _typeLetter
   ├─ _eraseLastLetter
   └─ _submitCurrentRow
           ├─ model.submitGuess          (delega regra ao Model)
           ├─ view.paintRow
           ├─ view.updateScore
           └─ uma das transições:
                ├─ _handleCorrectGuess
                ├─ _handleGameOver
                └─ _moveToNextRow
```

Cada método cabe em poucas linhas e tem nome que descreve o que faz. Nenhum mistura "ler input" com "renderizar" com "calcular".

### 3. Eliminação de números mágicos

Todos os literais com significado (5, 6, 10, 5 pontos) foram centralizados em `js/config.js`:

```js
const GameConfig = Object.freeze({
    WORD_LENGTH:         5,
    MAX_ATTEMPTS:        6,
    POINTS_CORRECT_SPOT: 10,
    POINTS_WRONG_SPOT:   5,
    POINTS_ABSENT:       0
});
```

Uso em todas as camadas:

- Model: `this.config.WORD_LENGTH`, `this.config.MAX_ATTEMPTS`, `this.config.POINTS_*`.
- View: `repeat(${this.config.WORD_LENGTH}, 1fr)`, `for (...; i < this.config.MAX_ATTEMPTS; ...)`.
- Controller: validação do tamanho da palavra, geração da linha vazia.

`Object.freeze` previne mutação acidental. Para mudar o tamanho da palavra ou recalibrar a pontuação, edita-se um único lugar.

### 4. Validação robusta dos dados de entrada

O original tinha o problema admitido em comentário no próprio código:
```js
'en': [..., "CODE", ...] // CODE tem 4 letras, vai dar erro no grid de 5!
```

O Model agora valida o dicionário no construtor:

```js
_validateDictionaries(rawDictionaries) {
    const validated = {};
    for (const [languageCode, words] of Object.entries(rawDictionaries)) {
        const cleaned = words
            .map(word => String(word).toUpperCase().trim())
            .filter(word => word.length === this.config.WORD_LENGTH);

        if (cleaned.length === 0) {
            throw new Error(`Dicionário "${languageCode}" vazio após validação.`);
        }
        validated[languageCode] = cleaned;
    }
    return validated;
}
```

Comportamento:
- Palavras com tamanho errado são descartadas silenciosamente.
- Strings com espaço extra ou caixa baixa são normalizadas.
- Idioma sem palavras válidas → erro explícito no startup (falha cedo, não no meio da partida).

`submitGuess` também valida o tamanho da entrada e devolve `{accepted: false, reason: "invalid_length"}` para que o Controller mostre mensagem amigável.

### 5. Encapsulamento e prefixo `_` para métodos privados

Adotada a convenção `_metodoInterno` para sinalizar API privada (`_evaluateGuess`, `_calculatePoints`, `_handleKeyPress`, `_cacheDomElements`, etc.). API pública continua sem o prefixo. Isso comunica a intenção mesmo sem `private` da linguagem.

### 6. Correção da regra de letras repetidas (defect oculto no original)

O original marcava uma letra como amarela com `p_s.includes(u_w[i])` — sempre que a letra existisse, não importa quantas vezes ela já tivesse sido marcada. Isso é um bug clássico: ao chutar "ALLAP" contra "PLANT", o original marca as duas Ls de amarelo, quando só uma deveria ser amarela e a segunda cinza (porque PLANT só tem um L).

O Model corrige isso com duas passadas, consumindo o "saldo" de letras da palavra-secreta:

```js
_evaluateGuess(guess) {
    const statuses = new Array(this.config.WORD_LENGTH).fill(LetterStatus.ABSENT);
    const remainingLetters = this.secretWord.split("");

    // 1ª passada: marca acertos exatos e remove a letra do saldo.
    for (let position = 0; position < this.config.WORD_LENGTH; position++) {
        if (guess[position] === this.secretWord[position]) {
            statuses[position] = LetterStatus.CORRECT;
            remainingLetters[position] = null;
        }
    }
    // 2ª passada: marca PRESENT só se ainda houver saldo.
    for (let position = 0; position < this.config.WORD_LENGTH; position++) {
        if (statuses[position] === LetterStatus.CORRECT) continue;
        const indexInRemaining = remainingLetters.indexOf(guess[position]);
        if (indexInRemaining !== -1) {
            statuses[position] = LetterStatus.PRESENT;
            remainingLetters[indexInRemaining] = null;
        }
    }
    return statuses;
}
```

Verificado em teste manual: "ALLAP" vs "PLANT" → `[present, correct, absent, absent, present]`.

### 7. Estado imutável onde faz sentido

`GameConfig`, `Messages` e `Dictionaries` usam `Object.freeze`. Não há razão para essas estruturas mudarem em runtime; congelá-las elimina uma categoria de bugs (mutação acidental por uma camada distante).

### 8. Separação visual / código

O HTML original misturava ~110 linhas de CSS dentro de `<style>` e ~75 linhas de JavaScript dentro de `<script>`. Foram extraídos para `style.css` e `js/*.js`. O `index.html` final tem apenas estrutura, classes semânticas e tags `<script>` na ordem correta.

### 9. CSS por classes semânticas, não por estilo inline

O original aplicava `tile.style.background = "#538d4e"` direto no DOM. Refatorado para classes:

```css
.tile--correct { background-color: var(--color-correct); border-color: var(--color-correct); }
.tile--present { background-color: var(--color-present); border-color: var(--color-present); }
.tile--absent  { background-color: var(--color-absent);  border-color: var(--color-absent);  }
```

A View aplica `tile.classList.add("tile--correct")`. Vantagens: o tema pode ser trocado num único arquivo, transições CSS funcionam, e o código JS deixa de carregar valores hexadecimais.

### 10. Internacionalização desacoplada

O original tinha vários `if (i_escolhido === 'pt') ... else ...` espalhados. Toda string de UI traduzível mudou para `Messages.pt.X` / `Messages.en.X` em `config.js`. Para adicionar um terceiro idioma basta editar dois objetos (`Dictionaries` e `Messages`) — nenhuma camada lógica precisa mudar.

## Verificação

Durante o desenvolvimento, a lógica do Model foi exercitada em Node (fora do navegador) para validar:

- Chute correto pontua corretamente e marca `isCorrect`.
- Letras repetidas seguem a regra clássica do Wordle.
- Dicionário com palavra inválida é filtrado no construtor.
- Dicionário totalmente inválido lança erro.
- Tentativa com tamanho diferente é rejeitada com `reason: "invalid_length"`.
- Idioma inválido lança erro.

Todos os casos passaram. Isso só foi possível porque o Model não depende de DOM — exatamente o objetivo da reorganização.

## Conclusão

O código passou de "funciona, mas ninguém mais consegue mexer" para uma base onde cada arquivo tem uma razão clara de existir, cada método tem uma única responsabilidade, e as decisões de configuração estão em um único lugar. Em termos de Code Complete: o código agora *grita* sua intenção em vez de exigir que o leitor decodifique abreviações.
