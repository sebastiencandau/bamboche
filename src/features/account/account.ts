import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { readonly, shallowRef } from 'vue';
import { accountAuth } from '@/core/firebase';

export interface Account {
  uid: string;
  email: string;
}

const current = shallowRef<Account | null>(); // undefined = pas encore vérifié

accountAuth.languageCode = 'fr'; // langue des e-mails envoyés par Firebase
onAuthStateChanged(accountAuth, user => {
  current.value = user && { uid: user.uid, email: user.email ?? '' };
});

/** Compte organisateur connecté. Les participants n'en ont pas besoin. */
export const account = readonly(current);

export const signUp = (email: string, password: string) => createUserWithEmailAndPassword(accountAuth, email, password);
export const signIn = (email: string, password: string) => signInWithEmailAndPassword(accountAuth, email, password);
export const resetPassword = (email: string) => sendPasswordResetEmail(accountAuth, email);
export const signOut = () => firebaseSignOut(accountAuth);

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail. Connecte-toi.',
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
  'auth/user-not-found': 'E-mail ou mot de passe incorrect.',
  'auth/wrong-password': 'E-mail ou mot de passe incorrect.',
  'auth/invalid-email': "Cet e-mail n'est pas valide.",
  'auth/weak-password': 'Mot de passe trop faible. Choisis-en un plus long.',
  'auth/password-does-not-meet-requirements': 'Mot de passe trop faible. Choisis-en un plus long.',
  'auth/too-many-requests': 'Trop de tentatives. Réessaie dans quelques minutes.',
  'auth/network-request-failed': 'Pas de réseau. Vérifie ta connexion et réessaie.',
  'auth/operation-not-allowed': "La connexion par e-mail n'est pas activée dans Firebase.",
};

export const accountError = (error: unknown) =>
  MESSAGES[(error as { code?: string }).code ?? ''] ?? 'Connexion impossible. Réessaie.';
