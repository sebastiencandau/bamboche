/** Modèle d'une fête. Tout est facultatif sauf le nom : une fête se remplit petit à petit. */
export type Status = 'yes' | 'maybe' | 'no';
export type Pay = 'share' | 'fixed' | 'free';
export type Category = 'place' | 'food' | 'extra';
export type Votable = Exclude<Category, 'extra'>;
export type Stage = 'idea' | 'quote' | 'confirmed';

export interface Guest {
  name: string;
  status: Status;
  pay: Pay;
  amount?: number; // si pay = fixed
  diet?: string;
  paid?: boolean;
}

/** Une piste de lieu ou de repas, ou une dépense annexe. */
export interface Option {
  category: Category;
  name: string;
  stage: Stage;
  price?: number;
  per: 'total' | 'guest';
  note?: string;
  link?: string;
}

export interface Party {
  id: string;
  owner: string;
  name: string;
  createdAt: number;
  date?: string; // AAAA-MM-JJ
  time?: string; // HH:MM
  estimate?: number; // nombre de personnes prévu, tant que la liste n'est pas complète
  share?: number; // part normale demandée à chaque invité
  guests?: Record<string, Guest>;
  options?: Record<string, Option>;
  /** Piste retenue : la seule de sa catégorie à compter dans le budget. */
  chosen?: Partial<Record<Votable, string>>;
  polls?: Partial<Record<Votable, string>>;
}

export type WithId<T> = T & { id: string };

const withIds = <T>(record: Record<string, T> | undefined): WithId<T>[] =>
  Object.entries(record ?? {}).map(([id, value]) => ({ ...value, id }));

export const guestsOf = (party: Party, ...statuses: Status[]) =>
  withIds(party.guests).filter(guest => !statuses.length || statuses.includes(guest.status));

export const optionsOf = (party: Party, category: Category) =>
  withIds(party.options).filter(option => option.category === category);

export const chosenOf = (party: Party, category: Votable) =>
  optionsOf(party, category).find(option => option.id === party.chosen?.[category]);

/** Ce que doit un invité, ou `undefined` si la part n'est pas encore fixée. */
export const dueBy = (party: Party, guest: Guest) =>
  guest.pay === 'free' ? 0 : guest.pay === 'fixed' ? guest.amount ?? 0 : party.share;

/** Jours entiers d'ici la fête, en heure locale. */
export function daysUntil(date: string, today = new Date()) {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const from = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(year, month - 1, day) - from) / 86_400_000);
}
