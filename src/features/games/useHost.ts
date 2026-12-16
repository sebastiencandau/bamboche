import { onScopeDispose, shallowRef, watch } from 'vue';
import { useAction } from '@/shared/useAction';
import { now, publish, resetTable, watchGame, watchMoves } from './game.service';
import { advance, deal, type Game, type Moves, type Player, type Settings } from './pyramid/pyramid';

const MARGIN_MS = 650; // juste après le délai laissé aux derniers coups

/** Fait tourner la partie depuis le téléphone de l'hôte : reçoit les coups, applique les règles, publie. */
export function useHost(id: string) {
  const game = shallowRef<Game | null>();
  const moves = shallowRef<Moves>({});
  const { message, run } = useAction();
  const lost = (error: Error) => {
    console.error(error);
    message.value = "La partie n'est plus synchronisée. Recharge la page.";
  };

  let timer: ReturnType<typeof setTimeout> | undefined;

  function step(force = false) {
    clearTimeout(timer);
    if (!game.value) return;
    const next = advance(game.value, moves.value, now(), force);
    if (next !== game.value) {
      run(() => publish(id, next), 'La partie ne répond plus. Recharge la page.');
    } else if (next.endsAt) {
      timer = setTimeout(step, Math.max(50, next.endsAt - now() + MARGIN_MS));
    }
  }

  onScopeDispose(watchGame(id, value => (game.value = value), lost));
  onScopeDispose(() => clearTimeout(timer));

  // Un coup ne vaut que pour l'écran où il a été joué : on repart de zéro à chaque étape.
  watch(() => game.value?.step, (current, _, onCleanup) => {
    moves.value = {};
    if (current !== undefined) onCleanup(watchMoves(id, current, value => (moves.value = value), lost));
  }, { immediate: true });

  watch([game, moves], () => step(), { immediate: true });

  // Les minuteurs sont suspendus quand l'écran s'éteint : on rattrape le retard au réveil.
  const wake = () => { if (document.visibilityState === 'visible') step(); };
  document.addEventListener('visibilitychange', wake);
  onScopeDispose(() => document.removeEventListener('visibilitychange', wake));

  return {
    message,
    start: (settings: Settings, players: Player[]) =>
      run(() => publish(id, deal(settings, players, now())), 'Impossible de lancer la partie. Réessaie.'),
    force: () => step(true),
    reset: () => run(() => resetTable(id), 'Impossible de relancer. Réessaie.'),
  };
}
