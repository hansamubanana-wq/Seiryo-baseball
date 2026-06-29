/**
 * 走塁処理（純粋関数, MVP は自動進塁）。
 * 塁状況は [1塁, 2塁, 3塁] の占有フラグで表現する。
 */
import type { HitResult } from "./outcome";

export type Bases = [boolean, boolean, boolean];

export function emptyBases(): Bases {
  return [false, false, false];
}

export function runnersOn(bases: Bases): number {
  return bases.filter(Boolean).length;
}

/**
 * 走者を n 塁進める（打者も出塁）。本塁を越えた走者は得点。
 * MVP では単打=1, 二塁打=2, 三塁打=3, 本塁打=全員生還 として一律進塁。
 */
export function advance(bases: Bases, hit: HitResult): { bases: Bases; runs: number } {
  const n = hit === "single" ? 1 : hit === "double" ? 2 : hit === "triple" ? 3 : 4;
  let runs = 0;
  const next: Bases = emptyBases();

  // 既存走者を進める（3塁→1塁の順で処理）
  for (let base = 2; base >= 0; base--) {
    if (!bases[base]) continue;
    const dest = base + 1 + n; // 1塁(index0)は現在1塁=dest基準。base+1 が現在の塁番号
    if (dest >= 4) runs += 1;
    else next[dest - 1] = true;
  }

  // 打者
  if (n >= 4) {
    runs += 1; // 本塁打
  } else {
    next[n - 1] = true; // 単打→1塁, 二塁打→2塁, 三塁打→3塁
  }

  return { bases: next, runs };
}

/** 四球/死球：押し出しのみ進塁。 */
export function walk(bases: Bases): { bases: Bases; runs: number } {
  const next: Bases = [...bases];
  let runs = 0;
  if (next[0]) {
    if (next[1]) {
      if (next[2]) {
        runs += 1; // 満塁押し出し
      }
      next[2] = true;
    }
    next[1] = true;
  }
  next[0] = true;
  return { bases: next, runs };
}
