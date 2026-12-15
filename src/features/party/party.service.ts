import {
  equalTo, get, onValue, orderByChild, push, query, ref, remove, serverTimestamp, set, update,
} from 'firebase/database';
import { accountDb } from '@/core/firebase';
import type { Party } from './party';

type Unsubscribe = () => void;

/** Fêtes de l'organisateur, de la plus récente à la plus ancienne. */
export const watchMyParties = (owner: string, next: (parties: Party[]) => void, lost: (error: Error) => void): Unsubscribe =>
  onValue(
    query(ref(accountDb, 'parties'), orderByChild('owner'), equalTo(owner)),
    snapshot => {
      const parties: Record<string, Omit<Party, 'id'>> = snapshot.val() ?? {};
      next(Object.entries(parties).map(([id, party]) => ({ ...party, id })).sort((a, b) => b.createdAt - a.createdAt));
    },
    lost,
  );

export const watchParty = (id: string, next: (party: Party | null) => void): Unsubscribe =>
  onValue(
    ref(accountDb, `parties/${id}`),
    snapshot => next(snapshot.exists() ? { ...snapshot.val(), id } : null),
    // Une fête inconnue, supprimée ou d'un autre compte est illisible : même réponse dans les trois cas.
    () => next(null),
  );

export const getParty = async (id: string): Promise<Party> =>
  ({ ...(await get(ref(accountDb, `parties/${id}`))).val(), id });

export const newKey = () => push(ref(accountDb, 'parties')).key!;

export async function createParty(owner: string, name: string) {
  const id = newKey();
  await set(ref(accountDb, `parties/${id}`), { owner, name, createdAt: serverTimestamp() });
  return id;
}

/** Enregistre seulement ce qui change, ex. `{ 'guests/abc/paid': true }`. `null` efface. */
export const updateParty = (id: string, changes: Record<string, unknown>) =>
  update(ref(accountDb, `parties/${id}`), changes);

export const deleteParty = (id: string) => remove(ref(accountDb, `parties/${id}`));
