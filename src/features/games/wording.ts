import type { Player, Unit } from './common';

export const penalty = (count: number, unit: Unit) =>
  `${count} ${unit === 'sip' ? 'gorgée' : 'point'}${count > 1 ? 's' : ''}`;
export const takeIt = (unit: Unit) => (unit === 'sip' ? 'Je bois' : 'Je prends');

/** « Max, Inès et Paul » */
export const listOf = (names: string[]) => new Intl.ListFormat('fr').format(names);

export const nameIn = ({ players }: { players: Player[] }) => {
  const names = new Map(players.map(player => [player.id, player.name]));
  return (id: string | undefined) => names.get(id ?? '') ?? '?';
};

export const scoreOf = (view: { total: Record<string, number>; settings: { unit: Unit } }, me?: string) =>
  (me ? `Toi : ${penalty(view.total[me] ?? 0, view.settings.unit)}` : 'Tu regardes');
