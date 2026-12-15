import { signInAnonymously } from 'firebase/auth';
import { readonly, ref } from 'vue';
import { guestAuth } from './firebase';

type Status = 'loading' | 'ready' | 'failed';

const status = ref<Status>('loading');
let guestUid = '';

/** Identité anonyme conservée par le navigateur : elle retient qui a voté. */
export const uid = () => guestUid;

export function fail(error: unknown) {
  console.error(error);
  status.value = 'failed';
}

export async function openSession() {
  try {
    guestUid = (await signInAnonymously(guestAuth)).user.uid;
    status.value = 'ready';
  } catch (error) {
    fail(error);
  }
}

export const useSession = () => ({ status: readonly(status) });
