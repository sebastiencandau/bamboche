import type { Answer } from './condorcet';

/** Un duel tiré au sort. `slot` est sa position dans le bulletin. */
export interface Duel {
  slot: number;
  sides: { answer: Answer; choice: number }[];
}

/** Duels en cours, gardés sur l'appareil pour survivre à un rechargement. Effacés une fois le vote reçu. */
export interface Draft {
  voter: number;
  duels: Duel[];
  answers: Answer[];
  step: number;
}

const key = (pollId: string) => `bamboche.vote.draft.${pollId}`;

// Le stockage peut être refusé (navigation privée, réglages) : on joue alors sans brouillon.
export function loadDraft(pollId: string): Draft | undefined {
  try {
    return JSON.parse(localStorage.getItem(key(pollId)) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

export function saveDraft(pollId: string, draft: Draft) {
  try { localStorage.setItem(key(pollId), JSON.stringify(draft)); } catch { /* sans brouillon */ }
}

export function clearDraft(pollId: string) {
  try { localStorage.removeItem(key(pollId)); } catch { /* rien à effacer */ }
}
