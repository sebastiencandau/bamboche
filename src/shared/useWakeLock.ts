import { onMounted, onUnmounted } from 'vue';

/** Garde l'écran allumé tant que le composant est affiché, si le navigateur le permet. */
export function useWakeLock() {
  let lock: WakeLockSentinel | undefined;

  const request = async () => {
    if (document.visibilityState !== 'visible') return; // le verrou saute dès qu'on quitte la page
    try {
      lock = await navigator.wakeLock?.request('screen');
    } catch { /* batterie faible ou refus : l'écran s'éteindra normalement */ }
  };

  onMounted(() => {
    request();
    document.addEventListener('visibilitychange', request);
  });
  onUnmounted(() => {
    document.removeEventListener('visibilitychange', request);
    lock?.release();
  });
}
