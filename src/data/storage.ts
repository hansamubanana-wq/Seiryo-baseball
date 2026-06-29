import { defaultTeams } from "./defaults";
import type { SaveData, Team } from "./types";

/**
 * 永続化レイヤ。現状は localStorage 実装。
 * 将来オンライン化する際は、ここを API クライアントに差し替えれば
 * 上位（シーン）コードを変えずにサーバー保存へ移行できる。
 */

const KEY = "seiryo-baseball:save";
const VERSION = 1;

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SaveData;
      if (parsed && Array.isArray(parsed.teams) && parsed.teams.length > 0) {
        return parsed;
      }
    }
  } catch {
    // 破損時はデフォルトにフォールバック
  }
  const fresh: SaveData = { version: VERSION, teams: defaultTeams() };
  saveSave(fresh);
  return fresh;
}

export function saveSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // 保存不可（プライベートモード等）でも実行は継続
  }
}

export function loadTeams(): Team[] {
  return loadSave().teams;
}

export function saveTeams(teams: Team[]): void {
  saveSave({ version: VERSION, teams });
}

/** 保存データを初期サンプルへ戻す。 */
export function resetSave(): SaveData {
  const fresh: SaveData = { version: VERSION, teams: defaultTeams() };
  saveSave(fresh);
  return fresh;
}
