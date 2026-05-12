/* ============================================================
   config.js — Constantes de configuração do jogo
   ------------------------------------------------------------
   Centraliza todos os "números mágicos" e textos que antes
   estavam espalhados pelo código. Isto facilita ajustes de
   regras do jogo sem precisar caçar valores no meio da lógica.
   ============================================================ */

const GameConfig = Object.freeze({
    WORD_LENGTH:         5,    // letras por palavra
    MAX_ATTEMPTS:        6,    // tentativas por rodada
    POINTS_CORRECT_SPOT: 10,   // letra certa, posição certa
    POINTS_WRONG_SPOT:   5,    // letra existe, posição errada
    POINTS_ABSENT:       0     // letra inexistente
});

/* Textos exibidos ao usuário, separados por idioma.
   Centralizar aqui evita "if (idioma === 'pt') ..." espalhados
   pelo controller e pela view. */
const Messages = Object.freeze({
    pt: {
        instructions:  "Tente adivinhar a palavra de 5 letras.",
        roundLabel:    "RODADA",
        correctGuess:  "Acertou!",
        gameOver:      "Fim de jogo! A palavra era: ",
        invalidLength: "A palavra precisa ter 5 letras."
    },
    en: {
        instructions:  "Guess the 5-letter word.",
        roundLabel:    "ROUND",
        correctGuess:  "Correct!",
        gameOver:      "Game over! The word was: ",
        invalidLength: "The word must have 5 letters."
    }
});

/* Dicionários de palavras válidas, separados por idioma.
   Foram revisadas para garantir que TODAS tenham exatamente
   WORD_LENGTH letras — o original tinha entradas inválidas
   como "CODE" (4 letras) e "LOGIC" misturado em outro idioma.
   Mesmo assim, o Model valida no carregamento para impedir
   que palavras com tamanho errado quebrem o tabuleiro. */
const Dictionaries = Object.freeze({
    pt: [
        "TESTE", "CLASSE", "DADOS", "PILHA", "SUITE",
        "LIVRO", "CARRO", "CASAS", "PORTA", "BANCO",
        "PRAIA", "VERDE", "AZUIS", "GRANA", "FRUTA"
    ],
    en: [
        "CLEAN", "SMELL", "PRINT", "FILES", "STACK",
        "BREAD", "HOUSE", "WATER", "PLANT", "MUSIC",
        "GREEN", "BLACK", "WHITE", "PIANO", "LIGHT"
    ]
});
