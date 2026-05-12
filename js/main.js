/* ============================================================
   main.js — Bootstrap da aplicação
   ------------------------------------------------------------
   Monta as três camadas (Model, View, Controller) e inicia o
   ciclo de eventos. É o único ponto onde elas se conhecem.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
    const model      = new GameModel(GameConfig, Dictionaries);
    const view       = new GameView(GameConfig);
    const controller = new GameController(model, view);
    controller.start();
});
