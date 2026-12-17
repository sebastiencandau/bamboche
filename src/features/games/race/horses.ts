/** Les partants. Les couleurs de robe n'existent que pour le dessin, d'où leur place ici et pas dans les tokens. */
export interface Horse {
  name: string;
  pitch: string;
  silk: string; // casaque, qui sert aussi de couleur au cheval dans l'interface
  onSilk: string;
  coat: string;
  shade: string; // pattes du côté opposé
  mane: string;
  pig?: boolean; // un des partants n'est pas tout à fait un cheval
}

const PAPER = '#fffdf8';
const INK = '#2b1245';

export const STABLE: Horse[] = [
  { name: 'Tim Tonic', pitch: 'Toujours pétillant, jamais à sec', silk: '#dd3226', onSilk: PAPER, coat: '#7a4526', shade: '#5a3019', mane: INK },
  { name: 'Julien Galopin', pitch: 'Idiot mais téméraire', silk: '#2346d6', onSilk: PAPER, coat: '#f4efe6', shade: '#cfc6b8', mane: '#b9ad9b' },
  { name: 'Willy William\'s', pitch: 'Le Rothschild des champs de courses', silk: '#ffb3d1', onSilk: INK, coat: '#3a2a3f', shade: '#271b2c', mane: '#120a18' },
  { name: 'Léo Pénis Des Prés', pitch: 'Un mélange cochon-cheval', silk: PAPER, onSilk: INK, coat: '#f59ab0', shade: '#d4708c', mane: '#c98445', pig: true },
  { name: 'Chris Deluxe', pitch: 'LE pur-sang que tout le monde s\'arrache', silk: '#7427c9', onSilk: PAPER, coat: '#9a95a6', shade: '#757084', mane: '#4a4459' },
];
