import { cardName, valueOf } from '../cards';
import { listOf, nameIn } from '../wording';
import type { View } from './pyramid';

export const oneOf = (value: number) => (value === 11 ? 'une' : 'un');

/** Nom de la carte retournée, ex. « un 7 ». */
export const turnedCard = (view: View) => cardName(valueOf(view.rows.flat()[view.position] ?? 0));

export const cardStatus = (view: View) => `Carte ${view.position + 1} sur ${view.rows.flat().length}`;
export const groupStatus = (view: View) =>
  `${view.settings.mode === 'slow' ? 'Pénalité' : 'Cible'} ${view.group + 1} sur ${view.groups}`;

/** « Max et toi visez », « Tu vises », « Max vise » */
export function aiming(view: View, me?: string) {
  const name = nameIn(view);
  const others = view.attackers.filter(id => id !== me).map(name);
  if (!me || !view.attackers.includes(me)) return `${listOf(others)} ${others.length > 1 ? 'visent' : 'vise'}`;
  return others.length ? `${listOf([...others, 'toi'])} visez` : 'Tu vises';
}
