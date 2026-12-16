import { type Unit, valueOf, type View } from './pyramid';

export const FACES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'];
// U+FE0E : évite que certains téléphones remplacent les couleurs par des émojis.
export const SUITS = ['♠︎', '♥︎', '♦︎', '♣︎'];

const NAMES = ['un as', 'un 2', 'un 3', 'un 4', 'un 5', 'un 6', 'un 7', 'un 8', 'un 9', 'un 10', 'un valet', 'une dame', 'un roi'];
export const cardName = (value: number) => NAMES[value]!;
export const oneOf = (value: number) => (value === 11 ? 'une' : 'un');

export const penalty = (count: number, unit: Unit) =>
  `${count} ${unit === 'sip' ? 'gorgée' : 'point'}${count > 1 ? 's' : ''}`;
export const takeIt = (unit: Unit) => (unit === 'sip' ? 'Je bois' : 'Je prends');

/** « Max, Inès et Paul » */
export const listOf = (names: string[]) => new Intl.ListFormat('fr').format(names);

export const nameIn = (view: View) => {
  const names = new Map(view.players.map(player => [player.id, player.name]));
  return (id: string | undefined) => names.get(id ?? '') ?? '?';
};

/** Nom de la carte retournée, ex. « un 7 ». */
export const turnedCard = (view: View) => cardName(valueOf(view.rows.flat()[view.position] ?? 0));

export const cardStatus = (view: View) => `Carte ${view.position + 1} sur ${view.rows.flat().length}`;
export const groupStatus = (view: View) =>
  `${view.settings.mode === 'slow' ? 'Pénalité' : 'Cible'} ${view.group + 1} sur ${view.groups}`;

export const scoreOf = (view: View, me?: string) =>
  (me ? `Toi : ${penalty(view.total[me] ?? 0, view.settings.unit)}` : 'Tu regardes');

/** « Max et toi visez », « Tu vises », « Max vise » */
export function aiming(view: View, me?: string) {
  const name = nameIn(view);
  const others = view.attackers.filter(id => id !== me).map(name);
  if (!me || !view.attackers.includes(me)) return `${listOf(others)} ${others.length > 1 ? 'visent' : 'vise'}`;
  return others.length ? `${listOf([...others, 'toi'])} visez` : 'Tu vises';
}
