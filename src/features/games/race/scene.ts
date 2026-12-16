/** L'hippodrome : décor, haies, chevaux et poussière. Ne décide de rien, dessine ce qu'on lui donne. */
import { drawHorse } from './drawHorse';
import { STABLE } from './horses';
import { JUMP, SPEED } from './track';

type Ctx = CanvasRenderingContext2D;

export interface Runner {
  x: number;
  jump: number; // de 0 à 1 pendant un saut, 0 au sol
  tripping: boolean;
  boosted: boolean;
}

export interface Hedge {
  x: number; // là où il faut sauter
  open: boolean; // ma zone d'appel est encore à jouer
  down: number[]; // chevaux qui l'ont renversée
}

export interface Scene {
  runners: Runner[];
  hedges: Hedge[];
  finish?: number;
  mine?: number; // mon couloir
  lively: boolean;
}

const INK = '#2b1245';
const PAPER = '#fffdf8';
const SUN = '#ffc933';
const TOMATO = '#dd3226';
const GRASS = ['#2f9e5b', '#35a963'];
const HEDGE = '#145c36';
const PINK = '#ffb3d1';
const CROWD = [INK, TOMATO, '#2346d6', PAPER, '#7427c9'];
const FLAGS = [TOMATO, PAPER, '#2346d6', PINK];

const NOSE = 62; // distance du milieu du cheval à son poitrail
const HEDGE_AHEAD = 90; // la haie est un peu plus loin que le point d'appel
const STRIDE = 29;

const mod = (a: number, b: number) => ((a % b) + b) % b;

/** Ajuste le canevas à sa taille réelle. Au-delà de 2 pixels par point, le gain ne se voit pas et ça rame. */
function fit(ctx: Ctx): [number, number] {
  const { canvas } = ctx;
  const density = Math.min(2, devicePixelRatio || 1);
  const { clientWidth: width, clientHeight: height } = canvas;
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  ctx.setTransform(density, 0, 0, density, 0, 0);
  return [width, height];
}

function stands(ctx: Ctx, width: number, sky: number, x: number, lively: boolean) {
  ctx.fillStyle = SUN;
  ctx.fillRect(0, 0, width, sky);
  const top = sky * 0.42;
  ctx.fillStyle = '#f0a81f';
  ctx.fillRect(0, top, width, sky - top);

  // Le public défile moins vite que la piste, les fanions un peu plus : c'est ce qui donne la profondeur.
  for (let row = 0; row < 3; row++) {
    const offset = x * 0.35 + row * 9;
    const y = top + 10 + (row * (sky - top - 14)) / 3;
    for (let i = Math.floor(offset / 22) - 1; i * 22 - offset < width + 22; i++) {
      const kind = mod(i * 7 + row * 5, 11);
      const up = lively ? Math.abs(Math.sin(performance.now() / 170 + kind * 1.7)) * 4 : 0;
      ctx.fillStyle = CROWD[kind % 5]!;
      ctx.beginPath();
      ctx.arc(i * 22 - offset, y - up, 5.5, 0, 7);
      ctx.fill();
      ctx.fillRect(i * 22 - offset - 7, y + 5 - up, 14, 16);
    }
  }
  const span = 130;
  for (let i = Math.floor((x * 0.5) / span) - 1; i * span - x * 0.5 < width + span; i++) {
    const left = i * span - x * 0.5;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, 4);
    ctx.quadraticCurveTo(left + span / 2, 26, left + span, 4);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      const u = (k + 0.5) / 5;
      const [fx, fy] = [left + span * u, 4 + 44 * u * (1 - u)];
      ctx.fillStyle = FLAGS[mod(i * 5 + k, 4)]!;
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy);
      ctx.lineTo(fx + 9, fy);
      ctx.lineTo(fx, fy + 16);
      ctx.fill();
    }
  }
}

function rail(ctx: Ctx, width: number, y: number, x: number) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, y, width, 5);
  for (let i = Math.floor(x / 70) - 1; i * 70 - x < width; i++) ctx.fillRect(i * 70 - x, y, 5, 17);
}

