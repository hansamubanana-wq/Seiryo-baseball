import type { PitchType, Player, Position, Team } from "./types";

/** 球種プリセット。 */
export const PITCH_PRESETS: Record<string, PitchType> = {
  straight: { kind: "straight", label: "ストレート", break: 0, dx: 0, dy: 0 },
  slider: { kind: "slider", label: "スライダー", break: 0.7, dx: 0.8, dy: 0.25 },
  curve: { kind: "curve", label: "カーブ", break: 0.8, dx: -0.5, dy: 0.7 },
  fork: { kind: "fork", label: "フォーク", break: 0.85, dx: 0, dy: 1 },
  shoot: { kind: "shoot", label: "シュート", break: 0.6, dx: -0.8, dy: 0.2 },
};

let seq = 0;
function pid(): string {
  seq += 1;
  return `p${seq}`;
}

function fielder(
  name: string,
  position: Position,
  bats: "R" | "L" | "S",
  meet: number,
  power: number,
  speed: number,
  trajectory: number,
): Player {
  return {
    id: pid(),
    name,
    position,
    bats,
    batting: { meet, power, speed, trajectory },
  };
}

function pitcher(
  name: string,
  bats: "R" | "L",
  velocity: number,
  control: number,
  stamina: number,
  pitches: PitchType[],
): Player {
  return {
    id: pid(),
    name,
    position: "P",
    bats,
    batting: { meet: 20, power: 15, speed: 40, trajectory: 1 },
    pitching: { velocity, control, stamina, pitches },
  };
}

function buildTeam(
  id: string,
  name: string,
  color: string,
  fielders: Player[],
  pitchers: Player[],
): Team {
  return {
    id,
    name,
    color,
    players: [...fielders, ...pitchers],
    lineup: fielders.slice(0, 9).map((p) => p.id),
    pitchers: pitchers.map((p) => p.id),
  };
}

function makeStars(): Team {
  const fielders = [
    fielder("青井 隼人", "CF", "L", 82, 60, 88, 2),
    fielder("白石 拓海", "2B", "R", 78, 55, 75, 2),
    fielder("黒田 剛", "RF", "L", 80, 85, 70, 4),
    fielder("赤星 大地", "1B", "R", 75, 90, 50, 4),
    fielder("緑川 怜", "3B", "R", 72, 78, 65, 3),
    fielder("紫藤 蓮", "LF", "R", 70, 72, 68, 3),
    fielder("橙谷 海斗", "SS", "S", 74, 50, 80, 2),
    fielder("桃田 颯", "C", "R", 68, 65, 45, 3),
    fielder("藍沢 樹", "DH", "L", 76, 80, 55, 3),
  ];
  const pitchers = [
    pitcher("天野 翔", "R", 152, 78, 85, [
      PITCH_PRESETS.straight,
      PITCH_PRESETS.slider,
      PITCH_PRESETS.fork,
    ]),
    pitcher("風間 涼", "L", 145, 85, 70, [
      PITCH_PRESETS.straight,
      PITCH_PRESETS.curve,
      PITCH_PRESETS.shoot,
    ]),
    pitcher("雷田 豪", "R", 158, 65, 60, [
      PITCH_PRESETS.straight,
      PITCH_PRESETS.slider,
    ]),
  ];
  return buildTeam("team_stars", "セイリョウ・スターズ", "#3da9fc", fielders, pitchers);
}

function makeBears(): Team {
  const fielders = [
    fielder("森田 駿", "SS", "R", 80, 52, 85, 2),
    fielder("林 諒", "LF", "L", 77, 58, 78, 2),
    fielder("岡崎 雄大", "1B", "R", 76, 88, 48, 4),
    fielder("吉野 一輝", "DH", "R", 74, 86, 52, 4),
    fielder("近藤 真", "RF", "L", 72, 75, 66, 3),
    fielder("永田 健", "3B", "R", 71, 70, 60, 3),
    fielder("石川 翼", "CF", "S", 73, 48, 82, 2),
    fielder("中島 蒼", "2B", "R", 70, 55, 72, 2),
    fielder("大谷 慎", "C", "R", 66, 68, 44, 3),
  ];
  const pitchers = [
    pitcher("火野 大樹", "R", 150, 80, 82, [
      PITCH_PRESETS.straight,
      PITCH_PRESETS.slider,
      PITCH_PRESETS.curve,
    ]),
    pitcher("水城 蓮", "L", 148, 82, 72, [
      PITCH_PRESETS.straight,
      PITCH_PRESETS.fork,
      PITCH_PRESETS.shoot,
    ]),
    pitcher("土橋 力", "R", 155, 68, 64, [
      PITCH_PRESETS.straight,
      PITCH_PRESETS.curve,
    ]),
  ];
  return buildTeam("team_bears", "ジョウホク・ベアーズ", "#ef767a", fielders, pitchers);
}

/** 初期サンプルデータ（架空チーム2つ）。 */
export function defaultTeams(): Team[] {
  seq = 0;
  return [makeStars(), makeBears()];
}
