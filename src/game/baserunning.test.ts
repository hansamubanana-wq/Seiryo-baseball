import { describe, expect, it } from "vitest";
import { advance, emptyBases, runnersOn, walk, type Bases } from "./baserunning";

describe("advance", () => {
  it("単打で打者が1塁に出る", () => {
    const { bases, runs } = advance(emptyBases(), "single");
    expect(bases).toEqual([true, false, false]);
    expect(runs).toBe(0);
  });

  it("満塁で単打すると1点入り満塁が維持される", () => {
    const loaded: Bases = [true, true, true];
    const { bases, runs } = advance(loaded, "single");
    expect(runs).toBe(1); // 3塁走者が生還
    expect(bases).toEqual([true, true, true]);
  });

  it("満塁ホームランは4点", () => {
    const { bases, runs } = advance([true, true, true], "homerun");
    expect(runs).toBe(4);
    expect(runnersOn(bases)).toBe(0);
  });

  it("2塁走者は三塁打で生還し打者は3塁", () => {
    const { bases, runs } = advance([false, true, false], "triple");
    expect(runs).toBe(1);
    expect(bases).toEqual([false, false, true]);
  });
});

describe("walk", () => {
  it("走者なしの四球は打者のみ1塁", () => {
    const { bases, runs } = walk(emptyBases());
    expect(bases).toEqual([true, false, false]);
    expect(runs).toBe(0);
  });

  it("満塁の四球は押し出しで1点", () => {
    const { bases, runs } = walk([true, true, true]);
    expect(runs).toBe(1);
    expect(bases).toEqual([true, true, true]);
  });

  it("1塁のみの四球は1・2塁、得点なし", () => {
    const { bases, runs } = walk([true, false, false]);
    expect(runs).toBe(0);
    expect(bases).toEqual([true, true, false]);
  });
});
