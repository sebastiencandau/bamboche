import { signInAnonymously } from 'firebase/auth';
import { get, ref as dbRef, set } from 'firebase/database';
import { readonly, ref } from 'vue';
import { auth, db } from './firebase';

type Status = 'loading' | 'ready' | 'failed';

const status = ref<Status>('loading');
const isAdmin = ref(false);
let currentUid = '';

/** Identité anonyme conservée par le navigateur : elle retient qui a voté et qui est admin. */
export const uid = () => currentUid;

export function fail(error: unknown) {
  console.error(error);
  status.value = 'failed';
}

export async function openSession() {
  try {
    currentUid = (await signInAnonymously(auth)).user.uid;
    isAdmin.value = (await get(dbRef(db, `admins/${currentUid}`))).exists();
    status.value = 'ready';
  } catch (error) {
    fail(error);
  }
}

/** Le code est comparé par les règles Firebase : un mauvais code rejette l'écriture. */
export async function loginAdmin(code: string) {
  await set(dbRef(db, `admins/${currentUid}`), code);
  isAdmin.value = true;
}

export const useSession = () => ({ status: readonly(status), isAdmin: readonly(isAdmin) });
