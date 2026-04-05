import { Game } from "./Game";

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("#game-canvas not found");
  }

  const game = new Game(canvas);
  game.start();

  // デバッグ用にグローバルから触れるようにしておく
  (window as unknown as Record<string, unknown>)["__game"] = game;
});
