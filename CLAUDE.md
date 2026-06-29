# CLAUDE.md — Seiryo Baseball プロジェクト引き継ぎ

このファイルは Claude Code が自動で読み込むプロジェクトメモ。
別環境（Claude Desktop 等）で作業を再開する Claude / 開発者向けの引き継ぎ情報。

## このプロジェクトは何か
オフラインで遊べる **プロスピ風アクション野球ゲーム**（ブラウザ / TypeScript）。
将来オンライン化の可能性あり。まずは「オフラインで1試合を最後まで遊べる最小版(MVP)」を作る方針。

### ユーザーと合意済みの方針（重要・勝手に変えない）
- **ゲーム形式**: アクション操作型（本家プロスピ系）。1球ごとに投球コースを選び、打撃はタイミング＋ミートカーソルで打つ。
- **技術スタック**: Web（ブラウザ / TypeScript）。Vite + Canvas、外部ゲームエンジンは使わない。
- **選手データ**: ユーザーが編集可能（編集UIあり、localStorage 保存）。
- **MVP範囲**: 1試合プレイ→結果表示まで（達成済み）。
- 実在の選手・チームは使わない（権利回避のため架空データ）。

## 現在の状態（MVP 完成・プッシュ済み）
- ブランチ: `claude/offline-baseball-game-hj0pyk`（このブランチで作業を続ける。勝手に別ブランチへ push しない）
- `npm install && npm run dev` で起動（http://localhost:5173）。完全オフライン動作。
- `npm test` … Vitest 単体テスト 22件パス。
- `npm run build` … `tsc --noEmit`（strict, noUnusedLocals/Parameters 有効）+ vite build が通る。
- ブラウザ実機でタイトル→試合→投打→イニング進行、編集→保存まで動作確認済み。

## アーキテクチャ / ディレクトリ
```
src/
  engine/   ゲームループ・入力・シーン管理・Canvas描画ヘルパ
  scenes/   TitleScene / TeamSelectScene / GameScene / ResultScene / EditorScene
  game/     試合ロジック（UI非依存・テスト対象）
            state.ts(進行/ルール) outcome.ts(確率計算) baserunning.ts fielding.ts
            pitching.ts(配球/コース/CPU AI) batting.ts(人間スイング/CPU打者AI)
  data/     types.ts / defaults.ts(架空2チーム) / storage.ts(localStorage抽象)
  ui/       scoreboard.ts
```

### 設計上の約束（守ること）
- **ゲームロジック(`src/game/`)はUI・乱数源に依存させない**。乱数は `rng: () => number` を引数で受け取り既定 `Math.random`。
  → これによりテスト可能、かつ将来サーバー権威化（オンライン対戦）に移行しやすい。
- **永続化は `src/data/storage.ts` に集約**。オンライン化時はここを API クライアントに差し替えるだけで上位を変えない。
- プレイヤーは常に片方のチーム（攻撃時=打撃 / 守備時=投球を操作）。相手は CPU。`GameScene` の `playerSide('away'|'home')` で決定。
- 座標は正規化系：x 左(-1)〜右(+1)、y 上(-1)〜下(+1)。ストライクゾーンは [-1,1]×[-1,1]。

## ハマりどころ / Claude向けメモ
- **入力**: `Input.wasPressed(code)` は「そのフレームで押された瞬間」だけ true。ゲームループが毎フレーム末に `input.flush()` を呼んでクリアする。
  → 自動テスト(Playwright等)でキーを連続送信するときは**1押下ごとに ~70ms 以上空ける**こと。間隔を空けないと複数キーが同一フレームに潰れて1回分しか効かない（実際にハマった）。
- **テスト環境はリモートとデスクトップで違う**。リモートには Chromium が `/opt/pw-browsers/chromium-1194/chrome-linux/chrome` にあり Playwright で実機検証したが、**この絶対パスは新環境では存在しない**。Playwright は devDependencies に入れていない（手動E2E用）。新環境では基本 `npm test` と `npm run dev` での手動確認でよい。
- 試合のバランス調整は `src/game/outcome.ts` の数値（contactQuality の window、resolveSwing/resolveBattedBall の確率）で行う。
- EditorScene の改名・選手追加・チーム複製は `window.prompt/confirm` を使用（オフラインMVP割り切り）。Playwright で触るとダイアログでブロックするので注意。

## コミット / Git 規約
- このブランチ(`claude/offline-baseball-game-hj0pyk`)で開発し、`git push -u origin <branch>`。
- コミットやPR・コード・コメント等の成果物に **モデル識別子(claude-opus-... 等)を書かない**。チャット内のみ。
- コミットメッセージ末尾の Co-Authored-By トレーラ等はホスト環境の指示に従う（環境ごとに異なる場合あり）。

## 次にやれること（MVP外・未着手）
- オンライン対戦（サーバー権威化、データのサーバー保存）— storage層差し替えが起点
- 守備・走塁の手動操作（現状は自動・確率ベース）
- 演出強化（打球アニメ・歓声・SE）、ペナント/育成モード
- 投手交代・スタミナ消費（現状スタミナは表示中心で未消費）
