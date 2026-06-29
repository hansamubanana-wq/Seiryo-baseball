/** チーム選択・試合設定。 */
import { clear, rect, strokeRect, text } from "../engine/renderer";
import { Scene, type SceneContext } from "../engine/scene";
import { loadTeams } from "../data/storage";
import type { Team } from "../data/types";
import { GameScene } from "./GameScene";
import { TitleScene } from "./TitleScene";

const INNINGS_OPTIONS = [3, 6, 9];

export class TeamSelectScene extends Scene {
  private teams: Team[] = [];
  private playerIdx = 0;
  private cpuIdx = 1;
  private sideIdx = 0; // 0=先攻(away), 1=後攻(home)
  private inningsIdx = 2; // 既定9回
  private field = 0; // 0:自,1:相手,2:先後,3:回数,4:開始

  override onEnter(): void {
    this.teams = loadTeams();
    if (this.teams.length > 1) this.cpuIdx = 1;
    else this.cpuIdx = 0;
  }

  override update(c: SceneContext): void {
    const FIELDS = 5;
    if (c.input.wasPressed("ArrowUp")) this.field = (this.field + FIELDS - 1) % FIELDS;
    if (c.input.wasPressed("ArrowDown")) this.field = (this.field + 1) % FIELDS;

    const left = c.input.wasPressed("ArrowLeft");
    const right = c.input.wasPressed("ArrowRight");
    const d = left ? -1 : right ? 1 : 0;
    if (d !== 0) this.changeField(d);

    if (c.input.wasPressed("Enter") || c.input.wasPressed("Space")) {
      if (this.field === 4) this.start(c);
    }
    if (c.input.wasPressed("Escape") || c.input.wasPressed("Backspace")) {
      c.manager.replace(new TitleScene());
    }
  }

  private changeField(d: number): void {
    const n = this.teams.length;
    switch (this.field) {
      case 0:
        this.playerIdx = (this.playerIdx + d + n) % n;
        break;
      case 1:
        this.cpuIdx = (this.cpuIdx + d + n) % n;
        break;
      case 2:
        this.sideIdx = (this.sideIdx + d + 2) % 2;
        break;
      case 3:
        this.inningsIdx = (this.inningsIdx + d + INNINGS_OPTIONS.length) % INNINGS_OPTIONS.length;
        break;
    }
  }

  private start(c: SceneContext): void {
    const playerTeam = this.teams[this.playerIdx];
    const cpuTeam = this.teams[this.cpuIdx];
    c.manager.replace(
      new GameScene({
        playerTeam,
        cpuTeam,
        playerSide: this.sideIdx === 0 ? "away" : "home",
        innings: INNINGS_OPTIONS[this.inningsIdx],
      }),
    );
  }

  override render(c: SceneContext): void {
    const { ctx, width, height } = c;
    clear(ctx, width, height, "#06101d");
    text(ctx, "試合設定", width / 2, 70, { size: 28, bold: true, align: "center", color: "#ffd166" });

    if (this.teams.length === 0) {
      text(ctx, "チームがありません。タイトルから編集してください。", width / 2, 200, {
        size: 16,
        align: "center",
        color: "#ef767a",
      });
      return;
    }

    const rows = [
      { label: "自チーム", value: this.teams[this.playerIdx].name, color: this.teams[this.playerIdx].color },
      { label: "相手チーム", value: this.teams[this.cpuIdx].name, color: this.teams[this.cpuIdx].color },
      { label: "攻撃", value: this.sideIdx === 0 ? "先攻（表）" : "後攻（裏）", color: "#e6edf3" },
      { label: "イニング", value: `${INNINGS_OPTIONS[this.inningsIdx]} 回`, color: "#e6edf3" },
      { label: "▶ 試合開始", value: "", color: "#5ad469" },
    ];

    const x = width / 2 - 220;
    const w = 440;
    rows.forEach((r, i) => {
      const y = 140 + i * 64;
      const selected = i === this.field;
      if (selected) {
        rect(ctx, x, y - 30, w, 48, "#13325b");
        strokeRect(ctx, x, y - 30, w, 48, "#3da9fc", 2);
      }
      text(ctx, r.label, x + 18, y, { size: 18, bold: selected });
      if (r.value) {
        text(ctx, `◀ ${r.value} ▶`, x + w - 18, y, { size: 18, align: "right", color: r.color });
      }
    });

    text(ctx, "↑↓: 項目  ←→: 変更  Enter: 開始  Esc: 戻る", width / 2, height - 28, {
      size: 13,
      align: "center",
      color: "#7d8da3",
    });
  }
}
