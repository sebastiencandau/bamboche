import { ref } from 'vue';

const SLOW_MS = 5000;

/** Lance une action réseau : bouton occupé, message d'échec, et alerte si rien ne répond. */
export function useAction() {
  const busy = ref(false);
  const message = ref('');

  async function run(action: () => Promise<unknown>, failure: string | ((error: unknown) => string)) {
    busy.value = true;
    message.value = '';
    const slow = setTimeout(() => {
      message.value = 'Le réseau ne répond pas. Garde cette page ouverte, ça reprendra dès son retour.';
    }, SLOW_MS);
    try {
      await action();
      message.value = '';
      return true;
    } catch (error) {
      console.error(error);
      message.value = typeof failure === 'string' ? failure : failure(error);
      return false;
    } finally {
      clearTimeout(slow);
      busy.value = false;
    }
  }

  return { busy, message, run };
}