function turf(ctx: Ctx, width: number, y: number, height: number, x: number, scale: number) {
  const stripe = 150 * scale;
  for (let i = Math.floor((x * scale) / stripe) - 1; i * stripe - x * scale < width; i++) {
    ctx.fillStyle = GRASS[mod(i, 2)]!;
    ctx.fillRect(i * stripe - x * scale, y, stripe + 1, height);
  }
}

const shadow = (ctx: Ctx, x: number, y: number, size: number, scale: number) => {
  ctx.fillStyle = 'rgba(20, 60, 36, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, size * scale, 5 * scale, 0, 0, 7);
  ctx.fill();
};

/** Le cheval choisi qui galope seul, sur l'écran des paris. */
export function drawPortrait(ctx: Ctx, horse: number, x: number) {
  const [width, height] = fit(ctx);
  const sky = height * 0.35;
  stands(ctx, width, sky, x, false);
  turf(ctx, width, sky, height - sky, x, 1);
  rail(ctx, width, sky - 6, x);
  const scale = Math.min(1.1, height / 126);
  ctx.save();
  ctx.translate(width / 2 - 6, height - 9);
  shadow(ctx, 0, 0, 56, scale);
  drawHorse(ctx, STABLE[horse]!, horse + 1, { stride: x / STRIDE, scale });
  ctx.restore();
}

