/** Un cheval et son jockey, dessinés au trait : aucune image à charger. Tourné vers la droite, pieds en (0, 0). */
import type { Horse } from './horses';

type Ctx = CanvasRenderingContext2D;

const DARK = '#20102f';
const SKIN = '#f0b48c';
const BREECHES = '#fffdf8';

export interface Pose {
  stride: number; // avancée du galop, en radians : liée à la distance, pour que les pattes collent à la vitesse
  scale?: number;
  standing?: boolean;
}

/** Chemin SVG rempli : plus lisible que des dizaines d'appels. */
const fill = (ctx: Ctx, path: string, color: string) => { ctx.fillStyle = color; ctx.fill(new Path2D(path)); };
const line = (ctx: Ctx, path: string | Path2D, color: string, width: number) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(typeof path === 'string' ? new Path2D(path) : path);
};
const dot = (ctx: Ctx, x: number, y: number, radius: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx.fill();
};

const NECK = 'M14-58C26-64 34-82 47-90L51-99L56-90C64-86 73-76 80-69C84-63 78-57 72-59C64-62 59-66 54-67C50-56 45-46 38-36L12-36Z';
const BODY = 'M-40-48C-40-64-20-62-4-58C8-56 22-62 32-56C42-48 40-34 30-31C14-27 2-30-8-33C-18-36-20-30-28-30C-38-31-41-38-40-48Z';
const PIG_BODY = 'M-45-48C-47-69-22-66-4-61C10-60 28-68 40-57C49-44 42-27 27-22C8-15-14-16-29-22C-42-27-45-37-45-48Z';
const TORSO = 'M-15-73C-14-86 4-92 14-88C20-84 16-77 10-75C0-72-6-67-15-73Z';

/** Une patte : cuisse et canon, reliés par un genou qui plie quand elle revient vers l'avant. */
function leg(ctx: Ctx, [x, y]: [number, number], swing: number, bend: number, hind: boolean, color: string) {
  const width = hind ? 13 : 11;
  const knee = [x + Math.sin(swing) * (hind ? 22 : 20), y + Math.cos(swing) * (hind ? 22 : 20)] as const;
  const shin = swing - bend;
  const foot = [knee[0] + Math.sin(shin) * 21, knee[1] + Math.cos(shin) * 21] as const;
  line(ctx, `M${x} ${y}L${knee.join(' ')}`, color, width);
  line(ctx, `M${knee.join(' ')}L${foot.join(' ')}`, color, width * 0.55);
  line(ctx, `M${foot.join(' ')}l${Math.cos(shin) * 2.5 + Math.sin(shin) * 2} ${Math.cos(shin) * 2 - Math.sin(shin) * 2.5}`, DARK, width * 0.62);
}

function horseTail(ctx: Ctx, { mane }: Horse, sway: number, standing: boolean) {
  line(ctx, standing ? 'M-38-54C-48-54-48-40-46-22' : `M-38-54C-52-62-60 ${sway / 2 - 54}-74 ${sway - 50}`, mane, 9);
  line(ctx, standing ? 'M-40-51C-50-46-51-34-50-20' : `M-40-51C-54-52-62 ${sway / 2 - 44}-72 ${sway - 40}`, mane, 4);
}

function horseHead(ctx: Ctx, { coat, mane, silk }: Horse, sway: number) {
  fill(ctx, `M16-60Q26 ${-86 - sway * 0.3} 46-95L56-92L34-58Z`, mane);
  fill(ctx, NECK, coat);
  dot(ctx, 61, -80, 2.3, DARK);
  dot(ctx, 78, -65, 1.4, DARK);
  line(ctx, 'M55-90L57-68M68-81L64-62', silk, 2.6);
  line(ctx, 'M66-67Q46-66 28-71', DARK, 1.8);
}

/** Le tire-bouchon, qui se tend et se détend avec le galop. */
function pigTail(ctx: Ctx, { shade }: Horse, sway: number) {
  const pull = sway * 0.5;
  line(ctx, `M-43-55C-54-54-61-64-54-69C-47-72-45-61-54-58C-62-56-${68 + pull}-60-${71 + pull} ${-67 + pull}`, shade, 4);
}

