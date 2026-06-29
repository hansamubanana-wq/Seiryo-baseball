import { Input } from "./engine/input";
import { startLoop } from "./engine/loop";
import { SceneManager } from "./engine/scene";
import { TitleScene } from "./scenes/TitleScene";

const canvas = document.getElementById("game") as HTMLCanvasElement | null;
if (!canvas) throw new Error("#game canvas が見つかりません");
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("2D コンテキストを取得できません");

const input = new Input(window);
const manager = new SceneManager();
manager.bind({ ctx, width: canvas.width, height: canvas.height, input });
manager.push(new TitleScene());

startLoop(
  (dt) => {
    manager.update(dt);
    input.flush();
  },
  () => {
    manager.render();
  },
);
