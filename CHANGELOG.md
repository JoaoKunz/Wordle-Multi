# Changelog

## DTP 02 — Code quality pass

### Naming
- `r_a` → `currentRowIndex`
- `c_a` → `currentColumnIndex`
- `sc` → `score`
- `rd` → `round`
- `p_s` → `secretWord`
- `m` → `currentRowLetters`
- `i_escolhido` → `language`

### Magic numbers
All numeric literals with semantic meaning (5 letters, 6 attempts, 10 / 5 points)
moved to `GameConfig` in `js/config.js` and consumed across all layers.

### Robust validation
`GameModel._validateDictionaries()` filters out words whose length differs
from `WORD_LENGTH` and rejects empty dictionaries on startup. This catches
the original "CODE" entry (4 letters) silently planted in the English list.

### Algorithm fix
The original used `p_s.includes(u_w[i])` to mark yellow tiles, which over-marks
when the guess has more occurrences of a letter than the secret word.
Replaced with the classic two-pass Wordle rule in `_evaluateGuess()`.

### Encapsulation
Private methods prefixed with `_` in Model, View and Controller to communicate intent.
