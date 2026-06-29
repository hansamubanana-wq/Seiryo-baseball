/**
 * 守備処理（MVP は自動・確率ベース）。
 * 打球を受け取り、確率計算（outcome）でアウト/安打に変換する薄いラッパ。
 * 将来は手動守備や守備位置・守備力を加味する拡張点。
 */
import { resolveBattedBall, type BattedBall, type BattedResult, type Rng } from "./outcome";

export function fieldBattedBall(
  batted: BattedBall,
  batterSpeed: number,
  rng: Rng = Math.random,
): BattedResult {
  return resolveBattedBall(batted, batterSpeed, rng);
}
