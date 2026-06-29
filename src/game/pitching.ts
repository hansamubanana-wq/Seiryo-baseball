/**
 * 投球まわり：コース定義、コントロール誤差、CPU投球AI。
 * 座標は正規化系：x 左(-1)〜右(+1)、y 上(-1)〜下(+1)。ストライクゾーンは [-1,1]×[-1,1]。
 */
import type { PitchType, PitchingStats } from "../data/types";
import type { Rng } from "./outcome";

export interface Vec2 {
  x: number;
  y: number;
}

export interface PitchPlan {
  /** 0..8 の9分割コース（0=左上, 4=中央, 8=右下）。 */
  course: number;
  pitch: PitchType;
}

/** 9分割コース番号 → ゾーン中心座標。 */
export function courseToTarget(course: number): Vec2 {
  const col = course % 3; // 0..2
  const row = Math.floor(course / 3); // 0..2
  return { x: (col - 1) * 0.6, y: (row - 1) * 0.6 };
}

/** 擬似正規乱数（平均0, おおよそ -1..1）。 */
function gaussian(rng: Rng): number {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}

/** 狙ったコースに対し、コントロール能力に応じた誤差を加えた実際の到達点。 */
export function applyControl(target: Vec2, control: number, rng: Rng = Math.random): Vec2 {
  const sd = (1 - control / 100) * 0.55 + 0.06;
  return {
    x: target.x + gaussian(rng) * sd,
    y: target.y + gaussian(rng) * sd,
  };
}

/** 到達点がストライクゾーン内か。 */
export function isStrike(loc: Vec2): boolean {
  return Math.abs(loc.x) <= 1 && Math.abs(loc.y) <= 1;
}

/** CPU投手の配球を決める。カウントに応じて球種・コースを変える。 */
export function cpuChoosePitch(
  pitching: PitchingStats,
  balls: number,
  strikes: number,
  rng: Rng = Math.random,
): PitchPlan {
  // 球種：追い込んだら変化球を多めに。
  const breakingBias = strikes >= 2 ? 0.65 : 0.4;
  let pitch: PitchType;
  const breakers = pitching.pitches.filter((p) => p.kind !== "straight");
  const straights = pitching.pitches.filter((p) => p.kind === "straight");
  if (breakers.length > 0 && rng() < breakingBias) {
    pitch = breakers[Math.floor(rng() * breakers.length)];
  } else if (straights.length > 0) {
    pitch = straights[Math.floor(rng() * straights.length)];
  } else {
    pitch = pitching.pitches[Math.floor(rng() * pitching.pitches.length)];
  }

  // コース：四球が近ければゾーン中心寄り、追い込んでいれば際どく。
  let course: number;
  if (balls >= 3) {
    course = 4; // ど真ん中寄りで確実にストライク
  } else if (strikes >= 2 && rng() < 0.6) {
    const edges = [0, 2, 6, 8, 1, 3, 5, 7];
    course = edges[Math.floor(rng() * edges.length)];
  } else {
    course = Math.floor(rng() * 9);
  }

  return { course, pitch };
}
