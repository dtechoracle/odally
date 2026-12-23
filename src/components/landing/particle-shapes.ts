/** Each shape is `count` points packed as x, y, z, in a space roughly 3.1 wide and 2.2 tall. */
type Shape = Float32Array;

const TAU = Math.PI * 2;
const random = (min: number, max: number) => min + Math.random() * (max - min);

function build(count: number, point: (i: number) => [number, number, number]): Shape {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) out.set(point(i), i * 3);
  return out;
}

function onSphere(radius: number): [number, number, number] {
  const z = random(-1, 1);
  const angle = random(0, TAU);
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(angle) * radius, z * radius, r * Math.sin(angle) * radius];
}

/** A drifting 3D cloud — the "raw" state before the agent gives it shape. */
export const noise = (count: number) =>
  build(count, () => {
    const [x, y, z] = onSphere(Math.cbrt(Math.random()) * 2.4);
    return [x * 1.5, y, z];
  });

const W = 900;
const H = 640;

/** Draw a glyph on a scratch canvas and scatter the particles across its filled pixels. */
function fromCanvas(count: number, paint: (ctx: CanvasRenderingContext2D) => void): Shape {
  if (typeof document === "undefined") return noise(count);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return noise(count);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  paint(ctx);
  const { data } = ctx.getImageData(0, 0, W, H);
  const filled: number[] = [];
  for (let i = 0; i < W * H; i += 2) if (data[i * 4 + 3] > 128) filled.push(i);
  if (filled.length === 0) return noise(count);
  return build(count, () => {
    const pixel = filled[Math.floor(Math.random() * filled.length)];
    return [
      ((pixel % W) - W / 2) / 290 + random(-0.004, 0.004),
      (H / 2 - 40 - Math.floor(pixel / W)) / 290 + random(-0.004, 0.004),
      random(-0.06, 0.06),
    ];
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 1 — Schedule: a calendar. */
export const calendar = (count: number) =>
  fromCanvas(count, (ctx) => {
    ctx.lineWidth = 30;
    roundRect(ctx, 288, 180, 324, 300, 30);
    ctx.stroke();
    // header band
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(300, 262);
    ctx.lineTo(600, 262);
    ctx.stroke();
    // binding rings
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(372, 150);
    ctx.lineTo(372, 206);
    ctx.moveTo(528, 150);
    ctx.lineTo(528, 206);
    ctx.stroke();
    // day cells
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        ctx.arc(330 + c * 80, 320 + r * 62, 15, 0, TAU);
        ctx.fill();
      }
    }
  });

/** 2 — Present: a play button. */
export const play = (count: number) =>
  fromCanvas(count, (ctx) => {
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(450, 320, 180, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(402, 232);
    ctx.lineTo(402, 408);
    ctx.lineTo(548, 320);
    ctx.closePath();
    ctx.fill();
  });

/** 3 — Done: a check inside a ring. */
export const check = (count: number) =>
  fromCanvas(count, (ctx) => {
    ctx.lineWidth = 30;
    ctx.beginPath();
    ctx.arc(450, 320, 180, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 42;
    ctx.beginPath();
    ctx.moveTo(360, 328);
    ctx.lineTo(428, 396);
    ctx.lineTo(560, 248);
    ctx.stroke();
  });

/** 4 — The name. */
export function wordmark(count: number, font: string) {
  return fromCanvas(count, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 230px ${font}`;
    ctx.fillText("Odally", W / 2, H / 2 - 10, 820);
  });
}

/** Any word, scattered into particles and auto-fitted to the canvas width. */
export function word(count: number, text: string, font: string, size = 800) {
  return fromCanvas(count, (ctx) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${size}px ${font}`;
    ctx.fillText(text, W / 2, H / 2 - 10, 896);
  });
}