function pigHead(ctx: Ctx, { coat, shade, mane, silk }: Horse, sway: number) {
  // L'oreille du fond, puis la tête, puis le groin
  fill(ctx, 'M50-82C52-94 60-98 66-97C67-90 64-83 58-79Z', shade);
  fill(ctx, 'M20-58C26-78 42-87 56-84C70-81 76-71 77-62C77-48 68-38 54-36C42-34 28-36 20-42Z', coat);
  fill(ctx, 'M70-71C78-74 88-72 90-64C92-55 87-48 79-47C73-46 69-50 68-55Z', coat);
  fill(ctx, 'M84-72C91-72 95-66 95-59C95-52 91-47 86-47C81-47 79-53 79-60C79-67 80-72 84-72Z', shade);
  line(ctx, 'M85-63L85-59M90-63L90-59', DARK, 2.6);
  dot(ctx, 67, -70, 2.6, DARK);
  line(ctx, 'M74-45C69-41 63-42 61-46', DARK, 2);
  // Ce qu'il lui reste de cheval : une crinière
  line(ctx, `M50-85Q42 ${-94 - sway * 0.4} 34 ${-88 - sway * 0.3}M44-83Q35 ${-90 - sway * 0.4} 27 ${-82 - sway * 0.3}M37-79Q28 ${-84 - sway * 0.4} 21 ${-74 - sway * 0.3}`, mane, 6);
  fill(ctx, `M47-83C38-84 35-74 ${39 - sway * 0.3}-64C49-65 56-73 55-81Z`, shade);
  line(ctx, 'M73-74L72-47', silk, 2.6);
  line(ctx, 'M72-58Q50-58 28-71', DARK, 1.8);
}

export function drawHorse(ctx: Ctx, horse: Horse, number: number, { stride, scale = 1, standing = false }: Pose) {
  const go = standing ? 0 : 1;
  // Chaque partie suit le même galop avec un peu de retard : c'est ce qui donne du poids.
  const wave = (delay: number) => Math.sin(stride + delay) * go;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.translate(0, wave(0) * 1.8 - 40);
  ctx.rotate(wave(0.9) * 0.06);
  ctx.translate(0, 40);

  const limb = (at: [number, number], delay: number, hind: boolean, color: string) => {
    const swing = wave(delay) * (hind ? 0.82 : 0.9) + (hind ? -0.02 : 0.06);
    const bend = (0.12 + 0.95 * Math.max(0, Math.cos(stride + delay))) * go;
    leg(ctx, at, swing, bend, hind, color);
  };
  limb([-27, -41], 0.5, true, horse.shade);
  limb([27, -39], 3.5, false, horse.shade);

  const sway = wave(1) * 7;
  (horse.pig ? pigTail : horseTail)(ctx, horse, sway, standing);
  ctx.save();
  ctx.translate(26, -50);
  ctx.rotate(wave(2.2) * 0.09 + 0.1 * go);
  ctx.translate(-26, 50);
  (horse.pig ? pigHead : horseHead)(ctx, horse, sway);
  ctx.restore();

  fill(ctx, horse.pig ? PIG_BODY : BODY, horse.coat);
  limb([-29, -43], 0, true, horse.coat);
  limb([29, -41], 3, false, horse.coat);

  fill(ctx, 'M-29-61L7-58L6-39L-28-38Z', horse.silk);
  ctx.fillStyle = horse.onSilk;
  ctx.font = '19px Shrikhand, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), -18, -48);

  // Le jockey
  ctx.translate(0, wave(0.6) * 2.5);
  line(ctx, 'M-10-71L5-66L-1-54', BREECHES, 8);
  line(ctx, 'M-1-55L3-47L8-47', DARK, 6);
  fill(ctx, TORSO, horse.silk);
  line(ctx, TORSO, DARK, 1.6);
  line(ctx, 'M11-82L17-73L28-73', horse.silk, 6);
  dot(ctx, 30, -73, 3.2, SKIN);
  dot(ctx, 21, -93, 6.5, SKIN);
  const cap = new Path2D();
  cap.arc(20, -95, 7.6, Math.PI * 0.95, Math.PI * 2.02);
  cap.lineTo(32, -93.5);
  cap.lineTo(12, -94);
  ctx.fillStyle = horse.silk;
  ctx.fill(cap);
  line(ctx, cap, DARK, 1.6);
  ctx.restore();
}
