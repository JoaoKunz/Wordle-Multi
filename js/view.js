/* ============================================================
   view.js — Camada View do MVC
   ------------------------------------------------------------
   Responsabilidades:
     * Renderizar o tabuleiro, tiles, pontuação, mensagens.
     * Mostrar/esconder telas (início vs. jogo).
     * Expor "hooks" (onLanguageSelected, onRestart) para que o
       Controller possa reagir a interações do usuário.

   IMPORTANTE: A View NÃO conhece regras de jogo. Ela só recebe
   ordens do Controller ("pinte o tile X de verde", "atualize
   o score para 30") e dispara eventos para fora ("o usuário
   clicou em Português").
   ============================================================ */

class GameView {

    constructor(config) {
        this.config = config;
        this._cacheDomElements();
        this._wireLanguageButtons();
        this._wireRestartButton();
    }

    /* ---------- API consumida pelo Controller ---------- */

    /** Registra callback para quando o usuário escolher um idioma. */
    onLanguageSelected(callback) {
        this._languageCallback = callback;
    }

    /** Registra callback para quando o usuário clicar em "jogar novamente". */
    onRestart(callback) {
        this._restartCallback = callback;
    }

    /** Esconde a tela de início e mostra a tela de jogo. */
    showGameScreen() {
        this.startScreen.hidden = true;
        this.gameScreen.hidden = false;
    }

    /** Atualiza textos que dependem do idioma escolhido. */
    applyLanguageLabels(languageCode) {
        const labels = Messages[languageCode];
        this.instructions.textContent = labels.instructions;
        this.roundLabel.textContent = labels.roundLabel;
    }

    /** Desenha um tabuleiro vazio do tamanho configurado. */
    renderEmptyBoard() {
        this.board.innerHTML = "";
        for (let rowIndex = 0; rowIndex < this.config.MAX_ATTEMPTS; rowIndex++) {
            const row = document.createElement("div");
            row.className = "board__row";
            row.style.gridTemplateColumns = `repeat(${this.config.WORD_LENGTH}, 1fr)`;

            for (let columnIndex = 0; columnIndex < this.config.WORD_LENGTH; columnIndex++) {
                const tile = document.createElement("div");
                tile.className = "tile";
                tile.id = this._tileId(rowIndex, columnIndex);
                row.appendChild(tile);
            }
            this.board.appendChild(row);
        }
        this.board.style.gridTemplateRows = `repeat(${this.config.MAX_ATTEMPTS}, 1fr)`;
    }

    /** Mostra uma letra digitada em um tile (sem cor ainda). */
    setTileLetter(rowIndex, columnIndex, letter) {
        const tile = document.getElementById(this._tileId(rowIndex, columnIndex));
        tile.textContent = letter;
        tile.classList.toggle("tile--filled", letter !== "");
    }

    /** Aplica cores na linha após uma tentativa avaliada. */
    paintRow(rowIndex, letterStatuses) {
        const statusToClass = {
            "correct": "tile--correct",
            "present": "tile--present",
            "absent":  "tile--absent"
        };
        for (let columnIndex = 0; columnIndex < letterStatuses.length; columnIndex++) {
            const tile = document.getElementById(this._tileId(rowIndex, columnIndex));
            tile.classList.remove("tile--filled");
            tile.classList.add(statusToClass[letterStatuses[columnIndex]]);
        }
    }

    updateScore(value) {
        this.scoreField.textContent = value;
    }

    updateRound(value) {
        this.roundField.textContent = value;
    }

    showMessage(text, isError = false) {
        this.messageField.textContent = text;
        this.messageField.classList.toggle("game-message--error", isError);
    }

    clearMessage() {
        this.showMessage("");
    }

    showRestartButton() {
        this.restartButton.hidden = false;
    }

    hideRestartButton() {
        this.restartButton.hidden = true;
    }

    /* ---------- Helpers internos ---------- */

    _cacheDomElements() {
        this.startScreen   = document.getElementById("screen-start");
        this.gameScreen    = document.getElementById("screen-game");
        this.instructions  = document.getElementById("instructions");
        this.roundLabel    = document.getElementById("stat-round-label");
        this.board         = document.getElementById("board");
        this.scoreField    = document.getElementById("stat-score");
        this.roundField    = document.getElementById("stat-round");
        this.messageField  = document.getElementById("game-message");
        this.restartButton = document.getElementById("btn-restart");
    }

    _wireLanguageButtons() {
        const buttons = document.querySelectorAll(".btn-language");
        buttons.forEach(button => {
            button.addEventListener("click", () => {
                const selectedLanguage = button.dataset.language;
                if (this._languageCallback) {
                    this._languageCallback(selectedLanguage);
                }
            });
        });
    }

    _wireRestartButton() {
        this.restartButton.addEventListener("click", () => {
            if (this._restartCallback) this._restartCallback();
        });
    }

    _tileId(rowIndex, columnIndex) {
        return `tile-${rowIndex}-${columnIndex}`;
    }
}
