/** Une carte est un nombre : sa valeur (0 = as, 12 = roi) et sa couleur (0 à 3) s'en déduisent. */
export const valueOf = (card: number) => card % 13;
export const suitOf = (card: number) => Math.floor(card / 13) % 4;
export const isRed = (card: number) => suitOf(card) === 1 || suitOf(card) === 2;

export function shuffle(cards: number[], random = Math.random) {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return deck;
}

/** Un ou plusieurs paquets de 52 cartes, mélangés ensemble. */
export const newDeck = (packs = 1, random = Math.random) =>
  shuffle(Array.from({ length: packs * 52 }, (_, i) => i % 52), random);

export const FACES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'];
// U+FE0E : évite que certains téléphones remplacent les couleurs par des émojis.
export const SUITS = ['♠︎', '♥︎', '♦︎', '♣︎'];

const NAMES = ['un as', 'un 2', 'un 3', 'un 4', 'un 5', 'un 6', 'un 7', 'un 8', 'un 9', 'un 10', 'un valet', 'une dame', 'un roi'];
export const cardName = (value: number) => NAMES[value]!;
