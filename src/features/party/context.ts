import { type ComputedRef, inject, type InjectionKey } from 'vue';
import type { Budget } from './budget';
import type { Party, Votable } from './party';
import type { PartyPoll } from './usePartyPoll';

/** Ce que la page d'une fête partage avec ses rubriques. */
export interface PartyContext {
  party: ComputedRef<Party>;
  budget: ComputedRef<Budget>;
  polls: Record<Votable, ComputedRef<PartyPoll | undefined>>;
  save: (changes: Record<string, unknown>) => Promise<boolean>;
}

export const PARTY: InjectionKey<PartyContext> = Symbol('party');
export const useParty = () => inject(PARTY)!;
