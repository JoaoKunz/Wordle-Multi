/* ============================================================
   controller.js — Camada Controller do MVC
   ------------------------------------------------------------
   Responsabilidades:
     * Receber eventos do usuário (teclado e cliques).
     * Pedir avaliações ao Model.
     * Pedir renderizações à View.
     * Coordenar a transição entre estados (tela inicial → jogo
       → próxima rodada / fim de jogo).

   Esta é a única classe que conhece TANTO o Model quanto a View.
   Por isso ela é o "tradutor" entre as duas camadas.
   ============================================================ */

class GameController {

    constructor(model, view) {
        this.model = model;
        this.view = view;

        // estado local de digitação (não pertence ao Model porque é puramente UI)
        this.currentRowIndex = 0;
        this.currentColumnIndex = 0;
        this.currentRowLetters = [];
        this.acceptingInput = false;
    }

    /** Ponto de entrada — registra listeners e mostra a tela inicial. */
    start() {
        this.view.onLanguageSelected(language => this._handleLanguageSelection(language));
        this.view.onRestart(() => this._handleRestart());
        document.addEventListener("keydown", event => this._handleKeyPress(event));
    }

    /* ---------- Handlers de evento ---------- */

    _handleLanguageSelection(languageCode) {
        this.model.startNewGame(languageCode);
        this.view.applyLanguageLabels(languageCode);
        this.view.showGameScreen();
        this._beginNewRound();
    }

    _handleRestart() {
        const currentLanguage = this.model.getLanguage();
        this.model.startNewGame(currentLanguage);
        this.view.updateScore(this.model.getScore());
        this.view.updateRound(this.model.getRound());
        this.view.hideRestartButton();
        this.view.clearMessage();
        this._beginNewRound();
    }

    _handleKeyPress(event) {
        if (!this.acceptingInput) return;

        const key = event.key.toUpperCase();

        if (key === "BACKSPACE") {
            this._eraseLastLetter();
        } else if (key === "ENTER") {
            this._submitCurrentRow();
        } else if (this._isLetterKey(key)) {
            this._typeLetter(key);
        }
    }

    /* ---------- Ações de digitação ---------- */

    _typeLetter(letter) {
        if (this.currentColumnIndex >= this.model.config.WORD_LENGTH) return;

        this.currentRowLetters[this.currentColumnIndex] = letter;
        this.view.setTileLetter(this.currentRowIndex, this.currentColumnIndex, letter);
        this.currentColumnIndex++;
    }

    _eraseLastLetter() {
        if (this.currentColumnIndex === 0) return;

        this.currentColumnIndex--;
        this.currentRowLetters[this.currentColumnIndex] = "";
        this.view.setTileLetter(this.currentRowIndex, this.currentColumnIndex, "");
    }

    _submitCurrentRow() {
        if (this.currentColumnIndex !== this.model.config.WORD_LENGTH) {
            const language = this.model.getLanguage();
            this.view.showMessage(Messages[language].invalidLength, true);
            return;
        }

        const guessedWord = this.currentRowLetters.join("");
        const result = this.model.submitGuess(guessedWord);

        if (!result.accepted) {
            return; // o Model rejeitou a tentativa
        }

        this.view.clearMessage();
        this.view.paintRow(this.currentRowIndex, result.letterStatuses);
        this.view.updateScore(result.totalScore);

        if (result.isCorrect) {
            this._handleCorrectGuess();
        } else if (result.isGameOver) {
            this._handleGameOver(result.secretWord);
        } else {
            this._moveToNextRow();
        }
    }

    /* ---------- Transições de estado ---------- */

    _beginNewRound() {
        this.view.renderEmptyBoard();
        this.view.updateScore(this.model.getScore());
        this.view.updateRound(this.model.getRound());
        this.currentRowIndex = 0;
        this.currentColumnIndex = 0;
        this.currentRowLetters = new Array(this.model.config.WORD_LENGTH).fill("");
        this.acceptingInput = true;
    }

    _moveToNextRow() {
        this.currentRowIndex++;
        this.currentColumnIndex = 0;
        this.currentRowLetters = new Array(this.model.config.WORD_LENGTH).fill("");
    }

    _handleCorrectGuess() {
        const language = this.model.getLanguage();
        this.view.showMessage(Messages[language].correctGuess);
        this.acceptingInput = false;

        // pequena pausa antes de iniciar a próxima rodada
        setTimeout(() => {
            this.model.advanceRound();
            this.view.clearMessage();
            this._beginNewRound();
        }, 1200);
    }

    _handleGameOver(secretWord) {
        const language = this.model.getLanguage();
        this.view.showMessage(Messages[language].gameOver + secretWord, true);
        this.view.showRestartButton();
        this.acceptingInput = false;
    }

    /* ---------- Helpers ---------- */

    _isLetterKey(key) {
        return /^[A-Z]$/.test(key);
    }
}
