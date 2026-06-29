/**
 * キーボード入力を集約する。
 * - `isDown(code)`: 押されている間 true（連続入力向け）
 * - `wasPressed(code)`: 1フレームのみ true（押下の瞬間を検出）。シーン側で毎フレーム末に `flush()` を呼ぶ。
 */
export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();

  constructor(target: Window | HTMLElement = window) {
    target.addEventListener("keydown", (e) => {
      const ev = e as KeyboardEvent;
      // ゲームで使うキーの既定動作（スクロール等）を抑止
      if (HANDLED.has(ev.code)) ev.preventDefault();
      if (!this.down.has(ev.code)) this.pressed.add(ev.code);
      this.down.add(ev.code);
    });
    target.addEventListener("keyup", (e) => {
      this.down.delete((e as KeyboardEvent).code);
    });
    // フォーカスを失ったら押下状態をリセット
    window.addEventListener("blur", () => {
      this.down.clear();
      this.pressed.clear();
    });
  }

  isDown(code: string): boolean {
    return this.down.has(code);
  }

  wasPressed(code: string): boolean {
    return this.pressed.has(code);
  }

  /** 各フレームの末尾で呼び、単発押下フラグをクリアする。 */
  flush(): void {
    this.pressed.clear();
  }
}

const HANDLED = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "Enter",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
]);
