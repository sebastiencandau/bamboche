/** Les partants. Les couleurs de robe n'existent que pour le dessin, d'où leur place ici et pas dans les tokens. */
export interface Horse {
  name: string;
  pitch: string;
  silk: string; // casaque, qui sert aussi de couleur au cheval dans l'interface
  onSilk: string;
  coat: string;
  shade: string; // pattes du côté opposé
  mane: string;
}

const PAPER = '#fffdf8';
const INK = '#2b1245';

export const STABLE: Horse[] = [
  { name: 'Tim Tonic', pitch: 'Démarre lentement, finit flou', silk: '#dd3226', onSilk: PAPER, coat: '#7a4526', shade: '#5a3019', mane: INK },
  { name: 'Julien Galopin', pitch: 'Un volume, cinq d\'eau', silk: '#2346d6', onSilk: PAPER, coat: '#f4efe6', shade: '#cfc6b8', mane: '#b9ad9b' },
  { name: 'Willy William\'s', pitch: 'Court comme il danse', silk: '#ffb3d1', onSilk: INK, coat: '#3a2a3f', shade: '#271b2c', mane: '#120a18' },
  { name: 'Léo Pénis Des prés', pitch: 'Promis, après il rentre', silk: PAPER, onSilk: INK, coat: '#c98445', shade: '#9f642f', mane: '#fff0c9' },
  { name: 'Chris Deluxe', pitch: '93 ans, aucun regret', silk: '#7427c9', onSilk: PAPER, coat: '#9a95a6', shade: '#757084', mane: '#4a4459' },
];
