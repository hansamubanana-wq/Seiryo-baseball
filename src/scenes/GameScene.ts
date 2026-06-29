/**
 * 試合本体。投球→打撃→結果反映の1球サイクルを操作可能にする。
 * プレイヤーは自チームの攻撃時に打撃、守備時に投球を操作する（相手はCPU）。
 */
import { circle, clear, rect, strokeRect, text } from "../engine/renderer";
import { Scene, type SceneContext } from "../engine/scene";
import { cpuBat, humanSwing, type CpuDecision } from "../game/batting";
import { fieldBattedBall } from "../game/fielding";
import type { ContactResult } from "../game/outcome";
import {
  applyControl,
  courseToTarget,
  cpuChoosePitch,
  isStrike,
  type PitchPlan,
  type Vec2,
} from "../game/pitching";
import { GameState } from "../game/state";
import { drawBases, drawScoreboard } from "../ui/scoreboard";
import { ResultScene } from "./ResultScene";

type Side = "away" | "home";
type Phase = "pitchWait" | "flight" | "result";

export interface GameConfig {
  playerTeam: import("../data/types").Team;
  cpuTeam: import("../data/types").Team;
  playerSide: Side; // プレイヤーは away(先攻) か home(後攻) か
  innings: number;
}

const ZONE = { size: 220 }; // ストライクゾーン描画サイズ(px)

export class GameScene extends Scene {
  private g: GameState;
  private playerSide: Side;

  private phase: Phase = "pitchWait";
  private timer = 0; // 汎用タイマー（秒）

  // 投球選択（人間が投手のとき）
  private course = 4;
  private pitchIndex = 0;

  // 飛行中の状態
  private flightT = 0;
  private flightDur = 0.8;
  private meetMoment = 0.7;
  private startLoc: Vec2 = { x: 0, y: -0.2 };
  private endLoc: Vec2 = { x: 0, y: 0 };
  private currentPlan!: PitchPlan;

  // 打撃（人間が打者のとき）
  private cursor: Vec2 = { x: 0, y: 0 };
  private humanSwung = false;
  private humanSwingT = 0;

  // CPU打者の判断
  private cpuDecision: CpuDecision | null = null;
  private cpuDecided = false;

  private resultColor = "#e6edf3";

  constructor(cfg: GameConfig) {
    super();
    this.playerSide = cfg.playerSide;
    const away = cfg.playerSide === "away" ? cfg.playerTeam : cfg.cpuTeam;
    const home = cfg.playerSide === "home" ? cfg.playerTeam : cfg.cpuTeam;
    this.g = new GameState(away, home, cfg.innings);
  }

  private get offenseIsPlayer(): boolean {
    const battingSide: Side = this.g.half === "top" ? "away" : "home";
    return battingSide === this.playerSide;
  }

  override update(c: SceneContext, dt: number): void {
    switch (this.phase) {
      case "pitchWait":
        this.updatePitchWait(c, dt);
        break;
      case "flight":
        this.updateFlight(c, dt);
        break;
      case "result":
        this.updateResult(c, dt);
        break;
    }
  }

  // ---- 投球待ち ----
  private updatePitchWait(c: SceneContext, dt: number): void {
    if (this.offenseIsPlayer) {
      // CPUが投げる：少し待って自動投球
      this.timer += dt;
      if (this.timer > 0.6) this.startPitch(this.cpuPlan());
      return;
    }
    // 人間が投げる：コース・球種を選んで投球
    const pitches = this.g.pitcher.pitching?.pitches ?? [];
    if (c.input.wasPressed("ArrowLeft")) this.course = clampCourseCol(this.course, -1);
    if (c.input.wasPressed("ArrowRight")) this.course = clampCourseCol(this.course, +1);
    if (c.input.wasPressed("ArrowUp")) this.course = clampCourseRow(this.course, -1);
    if (c.input.wasPressed("ArrowDown")) this.course = clampCourseRow(this.course, +1);
    for (let i = 0; i < pitches.length && i < 9; i++) {
      if (c.input.wasPressed(`Digit${i + 1}`)) this.pitchIndex = i;
    }
    if (c.input.wasPressed("Space") && pitches.length > 0) {
      const control = this.g.pitcher.pitching?.control ?? 50;
      const target = courseToTarget(this.course);
      const plan: PitchPlan = { course: this.course, pitch: pitches[this.pitchIndex] };
      this.startPitch(plan, applyControl(target, control));
    }
  }

  private cpuPlan(): { plan: PitchPlan; loc: Vec2 } {
    const p = this.g.pitcher.pitching!;
    const plan = cpuChoosePitch(p, this.g.balls, this.g.strikes);
    const loc = applyControl(courseToTarget(plan.course), p.control);
    return { plan, loc };
  }

