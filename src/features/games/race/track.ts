/**
 * La piste, en fonctions pures du temps. C'est ce qui permet à chaque téléphone d'animer la course seul :
 * tous avancent à la même allure, et seuls les écarts entre chevaux, décidés par l'hôte, circulent sur le réseau.
 *
 * Les temps sont en millisecondes depuis le départ, les distances en unités de dessin (un cheval en fait environ 110).
 */
export type Knot = [time: number, gap: number];

export interface Trial {
  kind: 'sprint' | 'hedge';
  at: number; // début du sprint, ou instant où il faut sauter
  scores?: Record<string, number>; // par joueur, de 0 à 100, une fois l'épreuve passée
  horses?: number[]; // par cheval, de 0 à 100
  appliedAt?: number; // quand ses effets commencent à se voir
}

export interface Course {
  gaps: Knot[][]; // par cheval : avance ou retard sur le peloton
  trials: Trial[];
  finishAt?: number; // connu dans la dernière ligne droite : plus aucun écart ne bouge ensuite
}

export const SPEED = 320 / 1000;
export const MAX_GAP = 170;
export const SPRINT_MS = 5000;
export const SETTLE_MS = 2200; // temps que met un écart à se creuser
/** Dernier instant où un cheval en retard peut encore atteindre la haie. */
export const HEDGE_MS = 900;

const LAUNCH_MS = 1500;
const HOME_STRETCH = 200; // au-delà de l'écart maximal : personne n'arrive avant que les écarts soient figés
const PHOTO_GAP = 20;
const SLOWMO = 0.35;

/** Écart du cheval à un instant donné : on glisse d'un nœud au suivant sans à-coup. */
export function gapAt(knots: Knot[], time: number) {
  const next = knots.findIndex(([at]) => at > time);
  if (next === 0) return knots[0]![1];
  if (next < 0) return knots.at(-1)![1];
  const [from, a] = knots[next - 1]!;
  const [to, b] = knots[next]!;
  const u = (time - from) / (to - from);
  return a + (b - a) * u * u * (3 - 2 * u);
}

export function isPhotoFinish({ gaps }: Course) {
  const [first, second] = gaps.map(knots => knots.at(-1)![1]).sort((a, b) => b - a);
  return first! - second! < PHOTO_GAP;
}

const stretchMs = () => (HOME_STRETCH + MAX_GAP) / SPEED;
/** Durée réelle entre la fin des épreuves et le passage du dernier cheval. */
export const homeMs = (course: Course) => stretchMs() / (isPhotoFinish(course) ? SLOWMO : 1);

/** Distance parcourue par le peloton : départ arrêté, puis allure constante, et ralenti si l'arrivée est serrée. */
export function packAt(course: Course, time: number) {
  const launched = time <= 0 ? 0 : time < LAUNCH_MS ? time ** 2 / (2 * LAUNCH_MS) : time - LAUNCH_MS / 2;
  const { finishAt } = course;
  if (finishAt === undefined || time <= finishAt || !isPhotoFinish(course)) return launched * SPEED;
  const slow = Math.min(time - finishAt, homeMs(course));
  return (launched - slow * (1 - SLOWMO)) * SPEED;
}

export const positionOf = (course: Course, horse: number, time: number) =>
  packAt(course, time) + gapAt(course.gaps[horse]!, time);

export const finishLine = (course: Course) =>
  (course.finishAt === undefined ? undefined : packAt(course, course.finishAt) + HOME_STRETCH);

/** Saut : `late` en millisecondes, négatif si on appuie trop tôt. */
export const JUMP = { perfect: 90, fine: 220 };
export const jumpScore = (late: number) => (Math.abs(late) <= JUMP.perfect ? 100 : Math.abs(late) <= JUMP.fine ? 50 : 0);

const TAPS = 40; // 8 appuis par seconde, déjà très rapide
export const sprintScore = (taps: number) => Math.min(100, Math.round((taps / TAPS) * 100));

/** Distance gagnée ou perdue selon la réussite. L'hôte l'applique, et chaque téléphone s'en sert pour réagir sans attendre. */
export const USUAL_SPRINT = 62;
export const gainOf = (kind: Trial['kind'], score: number) =>
  (kind === 'sprint' ? (score - USUAL_SPRINT) * 0.8 : score >= 50 ? (score - 50) * 0.8 : (score - 50) * 1.2);
