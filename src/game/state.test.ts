import { describe, expect, it } from "vitest";
import { defaultTeams } from "../data/defaults";
import { GameState } from "./state";

function newGame(innings = 9): GameState {
  const [a, b] = defaultTeams();
  return new GameState(a, b, innings);
}

describe("GameState", () => {
  it("3アウトでチェンジし表→裏になる", () => {
    const g = newGame();
    expect(g.half).toBe("top");
    g.applyInPlay({ type: "out", out: "groundout" });
    g.applyInPlay({ type: "out", out: "flyout" });
    g.applyInPlay({ type: "out", out: "popout" });
    expect(g.half).toBe("bottom");
    expect(g.outs).toBe(0);
    expect(g.inning).toBe(1);
  });

  it("四球4つで出塁し打順が進む", () => {
    const g = newGame();
    const first = g.batter.id;
    g.ball();
    g.ball();
    g.ball();
    g.ball();
    expect(g.bases[0]).toBe(true);
    expect(g.batter.id).not.toBe(first);
    expect(g.balls).toBe(0);
  });

  it("ソロ本塁打で1点入る", () => {
    const g = newGame();
    g.applyInPlay({ type: "hit", hit: "homerun" });
    expect(g.away.runs).toBe(1);
    expect(g.away.hits).toBe(1);
  });

  it("見逃し3つで三振、アウトが増える", () => {
    const g = newGame();
    g.calledStrike();
    g.calledStrike();
    g.calledStrike();
    expect(g.outs).toBe(1);
    expect(g.strikes).toBe(0);
  });

  it("最終回裏でホームが勝ち越すとサヨナラで終了", () => {
    const g = newGame(1);
    // 表終了（3アウト）
    g.applyInPlay({ type: "out", out: "groundout" });
    g.applyInPlay({ type: "out", out: "groundout" });
    g.applyInPlay({ type: "out", out: "groundout" });
    expect(g.half).toBe("bottom");
    // 裏で1点
    g.applyInPlay({ type: "hit", hit: "homerun" });
    expect(g.gameOver).toBe(true);
    expect(g.home.runs).toBe(1);
  });

  it("2ストライク後のファウルではアウトにならない", () => {
    const g = newGame();
    g.swingStrike();
    g.swingStrike();
    g.foul();
    g.foul();
    expect(g.strikes).toBe(2);
    expect(g.outs).toBe(0);
  });
});
