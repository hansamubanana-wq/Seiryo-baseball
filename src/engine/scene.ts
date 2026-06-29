import type { Input } from "./input";

/** 描画と入力に必要な共有コンテキスト。 */
export interface SceneContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  input: Input;
  manager: SceneManager;
}

/** すべてのシーンの基底。 */
export abstract class Scene {
  /** シーンに入ったとき1度だけ呼ばれる。 */
  onEnter(_c: SceneContext): void {}
  /** シーンを離れるとき1度だけ呼ばれる。 */
  onExit(_c: SceneContext): void {}
  /** 毎フレームの更新。dt は秒。 */
  abstract update(c: SceneContext, dt: number): void;
  /** 毎フレームの描画。 */
  abstract render(c: SceneContext): void;
}

/** シーンスタックを管理する。push/pop/replace に対応。 */
export class SceneManager {
  private stack: Scene[] = [];
  private context!: Omit<SceneContext, "manager">;

  bind(context: Omit<SceneContext, "manager">): void {
    this.context = context;
  }

  private fullContext(): SceneContext {
    return { ...this.context, manager: this };
  }

  get current(): Scene | undefined {
    return this.stack[this.stack.length - 1];
  }

  replace(scene: Scene): void {
    const c = this.fullContext();
    const top = this.stack.pop();
    top?.onExit(c);
    this.stack.push(scene);
    scene.onEnter(c);
  }

  push(scene: Scene): void {
    this.stack.push(scene);
    scene.onEnter(this.fullContext());
  }

  pop(): void {
    const c = this.fullContext();
    const top = this.stack.pop();
    top?.onExit(c);
  }

  update(dt: number): void {
    this.current?.update(this.fullContext(), dt);
  }

  render(): void {
    this.current?.render(this.fullContext());
  }
}
