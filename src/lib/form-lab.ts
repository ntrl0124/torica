import type p5 from "p5";

type Context = CanvasRenderingContext2D;
const tau = Math.PI * 2;

// 2×2の各ブロックは、背景・図形・差し色・モチーフを指定。
// 隣の段では配列をずらして、同じ模様が縦に並ばないようにする。
const blocks = [
  [1, 0, 2, 0],
  [2, 0, 3, 1],
  [0, 1, 4, 2],
  [3, 4, 0, 3],
  [1, 0, 2, 1],
  [0, 2, 1, 0],
];

function ease(time: number, start: number, duration: number) {
  const t = Math.min(1, Math.max(0, (time - start) / duration));
  return t * t * t * (10 + t * (-15 + 6 * t));
}

function disc(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}

// 中心を原点とした一辺1のタイル。角の扇形は回転後に隣の3枚とつながる。
function motif(
  ctx: Context,
  kind: number,
  bg: string,
  fg: string,
  accent: string,
  variant: number,
) {
  ctx.fillStyle = fg;
  switch (kind) {
    case 0:
      disc(ctx, 0.5, 0.5, 1, accent);
      disc(ctx, 0.5, 0.5, 0.48, bg);
      break;
    case 1:
      if (variant % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(-0.5, -0.5);
        ctx.lineTo(0.5, 0.5);
        ctx.lineTo(-0.5, 0.5);
        ctx.fill();
      } else {
        for (let i = 0; i < 5; i++)
          ctx.fillRect(-0.5 + i * 0.2, -0.75, 0.1, 1.5);
      }
      break;
    case 2:
      if (variant === 1 || variant === 2) {
        ctx.fillRect(-0.5, -0.5, 1, 1);
        ctx.fillStyle = bg;
        for (let i = 0; i < 8; i++) {
          ctx.beginPath();
          ctx.ellipse(0, 0.235, 0.115, 0.265, 0, 0, tau);
          ctx.fill();
          ctx.rotate(tau / 8);
        }
        disc(ctx, 0, 0, 0.12, accent);
      } else {
        disc(ctx, 0, 0, 0.5, variant ? accent : fg);
        disc(ctx, 0, 0, 0.22, variant ? fg : bg);
      }
      break;
    case 3:
      disc(ctx, 0.5, 0.5, 1, fg);
      disc(ctx, 0.5, 0.5, 0.5, bg);
      break;
  }
}

// 1分で一周。各動作の間は構図を静止させ、後半に縦・横の順で元の位置へ戻す。
const cycle = 60;

function drawPattern(ctx: Context, colors: string[], width: number, t: number) {
  const pixels = ctx.canvas.height / 4;
  const snap = (value: number) => Math.round(value * pixels) / pixels;
  for (let row = 0; row < 4; row++) {
    const direction = row % 2 ? -1 : 1;
    const shift = snap(
      direction *
        2 *
        (ease(t, 5 + row * 0.32, 3.2) - ease(t, 50 + row * 0.32, 3.2)),
    );
    for (let col = -2; col < width + 2; col++) {
      const x = col + shift;
      if (x >= width || x <= -1) continue;
      const block = (Math.floor(col / 2) + Math.floor(row / 2) * 3 + 6) % 6;
      const [base, face, detail, kind] = blocks[block];
      const variant = (row % 2) * 2 + ((col + 2) % 2);
      // 横移動後の列ごとに上下を交互に送り、上下端で同じタイルをつなぐ。
      const column = Math.round(x);
      const vertical = snap(
        (column % 2 ? -1 : 1) *
          (ease(t, 20 + column * 0.16, 2.8) - ease(t, 35 + column * 0.16, 2.8)),
      );
      const y = row + vertical;
      const paint = (top: number) => {
        ctx.save();
        ctx.translate(x + 0.5, top + 0.5);
        ctx.fillStyle = colors[base];
        ctx.fillRect(-0.5, -0.5, 1, 1);
        ctx.beginPath();
        ctx.rect(-0.5, -0.5, 1, 1);
        ctx.clip();
        ctx.rotate(([0, 1, 3, 2][variant] * tau) / 4);
        motif(ctx, kind, colors[base], colors[face], colors[detail], variant);
        ctx.restore();
      };
      paint(y);
      if (y < 0) paint(y + 4);
      if (y > 3) paint(y - 4);
    }
  }
}

export function start(P5: typeof p5, host: HTMLElement) {
  new P5((p) => {
    const css = getComputedStyle(host);
    const colors = ["ivory", "navy", "red", "ink", "gold"].map((key) =>
      css.getPropertyValue("--" + key).trim(),
    );
    let elapsed = 0;
    let last = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const sync = () => {
      last = performance.now();
      if (visible && !document.hidden && !reduced.matches) p.loop();
      else {
        p.noLoop();
        if (reduced.matches) p.redraw();
      }
    };
    p.setup = () => {
      p.pixelDensity(1);
      p.createCanvas(1, 1);
      p.noStroke();
      p.frameRate(30);
      p.noLoop();
      new ResizeObserver(() => {
        const ratio = Math.min(1.5, 1920 / host.clientWidth);
        p.resizeCanvas(
          Math.round(host.clientWidth * ratio),
          Math.max(4, Math.round((host.clientHeight * ratio) / 4) * 4),
        );
      }).observe(host);
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(host);
      reduced.addEventListener("change", sync);
      document.addEventListener("visibilitychange", sync);
    };
    p.draw = () => {
      const now = performance.now();
      elapsed = (elapsed + Math.min(100, now - last) / 1000) % cycle;
      last = now;
      const ctx: CanvasRenderingContext2D = p.drawingContext;
      const size = p.height / 4;
      ctx.save();
      ctx.scale(size, size);
      drawPattern(ctx, colors, p.width / size, reduced.matches ? 0 : elapsed);
      ctx.restore();
    };
  }, host);
}
