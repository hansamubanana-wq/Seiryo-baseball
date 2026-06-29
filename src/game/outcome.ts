/**
 * 打席結果の確率計算（純粋関数）。UI・乱数源に依存しないようテスト可能にしている。
 * 乱数は `rng: () => number`（0..1）を引数で受け取り、既定で Math.random。
 */
import type { BattingStats } from "../data/types";

export type Rng = () => number;

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** スイングがボールに当たった際の打球。 */
export interface BattedBall {
  kind: "ground" | "line" | "fly" | "popup";
  /** 打球の強さ 0..1。 */
  strength: number;
}

/** スイングの即時結果。 */
export type ContactResult =
  | { type: "miss" } // 空振り
  | { type: "foul" } // ファウル
  | { type: "inplay"; batted: BattedBall };

export type HitResult = "single" | "double" | "triple" | "homerun";
export type OutKind = "groundout" | "flyout" | "lineout" | "popout";

/** インプレー打球の最終判定。 */
export type BattedResult =
  | { type: "hit"; hit: HitResult }
  | { type: "out"; out: OutKind };

/**
 * スイングの質を 0..1 で求める。
 * @param timingError スイングタイミングのズレ（秒, 絶対値）
 * @param cursorDist  ミートカーソルとボールの距離（正規化 0..1+）
 * @param meet        打者のミート能力 1..100
 */
export function contactQuality(
  timingError: number,
  cursorDist: number,
  meet: number,
): number {
  const timingWindow = 0.07 + (meet / 100) * 0.08; // 秒。ミートが高いほど猶予が広い
  const cursorWindow = 0.32 + (meet / 100) * 0.28;
  const t = clamp01(1 - Math.abs(timingError) / timingWindow);
  const c = clamp01(1 - cursorDist / cursorWindow);
  // タイミングがゲート：大きく外すとカーソルが合っていても当たらない。
  return clamp01(t * (0.5 + 0.5 * c));
}

/** スイングの質と能力から、空振り/ファウル/インプレーを決める。 */
export function resolveSwing(
  quality: number,
  batting: BattingStats,
  pitchBreak: number,
  rng: Rng = Math.random,
): ContactResult {
  const missP = clamp01((0.5 - quality) * 1.3 + pitchBreak * 0.2);
  if (rng() < missP) return { type: "miss" };

  const foulP = clamp01(0.5 - quality * 0.45);
  if (rng() < foulP) return { type: "foul" };

  return { type: "inplay", batted: makeBattedBall(quality, batting, rng) };
}

function makeBattedBall(quality: number, batting: BattingStats, rng: Rng): BattedBall {
  const strength = clamp01(
    quality * 0.65 + (batting.power / 100) * 0.4 + (rng() - 0.5) * 0.2,
  );

  if (strength < 0.22) {
    return { kind: rng() < 0.6 ? "popup" : "ground", strength };
  }

  // 弾道(1..4)が高いほどフライ寄り。
  const flyBias = (batting.trajectory - 1) / 3; // 0..1
  const r = rng();
  let kind: BattedBall["kind"];
  if (r < 0.34 - flyBias * 0.18) kind = "ground";
  else if (r < 0.62 - flyBias * 0.1) kind = "line";
  else kind = "fly";
  return { kind, strength };
}

/** インプレー打球を安打/アウトに変換する。走力は内野安打やフライの抜けに影響。 */
export function resolveBattedBall(
  batted: BattedBall,
  speed: number,
  rng: Rng = Math.random,
): BattedResult {
  const spd = speed / 100;
  const s = batted.strength;

  switch (batted.kind) {
    case "popup": {
      if (rng() < 0.92) return { type: "out", out: "popout" };
      return { type: "hit", hit: "single" };
    }
    case "ground": {
      const hitP = clamp01(0.13 + s * 0.22 + spd * 0.12);
      if (rng() < hitP) {
        return { type: "hit", hit: rng() < 0.1 + s * 0.15 ? "double" : "single" };
      }
      return { type: "out", out: "groundout" };
    }
    case "line": {
      const hitP = clamp01(0.46 + s * 0.32);
      if (rng() < hitP) {
        const r = rng();
        if (r < s * 0.12) return { type: "hit", hit: "triple" };
        if (r < 0.12 + s * 0.45) return { type: "hit", hit: "double" };
        return { type: "hit", hit: "single" };
      }
      return { type: "out", out: "lineout" };
    }
    case "fly": {
      const hrP = clamp01((s - 0.78) * 3.2);
      if (rng() < hrP) return { type: "hit", hit: "homerun" };
      const hitP = clamp01((s - 0.55) * 0.7);
      if (rng() < hitP) {
        return { type: "hit", hit: rng() < 0.35 + spd * 0.2 ? "double" : "single" };
      }
      return { type: "out", out: "flyout" };
    }
  }
}
