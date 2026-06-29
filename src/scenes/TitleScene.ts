/** タイトル画面。メニューを上下キーで選択。 */
import { clear, rect, strokeRect, text } from "../engine/renderer";
import { Scene, type SceneContext } from "../engine/scene";
import { EditorScene } from "./EditorScene";
import { TeamSelectScene } from "./TeamSelectScene";

const ITEMS = ["試合開始", "選手・チーム編集"] as const;

export class TitleScene extends Scene {
  private index = 0;

  override update(c: SceneContext): void {
    if (c.input.wasPressed("ArrowUp")) this.index = (this.index + ITEMS.length - 1) % ITEMS.length;
    if (c.input.wasPressed("ArrowDown")) this.index = (this.index + 1) % ITEMS.length;
    if (c.input.wasPressed("Enter") || c.input.wasPressed("Space")) {
      if (this.index === 0) c.manager.replace(new TeamSelectScene());
      else c.manager.replace(new EditorScene());
    }
  }

  override render(c: SceneContext): void {
    const { ctx, width, height } = c;
    clear(ctx, width, height, "#06101d");

    text(ctx, "SEIRYO", width / 2, 160, { size: 64, bold: true, align: "center", color: "#3da9fc" });
    text(ctx, "BASEBALL", width / 2, 224, { size: 56, bold: true, align: "center", color: "#ffd166" });
    text(ctx, "オフライン プロスピ風 野球ゲーム", width / 2, 268, {
      size: 16,
      align: "center",
      color: "#9fb3c8",
    });

    const baseY = 360;
    ITEMS.forEach((item, i) => {
      const y = baseY + i * 54;
      const selected = i === this.index;
      if (selected) {
        rect(ctx, width / 2 - 150, y - 28, 300, 42, "#13325b");
        strokeRect(ctx, width / 2 - 150, y - 28, 300, 42, "#3da9fc", 2);
      }
      text(ctx, item, width / 2, y, {
        size: 22,
        align: "center",
        bold: selected,
        color: selected ? "#ffffff" : "#9fb3c8",
      });
    });

    text(ctx, "↑↓: 選択   Enter/Space: 決定", width / 2, height - 30, {
      size: 13,
      align: "center",
      color: "#7d8da3",
    });
  }
}
