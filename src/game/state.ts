/**
 * 試合の進行状態とルール適用（権威ロジック）。
 * GameScene から駆動され、描画には依存しない（将来のサーバー権威化を想定）。
 */
import type { Player, Team } from "../data/types";
import { advance, emptyBases, walk, type Bases } from "./baserunning";
import type { BattedResult, HitResult, OutKind } from "./outcome";

export type Half = "top" | "bottom";

export interface TeamSide {
  team: Team;
  battingIndex: number;
  pitcherIndex: number;
  runs: number;
  hits: number;
  /** イニング毎の得点（index = inning-1）。 */
  lineScore: number[];
}

function makeSide(team: Team): TeamSide {
  return { team, battingIndex: 0, pitcherIndex: 0, runs: 0, hits: 0, lineScore: [] };
}

function findPlayer(team: Team, id: string): Player {
  const p = team.players.find((pl) => pl.id === id);
  if (!p) throw new Error(`player not found: ${id} in ${team.name}`);
  return p;
}

export class GameState {
  readonly away: TeamSide;
  readonly home: TeamSide;
  readonly totalInnings: number;

  inning = 1;
  half: Half = "top";
  outs = 0;
  balls = 0;
  strikes = 0;
  bases: Bases = emptyBases();
  gameOver = false;
  lastPlay = "プレイボール！";

  constructor(awayTeam: Team, homeTeam: Team, totalInnings = 9) {
    this.away = makeSide(awayTeam);
    this.home = makeSide(homeTeam);
    this.totalInnings = totalInnings;
  }

  get battingSide(): TeamSide {
    return this.half === "top" ? this.away : this.home;
  }

  get fieldingSide(): TeamSide {
    return this.half === "top" ? this.home : this.away;
  }

  get batter(): Player {
    const side = this.battingSide;
    return findPlayer(side.team, side.team.lineup[side.battingIndex]);
  }

  get pitcher(): Player {
    const side = this.fieldingSide;
    return findPlayer(side.team, side.team.pitchers[side.pitcherIndex]);
  }

  // ---- 得点 ----
  private addRuns(n: number): void {
    if (n <= 0) return;
    const side = this.battingSide;
    side.runs += n;
    side.lineScore[this.inning - 1] = (side.lineScore[this.inning - 1] ?? 0) + n;
    this.checkWalkOff();
  }

  // ---- 1球の結果 ----
  ball(): void {
    if (this.gameOver) return;
    this.balls += 1;
    this.lastPlay = "ボール";
    if (this.balls >= 4) {
      const { bases, runs } = walk(this.bases);
      this.bases = bases;
      this.lastPlay = `${this.batter.name}：四球`;
      this.addRuns(runs);
      this.finishPlateAppearance(false);
    }
  }

  calledStrike(): void {
    if (this.gameOver) return;
    this.strikes += 1;
    this.lastPlay = "見逃しストライク";
    if (this.strikes >= 3) this.strikeout(false);
  }

  swingStrike(): void {
    if (this.gameOver) return;
    this.strikes += 1;
    this.lastPlay = "空振り";
    if (this.strikes >= 3) this.strikeout(true);
  }

  foul(): void {
    if (this.gameOver) return;
    if (this.strikes < 2) this.strikes += 1;
    this.lastPlay = "ファウル";
  }

  private strikeout(swinging: boolean): void {
    this.lastPlay = `${this.batter.name}：${swinging ? "空振り" : "見逃し"}三振`;
    this.recordOut();
  }

  /** インプレー打球の結果を適用。 */
  applyInPlay(result: BattedResult): void {
    if (this.gameOver) return;
    if (result.type === "hit") {
      this.applyHit(result.hit);
    } else {
      this.applyOut(result.out);
    }
  }

  private applyHit(hit: HitResult): void {
    this.battingSide.hits += 1;
    const { bases, runs } = advance(this.bases, hit);
    this.bases = bases;
    this.lastPlay = `${this.batter.name}：${HIT_LABEL[hit]}`;
    this.addRuns(runs);
    this.finishPlateAppearance(false);
  }

  private applyOut(out: OutKind): void {
    this.lastPlay = `${this.batter.name}：${OUT_LABEL[out]}`;
    this.recordOut();
  }

  /** アウトを1つ加算し、3アウトでチェンジ。打順も進める。 */
  private recordOut(): void {
    this.outs += 1;
    this.finishPlateAppearance(true);
  }

  /** 打席終了：打順を進めカウントをリセット。3アウト到達ならチェンジ。 */
  private finishPlateAppearance(wasOut: boolean): void {
    const side = this.battingSide;
    side.battingIndex = (side.battingIndex + 1) % side.team.lineup.length;
    this.resetCount();
    if (wasOut && this.outs >= 3) {
      this.endHalf();
    }
  }

  private resetCount(): void {
    this.balls = 0;
    this.strikes = 0;
  }

  /** サヨナラ判定（裏の攻撃で最終回以降、ホームが勝ち越した瞬間）。 */
  private checkWalkOff(): void {
    if (
      this.half === "bottom" &&
      this.inning >= this.totalInnings &&
      this.home.runs > this.away.runs
    ) {
      this.gameOver = true;
      this.lastPlay = "サヨナラ！ゲームセット";
    }
  }

  private endHalf(): void {
    const completedHalf = this.half;
    const completedInning = this.inning;
    const final = this.totalInnings;

    // 最終回表終了時点でホームがリードしていれば裏は不要
    if (completedHalf === "top" && completedInning >= final && this.home.runs > this.away.runs) {
      this.gameOver = true;
      this.lastPlay = "ゲームセット";
      return;
    }
    // 最終回裏終了時点で同点でなければ試合終了
    if (
      completedHalf === "bottom" &&
      completedInning >= final &&
      this.home.runs !== this.away.runs
    ) {
      this.gameOver = true;
      this.lastPlay = "ゲームセット";
      return;
    }

    // 次の半イニングへ
    if (this.half === "top") {
      this.half = "bottom";
    } else {
      this.half = "top";
      this.inning += 1;
    }
    this.outs = 0;
    this.bases = emptyBases();
    this.resetCount();
  }
}

const HIT_LABEL: Record<HitResult, string> = {
  single: "ヒット",
  double: "ツーベース",
  triple: "スリーベース",
  homerun: "ホームラン！",
};

const OUT_LABEL: Record<OutKind, string> = {
  groundout: "ゴロアウト",
  flyout: "フライアウト",
  lineout: "ライナーアウト",
  popout: "ポップフライ",
};
