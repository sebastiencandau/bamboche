import { FACES, valueOf } from '../cards';
import { bounds, type Guess } from './purple';

export const GUESSES: Record<Guess, string> = {
  red: 'Rouge', black: 'Noir', purple: 'Purple', plus: 'Plus', minus: 'Moins', inter: 'Inter', exter: 'Exter',
};

const face = (card: number) => FACES[valueOf(card)]!;

/** Rappelle sur quelles cartes porte l'annonce. */
export function reminder(guess: Guess, pile: number[]) {
  const last = pile.at(-1);
  const pair = bounds(pile);
  switch (guess) {
    case 'red': case 'black': return '1 carte';
    case 'purple': return '2 cartes';
    case 'plus': return last === undefined ? 'dès 1 carte au tas' : `que ${face(last)}`;
    case 'minus': return last === undefined ? 'dès 1 carte au tas' : `que ${face(last)}`;
    case 'inter': return pair ? `entre ${FACES[pair[0]]} et ${FACES[pair[1]]}` : 'dès 2 cartes au tas';
    case 'exter': return pair ? `hors de ${FACES[pair[0]]} à ${FACES[pair[1]]}` : 'dès 2 cartes au tas';
  }
}
