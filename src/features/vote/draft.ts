import type { Answer } from './condorcet';

/** Un duel tiré au sort. `slot` est sa position dans le bulletin. */
export interface Duel {
  slot: number;
  sides: { answer: Answer; choice: number }[];
}

/** Duels en cours, gardés sur l'appareil pour survivre à un rechargement. Effacés une fois le vote reçu. */
export interface Draft {
  pollId: string;
  voter: number;
  duels: Duel[];
  answers: Answer[];
  step: number;
}

const KEY = 'bamboche.vote.draft';

// Le stockage peut être refusé (navigation privée, réglages) : on joue alors sans brouillon.
export function loadDraft(pollId: string): Draft | undefined {
  try {
    const draft: Draft | null = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return draft?.pollId === pollId ? draft : undefined;
  } catch {
    return undefined;
  }
}

export function saveDraft(draft: Draft) {
  try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* sans brouillon */ }
}

export function clearDraft() {
  try { localStorage.removeItem(KEY); } catch { /* rien à effacer */ }
}