export function createScene(ctx: Ctx) {
  let camera: number | undefined;
  let dust: { x: number; y: number; vx: number; vy: number; left: number; life: number; color: string; size: number }[] = [];
  const between = (low: number, high: number) => low + Math.random() * (high - low);

  return function draw({ runners, hedges, finish, mine, lively }: Scene, seconds: number) {
    const [width, height] = fit(ctx);
    const sky = Math.max(52, Math.min(height * 0.25, 150));
    const lane = (height - sky - 14) / runners.length;
    const scale = Math.max(0.62, Math.min(1.25, lane / 66, width / 400));
    const view = width / scale;

    // Mon cheval reste à gauche pour voir venir les haies, et la ligne d'arrivée arrête la caméra.
    const pack = runners.reduce((sum, runner) => sum + runner.x, 0) / runners.length;
    const focus = mine === undefined ? pack : runners[mine]!.x;
    const limit = view * 0.14;
    let aim = focus - view * 0.36 + Math.max(-limit, Math.min(limit, (pack - focus) * 0.6));
    if (finish !== undefined) aim = Math.min(aim, finish - view * 0.62);
    camera = camera === undefined ? aim : camera + (aim - camera) * Math.min(1, seconds * 6);
    const from = camera;
    const toScreen = (x: number) => (x - from) * scale;

    stands(ctx, width, sky, from * scale, lively);
    turf(ctx, width, sky, height - sky, from, scale);
    const laneTop = (i: number) => sky + 8 + lane * i;
    if (mine !== undefined) {
      ctx.fillStyle = 'rgba(255, 201, 51, 0.34)';
      ctx.fillRect(0, laneTop(mine), width, lane);
    }
    ctx.fillStyle = 'rgba(255, 253, 248, 0.55)';
    for (let i = 1; i < runners.length; i++) ctx.fillRect(0, laneTop(i) - 1, width, 2);
    rail(ctx, width, sky - 6, from * scale);

    if (finish !== undefined) {
      const x = toScreen(finish + NOSE);
      if (x < width + 60) {
        for (let i = 0; i < (height - sky) / 9; i++) {
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = (i + k) % 2 ? INK : PAPER;
            ctx.fillRect(x + k * 9, sky + i * 9, 9, 9);
          }
        }
      }
    }

    if (mine !== undefined) {
      for (const { x, open } of hedges) {
        if (!open) continue;
        const zone = (half: number, color: string) => {
          ctx.fillStyle = color;
          ctx.fillRect(toScreen(x + NOSE - half * SPEED), laneTop(mine) + lane * 0.62, 2 * half * SPEED * scale, lane * 0.36);
        };
        zone(JUMP.fine, SUN);
        zone(JUMP.perfect, TOMATO);
      }
    }

    runners.forEach((runner, i) => {
      const foot = laneTop(i) + lane * 0.93;
      const x = toScreen(runner.x);
      const horse = STABLE[i]!;

      for (const hedge of hedges) {
        const hx = toScreen(hedge.x + HEDGE_AHEAD + NOSE);
        if (hx < -60 || hx > width + 60) continue;
        const tall = lane * 0.5;
        ctx.save();
        ctx.translate(hx, foot + 2);
        if (hedge.down.includes(i)) ctx.rotate(0.9);
        ctx.fillStyle = HEDGE;
        ctx.fillRect(-9 * scale, -tall, 18 * scale, tall);
        ctx.fillStyle = PINK;
        for (const [a, b] of [[-4, 0.8], [4, 0.6], [-3, 0.35], [5, 0.2]] as const) {
          ctx.beginPath();
          ctx.arc(a * scale, -tall * b, 3 * scale, 0, 7);
          ctx.fill();
        }
        ctx.fillStyle = PAPER;
        ctx.fillRect(-11 * scale, -tall - 3, 22 * scale, 5);
        ctx.restore();
      }

      const air = Math.sin(runner.jump * Math.PI) * (runner.tripping ? 10 : 34);
      shadow(ctx, x, foot, 46 * (1 - air / 90), scale);

      if (runner.boosted) {
        ctx.strokeStyle = PAPER;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let k = 0; k < 3; k++) {
          const tail = x - (62 + mod(performance.now() * 0.7 + k * 41, 60)) * scale;
          const y = foot - (18 + k * 17) * scale;
          ctx.beginPath();
          ctx.moveTo(tail, y);
          ctx.lineTo(tail - 26 * scale, y);
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.translate(x, foot);
      const pitch = runner.jump ? (runner.jump - 0.5) * 0.7 : runner.tripping ? 0.16 * Math.sin(performance.now() / 70) : 0;
      drawHorse(ctx, horse, i + 1, { stride: runner.x / STRIDE + i * 1.3, scale, air, pitch, standing: runner.x < 1 });
      ctx.restore();

      if (i === mine) {
        const y = foot - 112 * scale - air + Math.sin(performance.now() / 160) * 3;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.moveTo(x - 9, y);
        ctx.lineTo(x + 9, y);
        ctx.lineTo(x, y + 12);
        ctx.fill();
      }

      // Hors de l'écran : une pastille au bord, pour savoir de quel côté il est.
      if (x < -34 * scale || x > width + 40 * scale) {
        const edge = x < 0 ? 18 : width - 18;
        const y = foot - 30 * scale;
        ctx.fillStyle = horse.silk;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(edge, y, 13, 0, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = horse.onSilk;
        ctx.font = '15px Shrikhand, Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), edge, y + 1);
      }

      if (lively && !air && Math.random() < seconds * 9) {
        dust.push({ x: runner.x - 34, y: foot, vx: between(60, 140), vy: between(-50, -15), left: 0.45, life: 0.45, color: '#8fd3a6', size: between(2, 5) });
      }
      if (runner.tripping && Math.random() < seconds * 40) {
        dust.push({ x: runner.x + between(-20, 50), y: foot - 10, vx: between(100, 330), vy: between(-190, -60), left: 0.7, life: 0.7, color: Math.random() < 0.5 ? HEDGE : PINK, size: between(2, 5) });
      }
    });

    rail(ctx, width, height - 12, from * scale * 1.15);

    dust = dust.filter(speck => (speck.left -= seconds) > 0);
    for (const speck of dust) {
      speck.x += speck.vx * seconds;
      speck.y += speck.vy * seconds;
      speck.vy += 260 * seconds;
      ctx.globalAlpha = speck.left / speck.life;
      ctx.fillStyle = speck.color;
      ctx.beginPath();
      ctx.arc(toScreen(speck.x), speck.y, speck.size, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
}
