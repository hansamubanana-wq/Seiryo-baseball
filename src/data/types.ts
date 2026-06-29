/** ドメインモデル。能力値は基本 1–100 スケール。 */

export type Position = "P" | "C" | "1B" | "2B" | "3B" | "SS" | "LF" | "CF" | "RF" | "DH";

export const POSITIONS: Position[] = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH"];

/** 球種。break は曲がりの大きさ(0..1相当)、横/縦の方向を持つ。 */
export type PitchKind = "straight" | "slider" | "curve" | "fork" | "shoot";

export interface PitchType {
  kind: PitchKind;
  label: string;
  /** 変化量 0..1（描画と打ちにくさに反映）。 */
  break: number;
  /** 横方向の変化(-1..1)。負=左、正=右（描画用）。 */
  dx: number;
  /** 縦方向の変化(-1..1)。正=落ちる（描画用）。 */
  dy: number;
}

export interface BattingStats {
  /** ミート: 当てやすさ。 */
  meet: number;
  /** パワー: 長打力。 */
  power: number;
  /** 走力: 内野安打/進塁に影響。 */
  speed: number;
  /** 弾道 1..4: 大きいほどフライ/本塁打傾向。 */
  trajectory: number;
}

export interface PitchingStats {
  /** 球速(km/h相当, 表示・空振り率に反映)。 */
  velocity: number;
  /** コントロール: 狙ったコースへの精度。 */
  control: number;
  /** スタミナ: 連投で疲労。MVPでは表示中心。 */
  stamina: number;
  /** 投げられる球種。 */
  pitches: PitchType[];
}

export interface Player {
  id: string;
  name: string;
  position: Position;
  bats: "R" | "L" | "S";
  batting: BattingStats;
  /** 投手能力（野手は未設定でも可）。 */
  pitching?: PitchingStats;
}

export interface Team {
  id: string;
  name: string;
  /** 9人の打順（player.id 参照）。 */
  lineup: string[];
  /** 先発・継投の投手 id リスト。先頭が先発。 */
  pitchers: string[];
  /** 所属選手。 */
  players: Player[];
  color: string;
}

export interface SaveData {
  version: number;
  teams: Team[];
}
