/** 試合結果表示。ラインスコアと勝敗、タイトルへ戻る。 */
import { clear, rect, strokeRect, text } from "../engine/renderer";
import { Scene, type SceneContext } from "../engine/scene";
import type { GameState } from "../game/state";
import { TitleScene } from "./TitleScene";

export class ResultScene extends Scene {
  constructor(
    private g: GameState,
    private playerSide: "away" | "home",
  ) {
    super();
  }

  override update(c: SceneContext): void {
    if (c.input.wasPressed("Space") || c.input.wasPressed("Enter")) {
      c.manager.replace(new TitleScene());
    }
  }

  override render(c: SceneContext): void {
    const { ctx, width, height } = c;
    clear(ctx, width, height, "#06101d");

    const a = this.g.away;
    const h = this.g.home;
    text(ctx, "ゲームセット", width / 2, 80, { size: 34, bold: true, align: "center", color: "#ffd166" });

    let title: string;
    if (a.runs === h.runs) title = "引き分け";
    else {
      const winner = a.runs > h.runs ? a.team.name : h.team.name;
      const youWon = (a.runs > h.runs ? "away" : "home") === this.playerSide;
      title = `${winner} の勝利${youWon ? "（あなたの勝ち！）" : ""}`;
    }
    text(ctx, title, width / 2, 122, { size: 20, align: "center", color: "#e6edf3" });

    this.drawLineScore(c, width / 2, 170);

    text(ctx, "Space / Enter: タイトルへ", width / 2, height - 40, {
      size: 14,
      align: "center",
      color: "#7d8da3",
    });
  }

  private drawLineScore(c: SceneContext, cx: number, top: number): void {
    const { ctx } = c;
    const innings = this.g.totalInnings;
    const cell = 34;
    const nameW = 180;
    const totalW = nameW + innings * cell + cell * 1.4;
    const x0 = cx - totalW / 2;
    const rowH = 36;

    rect(ctx, x0, top, totalW, rowH * 3, "#0d1b2e");
    strokeRect(ctx, x0, top, totalW, rowH * 3, "#274060", 1);

    // ヘッダ
    for (let i = 0; i < innings; i++) {
      text(ctx, String(i + 1), x0 + nameW + i * cell + cell / 2, top + 24, {
        size: 13,
        align: "center",
        color: "#9fb3c8",
      });
    }
    text(ctx, "R", x0 + nameW + innings * cell + cell * 0.7, top + 24, {
      size: 14,
      align: "center",
      bold: true,
      color: "#ffd166",
    });

    const drawRow = (side: typeof this.g.away, ry: number) => {
      text(ctx, side.team.name, x0 + 12, ry + 24, { size: 15, color: side.team.color });
      for (let i = 0; i < innings; i++) {
        const v = side.lineScore[i];
        text(ctx, v === undefined ? "-" : String(v), x0 + nameW + i * cell + cell / 2, ry + 24, {
          size: 14,
          align: "center",
        });
      }
      text(ctx, String(side.runs), x0 + nameW + innings * cell + cell * 0.7, ry + 24, {
        size: 16,
        align: "center",
        bold: true,
      });
    };
    drawRow(this.g.away, top + rowH);
    drawRow(this.g.home, top + rowH * 2);

    // 安打数
    text(ctx, `安打  ${this.g.away.team.name}: ${this.g.away.hits}   ${this.g.home.team.name}: ${this.g.home.hits}`, cx, top + rowH * 3 + 30, {
      size: 13,
      align: "center",
      color: "#9fb3c8",
    });
  }
}
