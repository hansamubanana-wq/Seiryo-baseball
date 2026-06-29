/** スコアボード・カウント・塁状況の描画。 */
import { circle, rect, strokeRect, text } from "../engine/renderer";
import type { GameState } from "../game/state";

export function drawScoreboard(ctx: CanvasRenderingContext2D, g: GameState, x: number, y: number, w: number): void {
  const h = 64;
  rect(ctx, x, y, w, h, "#0d1b2e");
  strokeRect(ctx, x, y, w, h, "#274060", 1);

  const half = g.half === "top" ? "表" : "裏";
  text(ctx, `${g.inning}回${half}`, x + 12, y + 26, { size: 18, bold: true, color: "#ffd166" });

  // チーム名とスコア
  text(ctx, g.away.team.name, x + 90, y + 24, { size: 14, color: g.away.team.color });
  text(ctx, String(g.away.runs), x + w - 16, y + 24, { size: 18, bold: true, align: "right" });
  text(ctx, g.home.team.name, x + 90, y + 48, { size: 14, color: g.home.team.color });
  text(ctx, String(g.home.runs), x + w - 16, y + 48, { size: 18, bold: true, align: "right" });

  // B/S/O
  drawCount(ctx, g, x + w - 150, y + 40);
}

function drawCount(ctx: CanvasRenderingContext2D, g: GameState, x: number, y: number): void {
  const lamp = (cx: number, cy: number, on: boolean, color: string) =>
    circle(ctx, cx, cy, 5, on ? color : "#33415c");

  text(ctx, "B", x - 14, y - 12, { size: 11, color: "#9fb3c8" });
  for (let i = 0; i < 3; i++) lamp(x + i * 14, y - 16, g.balls > i, "#5ad469");
  text(ctx, "S", x - 14, y + 2, { size: 11, color: "#9fb3c8" });
  for (let i = 0; i < 2; i++) lamp(x + i * 14, y - 2, g.strikes > i, "#ffd166");
  text(ctx, "O", x - 14, y + 16, { size: 11, color: "#9fb3c8" });
  for (let i = 0; i < 2; i++) lamp(x + i * 14, y + 12, g.outs > i, "#ef767a");
}

/** ダイヤモンド（塁状況）。中心(cx,cy)、塁間 size。 */
export function drawBases(ctx: CanvasRenderingContext2D, g: GameState, cx: number, cy: number, size = 16): void {
  const occ = g.bases;
  const base = (dx: number, dy: number, on: boolean) => {
    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(Math.PI / 4);
    rect(ctx, -size / 2, -size / 2, size, size, on ? "#ffd166" : "#2a3b55");
    ctx.restore();
  };
  base(size, 0, occ[0]); // 1塁(右)
  base(0, -size, occ[1]); // 2塁(上)
  base(-size, 0, occ[2]); // 3塁(左)
}
