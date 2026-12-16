import type { View } from '../pyramid';

/** Ce que reçoit chaque écran. `me` est absent pour ceux qui regardent sans jouer. */
export interface PhaseProps {
  view: View;
  me?: string;
  move?: string;
  hand: number[];
  hosting: boolean;
}

export interface PhaseEmits {
  play: [move: string];
}
