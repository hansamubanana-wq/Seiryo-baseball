/**
 * requestAnimationFrame ベースの固定上限付きゲームループ。
 * dt は秒で渡し、大きすぎる dt（タブ非アクティブ復帰など）はクランプする。
 */
export function startLoop(
  update: (dt: number) => void,
  render: () => void,
): () => void {
  let last = performance.now();
  let running = true;
  let raf = 0;

  const frame = (now: number) => {
    if (!running) return;
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1; // 100ms上限
    update(dt);
    render();
    raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
  };
}
