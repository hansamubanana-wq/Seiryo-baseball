/**
 * 選手・チーム編集。能力値はキー操作で調整、名前等は prompt で入力。
 * 変更は即 localStorage に保存（storage 層）。
 */
import { clear, rect, strokeRect, text } from "../engine/renderer";
import { Scene, type SceneContext } from "../engine/scene";
import { loadTeams, resetSave, saveTeams } from "../data/storage";
import { POSITIONS, type Player, type Position, type Team } from "../data/types";
import { TitleScene } from "./TitleScene";

interface Field {
  label: string;
  get(): number | string;
  change(d: number): void;
}

export class EditorScene extends Scene {
  private teams: Team[] = [];
  private teamIdx = 0;
  private playerIdx = 0;
  private mode: "players" | "stats" = "players";
  private statIdx = 0;
  private saved = "";

  override onEnter(): void {
    this.teams = loadTeams();
  }

  private get team(): Team {
    return this.teams[this.teamIdx];
  }

  private get player(): Player {
    return this.team.players[this.playerIdx];
  }

  private persist(): void {
    saveTeams(this.teams);
    this.saved = "保存しました";
  }

  private fields(): Field[] {
    const p = this.player;
    const b = p.batting;
    const fs: Field[] = [
      {
        label: "守備位置",
        get: () => p.position,
        change: (d) => {
          const i = POSITIONS.indexOf(p.position);
          p.position = POSITIONS[(i + d + POSITIONS.length) % POSITIONS.length] as Position;
          this.persist();
        },
      },
      { label: "ミート", get: () => b.meet, change: (d) => this.adj(() => (b.meet = clampStat(b.meet + d))) },
      { label: "パワー", get: () => b.power, change: (d) => this.adj(() => (b.power = clampStat(b.power + d))) },
      { label: "走力", get: () => b.speed, change: (d) => this.adj(() => (b.speed = clampStat(b.speed + d))) },
      {
        label: "弾道(1-4)",
        get: () => b.trajectory,
        change: (d) => this.adj(() => (b.trajectory = clamp(b.trajectory + d, 1, 4))),
      },
    ];
    if (p.pitching) {
      const pi = p.pitching;
      fs.push(
        { label: "球速", get: () => pi.velocity, change: (d) => this.adj(() => (pi.velocity = clamp(pi.velocity + d, 110, 175))) },
        { label: "制球", get: () => pi.control, change: (d) => this.adj(() => (pi.control = clampStat(pi.control + d))) },
        { label: "スタミナ", get: () => pi.stamina, change: (d) => this.adj(() => (pi.stamina = clampStat(pi.stamina + d))) },
      );
    }
    return fs;
  }

  private adj(fn: () => void): void {
    fn();
    this.persist();
  }

  override update(c: SceneContext): void {
    const inp = c.input;
    if (inp.wasPressed("Escape") || inp.wasPressed("Backspace")) {
      if (this.mode === "stats") this.mode = "players";
      else c.manager.replace(new TitleScene());
      return;
    }

    if (this.mode === "players") {
      this.updatePlayers(c);
    } else {
      this.updateStats(c);
    }
  }

  private updatePlayers(c: SceneContext): void {
    const inp = c.input;
    const players = this.team.players;
    if (inp.wasPressed("ArrowUp")) this.playerIdx = (this.playerIdx + players.length - 1) % players.length;
    if (inp.wasPressed("ArrowDown")) this.playerIdx = (this.playerIdx + 1) % players.length;
    // チーム切替: [ ]
    if (inp.wasPressed("BracketLeft")) this.switchTeam(-1);
    if (inp.wasPressed("BracketRight")) this.switchTeam(1);
    if (inp.wasPressed("Enter") || inp.wasPressed("Space")) {
      this.mode = "stats";
      this.statIdx = 0;
    }
    if (inp.wasPressed("KeyR")) this.rename();
    if (inp.wasPressed("KeyA")) this.addPlayer();
    if (inp.wasPressed("KeyN")) this.newTeam();
    if (inp.wasPressed("KeyZ")) this.resetAll();
  }

  private updateStats(c: SceneContext): void {
    const inp = c.input;
    const fs = this.fields();
    if (inp.wasPressed("ArrowUp")) this.statIdx = (this.statIdx + fs.length - 1) % fs.length;
    if (inp.wasPressed("ArrowDown")) this.statIdx = (this.statIdx + 1) % fs.length;
    const big = inp.isDown("ShiftLeft") || inp.isDown("ShiftRight");
    const step = big ? 10 : 1;
    if (inp.wasPressed("ArrowLeft")) fs[this.statIdx].change(-step);
    if (inp.wasPressed("ArrowRight")) fs[this.statIdx].change(step);
    if (inp.wasPressed("KeyR")) this.rename();
  }