  private startPitch(arg: PitchPlan | { plan: PitchPlan; loc: Vec2 }, loc?: Vec2): void {
    const plan = "plan" in arg ? arg.plan : arg;
    const finalLoc = "loc" in arg ? arg.loc : loc!;
    this.currentPlan = plan;
    const velocity = this.g.pitcher.pitching?.velocity ?? 140;
    this.flightDur = clamp(1.05 - (velocity - 135) / 100 * 0.5, 0.5, 1.05);
    this.meetMoment = this.flightDur * 0.88;
    this.flightT = 0;
    this.startLoc = { x: finalLoc.x * 0.3, y: -1.6 };
    this.endLoc = finalLoc;
    this.humanSwung = false;
    this.humanSwingT = 0;
    this.cpuDecision = null;
    this.cpuDecided = false;
    this.cursor = { x: this.endLoc.x * 0, y: 0 };
    this.phase = "flight";
    this.timer = 0;
  }

  // ---- 飛行中 ----
  private updateFlight(c: SceneContext, dt: number): void {
    this.flightT += dt;

    if (this.offenseIsPlayer) {
      // 人間が打者：カーソル移動とスイング
      const sp = 2.4 * dt;
      if (c.input.isDown("ArrowLeft") || c.input.isDown("KeyA")) this.cursor.x -= sp;
      if (c.input.isDown("ArrowRight") || c.input.isDown("KeyD")) this.cursor.x += sp;
      if (c.input.isDown("ArrowUp") || c.input.isDown("KeyW")) this.cursor.y -= sp;
      if (c.input.isDown("ArrowDown") || c.input.isDown("KeyS")) this.cursor.y += sp;
      this.cursor.x = clamp(this.cursor.x, -1.4, 1.4);
      this.cursor.y = clamp(this.cursor.y, -1.4, 1.4);
      if (!this.humanSwung && c.input.wasPressed("Space")) {
        this.humanSwung = true;
        this.humanSwingT = this.flightT;
      }
    } else if (!this.cpuDecided && this.flightT >= this.meetMoment) {
      // CPU打者：ミート地点で判断
      const b = this.g.batter.batting;
      this.cpuDecision = cpuBat(
        b,
        this.endLoc,
        this.currentPlan.pitch.break,
        this.g.balls,
        this.g.strikes,
      );
      this.cpuDecided = true;
    }

    if (this.flightT >= this.flightDur) {
      this.resolvePitch();
    }
  }

  private resolvePitch(): void {
    const pitch = this.currentPlan.pitch;
    if (this.offenseIsPlayer) {
      if (this.humanSwung) {
        const err = this.humanSwingT - this.meetMoment;
        const res = humanSwing(this.g.batter.batting, err, this.cursor, this.endLoc, pitch.break);
        this.applyContact(res);
      } else {
        this.applyTakenPitch();
      }
    } else {
      const d = this.cpuDecision;
      if (d && d.swing) {
        this.applyContact(d.result);
      } else {
        this.applyTakenPitch();
      }
    }
    this.enterResult();
  }

  private applyContact(res: ContactResult): void {
    if (res.type === "miss") {
      this.g.swingStrike();
      this.resultColor = "#9fb3c8";
    } else if (res.type === "foul") {
      this.g.foul();
      this.resultColor = "#9fb3c8";
    } else {
      const out = fieldBattedBall(res.batted, this.g.batter.batting.speed);
      this.g.applyInPlay(out);
      this.resultColor = out.type === "hit" ? "#5ad469" : "#ef9f43";
    }
  }

  private applyTakenPitch(): void {
    if (isStrike(this.endLoc)) {
      this.g.calledStrike();
      this.resultColor = "#ffd166";
    } else {
      this.g.ball();
      this.resultColor = "#5ad469";
    }
  }

  private enterResult(): void {
    this.phase = "result";
    // 大きな出来事は長めに表示
    const big = this.g.lastPlay.includes("ホームラン") || this.g.lastPlay.includes("サヨナラ");
    this.timer = big ? 2.2 : this.g.lastPlay.includes("ヒット") || this.g.lastPlay.includes("ベース") ? 1.4 : 0.9;
  }

  private updateResult(c: SceneContext, dt: number): void {
    this.timer -= dt;
    if (this.timer <= 0 || c.input.wasPressed("Space")) {
      if (this.g.gameOver) {
        c.manager.replace(new ResultScene(this.g, this.playerSide));
      } else {
        this.phase = "pitchWait";
        this.timer = 0;
        this.course = 4;
      }
    }
  }

