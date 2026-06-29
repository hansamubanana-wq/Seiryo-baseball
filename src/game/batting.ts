/**
 * 打撃まわり：人間打者のスイング判定とCPU打者AI。
 */
import type { BattingStats } from "../data/types";
import { contactQuality, resolveSwing, type ContactResult, type Rng } from "./outcome";
import { isStrike, type Vec2 } from "./pitching";

/**
 * 人間打者のスイング解決。
 * @param timingError ボールがミートゾーンに来た瞬間との時間差（秒, 絶対値）
 * @param cursorPos   プレイヤーのミートカーソル位置（正規化）
 * @param ballPos     ボールの到達位置（正規化）
 */
export function humanSwing(
  batting: BattingStats,
  timingError: number,
  cursorPos: Vec2,
  ballPos: Vec2,
  pitchBreak: number,
  rng: Rng = Math.random,
): ContactResult {
  const dist = Math.hypot(cursorPos.x - ballPos.x, cursorPos.y - ballPos.y);
  const quality = contactQuality(timingError, dist, batting.meet);
  return resolveSwing(quality, batting, pitchBreak, rng);
}

/** CPU打者の判断結果。 */
export type CpuDecision =
  | { swing: false }
  | { swing: true; result: ContactResult };

/**
 * CPU打者の意思決定。
 * ストライクは積極的に、ボール球は能力に応じて見極める。スイング時は能力ベースで質を生成。
 */
export function cpuBat(
  batting: BattingStats,
  ballPos: Vec2,
  pitchBreak: number,
  _balls: number,
  strikes: number,
  rng: Rng = Math.random,
): CpuDecision {
  const inZone = isStrike(ballPos);
  const discipline = batting.meet / 100;

  // スイング確率
  let swingP: number;
  if (inZone) {
    swingP = 0.7 + (strikes >= 2 ? 0.25 : 0); // 追い込まれたら振りにいく
  } else {
    // ゾーン外：見極めるほど振らない。追い込まれると振りやすい。
    const edge = Math.max(Math.abs(ballPos.x), Math.abs(ballPos.y)); // 1超で外
    const chase = Math.max(0, 1 - (edge - 1)) * (0.4 - discipline * 0.25);
    swingP = Math.max(0, chase) + (strikes >= 2 ? 0.15 : 0);
  }

  if (rng() >= swingP) return { swing: false };

  // スイングの質：ゾーン内かつ能力が高いほど良い。ボール球は質が落ちる。
  const base = inZone ? 0.55 : 0.3;
  const distPenalty = Math.hypot(ballPos.x, ballPos.y) * 0.12;
  const quality = Math.max(
    0,
    Math.min(1, base + (discipline - 0.5) * 0.4 - distPenalty + (rng() - 0.5) * 0.2),
  );
  return { swing: true, result: resolveSwing(quality, batting, pitchBreak, rng) };
}
