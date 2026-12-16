import { type Component, defineAsyncComponent } from 'vue';
import type { GameRules } from './common';
import type { Kind, Settings } from './game.service';
import * as purple from './purple/purple';
import PurpleFact from './purple/PurpleFact.vue';
import PurpleGuide from './purple/PurpleGuide.vue';
import * as pyramid from './pyramid/pyramid';
import PyramidGuide from './pyramid/PyramidGuide.vue';

/** Un réglage proposé à l'hôte, et ses valeurs possibles. */
export interface Choice {
  key: string;
  title: string;
  options: { value: string | number; label: string }[];
}

/** Tout ce que la table a besoin de savoir d'un jeu. En ajouter un = une entrée ici et son type dans `Kind`. */
export interface GameInfo {
  title: string;
  pitch: string;
  players: { min: number; max: number };
  defaults: Settings;
  choices: Choice[];
  hint: (settings: any) => string;
  rules: GameRules<any, any>;
  table: Component;
  guide: Component;
  fact?: Component; // encart mis en avant à l'accueil de la table
}

const UNIT: Choice = { key: 'unit', title: 'On joue', options: [{ value: 'sip', label: 'des gorgées' }, { value: 'point', label: 'des points' }] };

export const GAMES: Record<Kind, GameInfo> = {
  pyramid: {
    title: 'La Pyramide',
    pitch: 'Quatre cartes à retenir, des gorgées à distribuer, et le droit de mentir.',
    players: { min: pyramid.MIN_PLAYERS, max: pyramid.MAX_PLAYERS },
    defaults: { mode: 'slow', unit: 'sip', rows: 3 },
    choices: [
      { key: 'mode', title: 'Mode', options: [{ value: 'slow', label: 'Classique' }, { value: 'fast', label: 'Rapide' }] },
      { key: 'rows', title: 'Pyramide', options: [{ value: 3, label: '6 cartes' }, { value: 5, label: '15 cartes' }] },
      UNIT,
    ],
    hint: ({ mode }: pyramid.Settings) => (mode === 'slow'
      ? 'Une pénalité à la fois, sous les yeux de tous. Idéal jusqu\'à 8.'
      : 'Chacun répond d\'un coup à tous ceux qui le visent. Idéal pour les grands groupes.'),
    rules: pyramid.pyramid,
    table: defineAsyncComponent(() => import('./pyramid/PyramidTable.vue')),
    guide: PyramidGuide,
  },

  purple: {
    title: 'Le Purple',
    pitch: 'Rouge, noir ou purple ? Le tas grossit, la pression aussi, et une erreur le fait boire en entier.',
    players: { min: purple.MIN_PLAYERS, max: purple.MAX_PLAYERS },
    defaults: { mode: 'medium', goal: 3, next: 'order', rounds: 2, cap: 10, unit: 'sip' },
    choices: [
      { key: 'mode', title: 'Niveau', options: [{ value: 'easy', label: 'Facile' }, { value: 'medium', label: 'Moyen' }, { value: 'hard', label: 'Difficile' }] },
      { key: 'goal', title: 'Cartes à poser pour passer', options: [2, 3, 4, 5, 6].map(value => ({ value, label: String(value) })) },
      { key: 'next', title: 'On passe la main', options: [{ value: 'order', label: 'au suivant' }, { value: 'pick', label: 'à qui on veut' }] },
      { key: 'rounds', title: 'Tours par joueur', options: [1, 2, 3].map(value => ({ value, label: String(value) })) },
      { key: 'cap', title: 'Maximum d\'un coup', options: [{ value: 5, label: '5' }, { value: 10, label: '10' }, { value: 0, label: 'Sans limite' }] },
      UNIT,
    ],
    hint: (settings: purple.Settings) => {
      const guesses = {
        easy: 'Toutes les annonces : couleurs, purple, plus, moins, inter et exter.',
        medium: 'Couleurs, purple, inter et exter.',
        hard: 'Rouge, noir ou purple, rien d\'autre.',
      }[settings.mode];
      const cost = purple.usualCost(settings);
      return `${guesses} Compte environ ${cost} ${settings.unit === 'sip' ? 'gorgées' : 'points'} par joueur sur la partie.`;
    },
    rules: purple.purple,
    table: defineAsyncComponent(() => import('./purple/PurpleTable.vue')),
    guide: PurpleGuide,
    fact: PurpleFact,
  },
};
