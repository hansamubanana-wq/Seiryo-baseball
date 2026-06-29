import { describe, expect, it } from "vitest";
import { contactQuality, resolveBattedBall, resolveSwing } from "./outcome";
import type { BattingStats as BS } from "../data/types";

/** 固定値を返す擬似乱数（決定論的テスト用）。 */
function seq(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

const goodBatter: BS = { meet: 90, power: 80, speed: 70, trajectory: 3 };
const weakBatter: BS = { meet: 30, power: 25, speed: 40, trajectory: 1 };

describe("contactQuality", () => {
  it("完璧なタイミング・カーソル一致なら高い", () => {
    expect(contactQuality(0, 0, 80)).toBeGreaterThan(0.9);
  });

  it("タイミングが大きくズレると下がる", () => {
    expect(contactQuality(0.3, 0, 80)).toBeLessThan(0.3);
  });

  it("ミートが高いほど許容範囲が広い", () => {
    const hi = contactQuality(0.08, 0.2, 95);
    const lo = contactQuality(0.08, 0.2, 30);
    expect(hi).toBeGreaterThan(lo);
  });

  it("0..1 にクランプされる", () => {
    expect(contactQuality(10, 10, 1)).toBe(0);
  });
});

describe("resolveSwing", () => {
  it("質が低いと空振りになりやすい", () => {
    const r = resolveSwing(0.05, weakBatter, 0.8, seq([0.0]));
    expect(r.type).toBe("miss");
  });

  it("質が高くファウル/空振り判定を通過するとインプレー", () => {
    // 1つ目: miss判定回避, 2つ目: foul判定回避, 以降: 打球生成
    const r = resolveSwing(0.95, goodBatter, 0, seq([0.99, 0.99, 0.5, 0.5, 0.5]));
    expect(r.type).toBe("inplay");
  });
});

describe("resolveBattedBall", () => {
  it("ポップフライはほぼアウト", () => {
    const r = resolveBattedBall({ kind: "popup", strength: 0.2 }, 50, seq([0.5]));
    expect(r).toEqual({ type: "out", out: "popout" });
  });

  it("強い大飛球は本塁打になりうる", () => {
    const r = resolveBattedBall({ kind: "fly", strength: 1 }, 60, seq([0.0]));
    expect(r).toEqual({ type: "hit", hit: "homerun" });
  });

  it("弱いゴロはほぼゴロアウト", () => {
    const r = resolveBattedBall({ kind: "ground", strength: 0.1 }, 30, seq([0.99]));
    expect(r).toEqual({ type: "out", out: "groundout" });
  });
});