  // ---- 描画 ----
  override render(c: SceneContext): void {
    const { ctx, width, height } = c;
    clear(ctx, width, height);

    drawScoreboard(ctx, this.g, 16, 12, width - 32);

    // 中央：ストライクゾーン
    const cx = width / 2;
    const cy = 300;
    const half = ZONE.size / 2;
    this.drawZone(ctx, cx, cy, half);

    // ボール
    if (this.phase === "flight" || this.phase === "result") {
      const t = Math.min(this.flightT / this.flightDur, 1);
      const pos = this.ballPosAt(t);
      const s = this.nToScreen(cx, cy, half, pos);
      // 落下/曲がりを少し誇張、近づくと大きく
      const r = 6 + t * 6;
      circle(ctx, s.x, s.y, r, "#ffffff");
    }

    // 打撃カーソル（人間打者のとき）
    if (this.offenseIsPlayer && this.phase !== "result") {
      const s = this.nToScreen(cx, cy, half, this.cursor);
      ctx.strokeStyle = this.humanSwung ? "#ef767a" : "#3da9fc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 投球コース選択（人間投手・投球待ち）
    if (!this.offenseIsPlayer && this.phase === "pitchWait") {
      const t = courseToTarget(this.course);
      const s = this.nToScreen(cx, cy, half, t);
      strokeRect(ctx, s.x - 28, s.y - 28, 56, 56, "#ffd166", 3);
    }

    drawBases(ctx, this.g, cx + 250, cy - 120, 14);
    this.drawInfo(c, cx, cy, half);
  }

  private drawZone(ctx: CanvasRenderingContext2D, cx: number, cy: number, half: number): void {
    // ホームベース風の枠
    rect(ctx, cx - half - 30, cy - half - 30, half * 2 + 60, half * 2 + 60, "#0a1a2c");
    strokeRect(ctx, cx - half, cy - half, half * 2, half * 2, "#9fb3c8", 2);
    ctx.strokeStyle = "#2a3b55";
    ctx.lineWidth = 1;
    for (let i = 1; i < 3; i++) {
      const gx = cx - half + (half * 2 * i) / 3;
      ctx.beginPath();
      ctx.moveTo(gx, cy - half);
      ctx.lineTo(gx, cy + half);
      ctx.stroke();
      const gy = cy - half + (half * 2 * i) / 3;
      ctx.beginPath();
      ctx.moveTo(cx - half, gy);
      ctx.lineTo(cx + half, gy);
      ctx.stroke();
    }
  }

  private nToScreen(cx: number, cy: number, half: number, n: Vec2): Vec2 {
    return { x: cx + n.x * half, y: cy + n.y * half };
  }

  /** 飛行補間。終盤に球種の変化(break)を効かせる。 */
  private ballPosAt(t: number): Vec2 {
    const p = this.currentPlan.pitch;
    const ease = t * t; // 変化は終盤ほど大きく
    const x = this.startLoc.x + (this.endLoc.x - this.startLoc.x) * t + p.dx * p.break * 0.5 * ease;
    const y = this.startLoc.y + (this.endLoc.y - this.startLoc.y) * t + p.dy * p.break * 0.5 * ease;
    return { x, y };
  }

  private drawInfo(c: SceneContext, cx: number, cy: number, half: number): void {
    const { ctx, width, height } = c;
    const batter = this.g.batter;
    const pitcher = this.g.pitcher;

    // 打者・投手情報
    text(ctx, `打者 ${batter.name} [${batter.position}]`, 24, cy + half + 36, { size: 15 });
    text(
      ctx,
      `ミート${batter.batting.meet} / パワー${batter.batting.power} / 走力${batter.batting.speed}`,
      24,
      cy + half + 56,
      { size: 12, color: "#9fb3c8" },
    );
    text(ctx, `投手 ${pitcher.name}`, width - 24, cy + half + 36, { size: 15, align: "right" });
    const vel = pitcher.pitching?.velocity ?? 0;
    text(ctx, `球速${vel}km/h`, width - 24, cy + half + 56, {
      size: 12,
      color: "#9fb3c8",
      align: "right",
    });

    // 実況
    text(ctx, this.g.lastPlay, cx, 120, { size: 20, bold: true, align: "center", color: this.resultColor });

    // 操作ガイド
    const guide = this.controlGuide();
    text(ctx, guide, cx, height - 16, { size: 12, align: "center", color: "#7d8da3" });

    // 球種リスト（人間投手）
    if (!this.offenseIsPlayer && this.phase === "pitchWait") {
      const pitches = pitcher.pitching?.pitches ?? [];
      const list = pitches.map((p, i) => `${i + 1}:${p.label}${i === this.pitchIndex ? "◀" : ""}`).join("  ");
      text(ctx, list, cx, cy + half + 90, { size: 13, align: "center", color: "#ffd166" });
    }
  }

  private controlGuide(): string {
    if (this.phase === "result") return "Space: 次へ";
    if (this.offenseIsPlayer) return "[打撃] 矢印/WASD: ミート移動  Space: スイング";
    if (this.phase === "pitchWait") return "[投球] 矢印: コース  数字: 球種  Space: 投球";
    return "投球中…";
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clampCourseCol(course: number, d: number): number {
  const col = course % 3;
  const row = Math.floor(course / 3);
  return row * 3 + clamp(col + d, 0, 2);
}

function clampCourseRow(course: number, d: number): number {
  const col = course % 3;
  const row = Math.floor(course / 3);
  return clamp(row + d, 0, 2) * 3 + col;
}
