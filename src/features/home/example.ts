import { computeBudget } from '@/features/party/budget';
import type { Guest, Party } from '@/features/party/party';
import { tilesOf } from '@/features/party/steps';

const guests = (count: number, status: Guest['status']) =>
  Array.from({ length: count }, (_, i): [string, Guest] => [`${status}${i}`, { name: `${status}${i}`, status, pay: 'share' }]);

/** Une fête inventée, mais passée par les vrais calculs : l'accueil ne peut pas promettre autre chose que l'app. */
export function exampleTiles(today = new Date()) {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
  day.setDate(day.getDate() + ((6 - day.getDay() + 7) % 7)); // un samedi
  const date = [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(part => String(part).padStart(2, '0')).join('-');

  const party: Party = {
    id: '', owner: '', name: '', createdAt: 0, date, share: 25,
    guests: Object.fromEntries([...guests(24, 'yes'), ...guests(4, 'maybe')]),
    options: {
      gite: { category: 'place', name: 'Gîte des Tilleuls', stage: 'confirmed', price: 280, per: 'total' },
      meal: {
        category: 'food', name: 'Raclette géante', stage: 'confirmed', per: 'guest', serves: 6,
        ingredients: {
          a: { name: 'Fromage', qty: 1.2, unit: 'kg', price: 14 },
          b: { name: 'Charcuterie', qty: 0.6, unit: 'kg', price: 18 },
          c: { name: 'Pommes de terre', qty: 2, unit: 'kg', price: 1.5 },
        },
      },
    },
    chosen: { place: 'gite', food: 'meal' },
    shopping: { items: { d: { section: 'drink', name: 'Cola', kind: 'soft', pack: 'b150', price: 1.8 } } },
  };
  return tilesOf(party, computeBudget(party), { place: undefined, food: undefined }, today).filter(tile => tile.section !== 'extras');
}
