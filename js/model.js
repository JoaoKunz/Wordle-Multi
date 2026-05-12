/* ============================================================
   model.js — Camada Model do MVC
   ------------------------------------------------------------
   Responsabilidades:
     * Gerenciar o dicionário válido para o idioma escolhido.
     * Sortear a palavra-secreta da rodada.
     * Avaliar a tentativa do jogador letra a letra.
     * Calcular pontuação e manter o estado da partida.

   IMPORTANTE: Esta camada NÃO conhece nem manipula o DOM.
   Toda comunicação com a tela passa pelo Controller, que então
   pede para a View renderizar. Isto torna o Model 100% testável
   de forma isolada (em Jest, console do Node, etc).
   ============================================================ */

const LetterStatus = Object.freeze({
    CORRECT: "correct",   // letra certa, posição certa
    PRESENT: "present",   // letra existe, posição errada
    ABSENT:  "absent"     // letra inexistente
});

class GameModel {

    constructor(config, dictionaries) {
        this.config = config;
        this.dictionaries = this._validateDictionaries(dictionaries);
        this._resetState();
    }

    /* ---------- API pública ---------- */

    /**
     * Inicia uma nova partida no idioma escolhido.
     * @param {string} languageCode — "pt" ou "en"
     */
    startNewGame(languageCode) {
        if (!this.dictionaries[languageCode]) {
            throw new Error(`Idioma não suportado: ${languageCode}`);
        }
        this.language = languageCode;
        this.score = 0;
        this.round = 1;
        this._startNewRound();
    }

    /**
     * Avalia uma tentativa completa.
     * @param {string} guessedWord — palavra de WORD_LENGTH letras.
     * @returns {Object} resultado com tile-status, pontos, etc.
     */
    submitGuess(guessedWord) {
        const normalized = guessedWord.toUpperCase();

        if (normalized.length !== this.config.WORD_LENGTH) {
            return { accepted: false, reason: "invalid_length" };
        }

        const letterStatuses = this._evaluateGuess(normalized);
        const pointsEarned = this._calculatePoints(letterStatuses);
        this.score += pointsEarned;
        this.currentAttempt++;

        const isCorrect = normalized === this.secretWord;
        const noAttemptsLeft = this.currentAttempt >= this.config.MAX_ATTEMPTS;

        return {
            accepted: true,
            letterStatuses,
            pointsEarned,
            totalScore: this.score,
            isCorrect,
            isGameOver: !isCorrect && noAttemptsLeft,
            secretWord: this.secretWord
        };
    }

    /** Avança para uma nova rodada (chamado pelo Controller). */
    advanceRound() {
        this.round++;
        this._startNewRound();
    }

    /* ---------- Getters de leitura ---------- */

    getSecretWord()     { return this.secretWord; }
    getCurrentAttempt() { return this.currentAttempt; }
    getScore()          { return this.score; }
    getRound()          { return this.round; }
    getLanguage()       { return this.language; }

    /* ---------- Lógica interna ---------- */

    _resetState() {
        this.language = null;
        this.secretWord = "";
        this.currentAttempt = 0;
        this.score = 0;
        this.round = 1;
    }

    _startNewRound() {
        this.secretWord = this._pickRandomWord(this.language);
        this.currentAttempt = 0;
    }

    _pickRandomWord(languageCode) {
        const dictionary = this.dictionaries[languageCode];
        const randomIndex = Math.floor(Math.random() * dictionary.length);
        return dictionary[randomIndex];
    }

    /**
     * Avalia letra a letra. Implementa a regra clássica do Wordle:
     * primeiro marca todas as posições CORRETAS, depois marca como
     * PRESENT apenas as letras que ainda têm "espaço" disponível na
     * palavra-secreta. Isto evita o bug clássico em que letras
     * repetidas na tentativa ficavam todas amarelas.
     */
    _evaluateGuess(guess) {
        const statuses = new Array(this.config.WORD_LENGTH).fill(LetterStatus.ABSENT);
        const remainingLetters = this.secretWord.split("");

        // Passada 1: marca acertos exatos e remove letra do "saldo".
        for (let position = 0; position < this.config.WORD_LENGTH; position++) {
            if (guess[position] === this.secretWord[position]) {
                statuses[position] = LetterStatus.CORRECT;
                remainingLetters[position] = null;
            }
        }

        // Passada 2: marca letras presentes em posição errada,
        // consumindo o saldo restante.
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

    _calculatePoints(letterStatuses) {
        let points = 0;
        for (const status of letterStatuses) {
            if (status === LetterStatus.CORRECT)      points += this.config.POINTS_CORRECT_SPOT;
            else if (status === LetterStatus.PRESENT) points += this.config.POINTS_WRONG_SPOT;
            else                                      points += this.config.POINTS_ABSENT;
        }
        return points;
    }

    /**
     * Sanitiza os dicionários no construtor: descarta entradas
     * com tamanho diferente de WORD_LENGTH e normaliza para
     * caixa alta. Falha cedo se algum idioma ficar vazio.
     */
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
}
