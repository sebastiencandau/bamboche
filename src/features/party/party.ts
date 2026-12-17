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
  eats?: 'small' | 'big'; // absent : comme tout le monde
  drinks?: 'none' | 'small' | 'big'; // alcool
}

export type Unit = 'g' | 'kg' | 'cl' | 'l' | 'piece' | 'pack';

export interface Ingredient {
  name: string;
  qty: number; // pour le nombre de personnes de la recette
  unit: Unit;
  price?: number; // au kilo, au litre ou à la pièce
}

/** Une boisson, ou n'importe quoi d'autre à acheter. La nourriture, elle, vient de la recette du repas. */
export interface ShoppingItem {
  section: 'drink' | 'other';
  name: string;
  price?: number; // à l'unité
  kind?: 'soft' | 'light' | 'strong';
  pack?: string;
  glasses?: number; // par personne, si on ne veut pas de l'estimation
  qty?: number;
  per?: 'total' | 'guest';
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
  serves?: number; // personnes pour qui la recette est écrite
  ingredients?: Record<string, Ingredient>;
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
  shopping?: {
    count?: 'sure' | 'all';
    hours?: number;
    items?: Record<string, ShoppingItem>;
  };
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
