/** Un cheval et son jockey, dessinés au trait : aucune image à charger. Tourné vers la droite, pieds en (0, 0). */
import type { Horse } from './horses';

type Ctx = CanvasRenderingContext2D;

const DARK = '#20102f';
const SKIN = '#f0b48c';
const BREECHES = '#fffdf8';

export interface Pose {
  stride: number; // avancée du galop, en radians : liée à la distance, pour que les pattes collent à la vitesse
  scale?: number;
  air?: number; // hauteur du saut
  pitch?: number; // bascule du corps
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

export function drawHorse(ctx: Ctx, horse: Horse, number: number, { stride, scale = 1, air = 0, pitch = 0, standing = false }: Pose) {
  const go = standing ? 0 : 1;
  // Chaque partie suit le même galop avec un peu de retard : c'est ce qui donne du poids.
  const wave = (delay: number) => Math.sin(stride + delay) * go;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.translate(0, wave(0) * 1.8 - air - 40);
  ctx.rotate(wave(0.9) * 0.06 + pitch);
  ctx.translate(0, 40);

  const limb = (at: [number, number], delay: number, hind: boolean, color: string) => {
    const flying = air > 6;
    const swing = flying ? (hind ? -0.75 : 1.05) : wave(delay) * (hind ? 0.82 : 0.9) + (hind ? -0.02 : 0.06);
    const bend = flying ? (hind ? 0.55 : 1.5) : (0.12 + 0.95 * Math.max(0, Math.cos(stride + delay))) * go;
    leg(ctx, at, swing, bend, hind, color);
  };
  limb([-27, -41], 0.5, true, horse.shade);
  limb([27, -39], 3.5, false, horse.shade);

  const w = wave(1) * 7;
  line(ctx, go ? `M-38-54C-52-62-60 ${w / 2 - 54}-74 ${w - 50}` : 'M-38-54C-48-54-48-40-46-22', horse.mane, 9);
  line(ctx, go ? `M-40-51C-54-52-62 ${w / 2 - 44}-72 ${w - 40}` : 'M-40-51C-50-46-51-34-50-20', horse.mane, 4);

  ctx.save();
  ctx.translate(26, -50);
  ctx.rotate(wave(2.2) * 0.09 + 0.1 * go);
  ctx.translate(-26, 50);
  fill(ctx, `M16-60Q26 ${-86 - w * 0.3} 46-95L56-92L34-58Z`, horse.mane);
  fill(ctx, NECK, horse.coat);
  dot(ctx, 61, -80, 2.3, DARK);
  dot(ctx, 78, -65, 1.4, DARK);
  line(ctx, 'M55-90L57-68M68-81L64-62', horse.silk, 2.6);
  line(ctx, 'M66-67Q46-66 28-71', DARK, 1.8);
  ctx.restore();

  fill(ctx, BODY, horse.coat);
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