  private switchTeam(d: number): void {
    this.teamIdx = (this.teamIdx + d + this.teams.length) % this.teams.length;
    this.playerIdx = 0;
  }

  private rename(): void {
    const v = window.prompt("選手名", this.player.name);
    if (v && v.trim()) {
      this.player.name = v.trim();
      this.persist();
    }
  }

  private addPlayer(): void {
    const v = window.prompt("追加する選手名", "新選手");
    if (!v || !v.trim()) return;
    const p: Player = {
      id: `p_${Date.now().toString(36)}`,
      name: v.trim(),
      position: "DH",
      bats: "R",
      batting: { meet: 50, power: 50, speed: 50, trajectory: 2 },
    };
    this.team.players.push(p);
    this.playerIdx = this.team.players.length - 1;
    this.persist();
  }

  private newTeam(): void {
    const v = window.prompt("新チーム名（現在のチームを複製します）", `${this.team.name} コピー`);
    if (!v || !v.trim()) return;
    const clone: Team = JSON.parse(JSON.stringify(this.team));
    clone.id = `team_${Date.now().toString(36)}`;
    clone.name = v.trim();
    this.teams.push(clone);
    this.teamIdx = this.teams.length - 1;
    this.playerIdx = 0;
    this.persist();
  }

  private resetAll(): void {
    if (window.confirm("全データを初期サンプルに戻しますか？")) {
      this.teams = resetSave().teams;
      this.teamIdx = 0;
      this.playerIdx = 0;
      this.saved = "初期化しました";
    }
  }

  override render(c: SceneContext): void {
    const { ctx, width, height } = c;
    clear(ctx, width, height, "#06101d");
    text(ctx, "選手・チーム編集", 24, 40, { size: 24, bold: true, color: "#ffd166" });
    text(ctx, `チーム: ${this.team.name}  ([ ]で切替)`, 24, 70, { size: 15, color: this.team.color });
    if (this.saved) text(ctx, this.saved, width - 24, 40, { size: 13, align: "right", color: "#5ad469" });

    // 左：選手一覧
    const listX = 24;
    const listY = 96;
    const rowH = 30;
    this.team.players.forEach((p, i) => {
      const y = listY + i * rowH;
      const selected = i === this.playerIdx;
      if (selected) {
        rect(ctx, listX - 6, y - 18, 360, rowH - 4, this.mode === "players" ? "#13325b" : "#0f2240");
        strokeRect(ctx, listX - 6, y - 18, 360, rowH - 4, "#3da9fc", 1);
      }
      const role = p.pitching ? "投" : "野";
      text(ctx, `${role} ${p.position.padEnd(2, " ")}  ${p.name}`, listX, y, {
        size: 15,
        color: selected ? "#ffffff" : "#cdd9e5",
      });
    });

    // 右：選択選手のステータス
    const sx = 430;
    let sy = 110;
    text(ctx, this.player.name, sx, sy, { size: 20, bold: true });
    sy += 12;
    text(ctx, this.player.pitching ? "投手" : "野手", sx, sy + 12, { size: 13, color: "#9fb3c8" });
    sy += 40;
    const fs = this.fields();
    fs.forEach((f, i) => {
      const y = sy + i * 34;
      const selected = this.mode === "stats" && i === this.statIdx;
      if (selected) {
        rect(ctx, sx - 8, y - 20, 330, 30, "#13325b");
        strokeRect(ctx, sx - 8, y - 20, 330, 30, "#3da9fc", 2);
      }
      text(ctx, f.label, sx, y, { size: 16 });
      const val = f.get();
      text(ctx, typeof val === "number" ? `◀ ${val} ▶` : `◀ ${val} ▶`, sx + 320, y, {
        size: 16,
        align: "right",
        color: "#ffd166",
      });
    });

    // 操作ガイド
    const guide =
      this.mode === "players"
        ? "↑↓:選手  Enter:能力編集  R:改名  A:選手追加  N:チーム複製  Z:初期化  Esc:戻る"
        : "↑↓:項目  ←→:増減(Shiftで10)  R:改名  Esc:一覧へ";
    text(ctx, guide, width / 2, height - 18, { size: 12, align: "center", color: "#7d8da3" });

    // 球種表示（投手）
    if (this.player.pitching) {
      const list = this.player.pitching.pitches.map((p) => p.label).join("・");
      text(ctx, `球種: ${list}`, sx, sy + fs.length * 34 + 16, { size: 13, color: "#9fb3c8" });
    }
  }
}

function clampStat(v: number): number {
  return clamp(v, 1, 100);
}
function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
