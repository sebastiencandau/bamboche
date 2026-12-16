const DOUBLE_TAP_MS = 350;

/** Ignore le second appui d'un double appui, qui tomberait sur l'écran suivant. */
export function useTapGuard() {
  let shownAt = performance.now();
  return {
    /** À appeler quand l'écran change sans que le composant soit recréé. */
    reset: () => { shownAt = performance.now(); },
    tap: (action: () => void) => { if (performance.now() - shownAt >= DOUBLE_TAP_MS) action(); },
  };
}
