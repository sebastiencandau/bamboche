import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// Valeurs publiques par nature : ce sont les règles de la base qui protègent les données.
// « bamboche » est l'ancien nom de l'app : l'identifiant d'un projet Firebase ne se change pas.
const config = {
  apiKey: 'AIzaSyD7wux4dWGqRQ666_Nx2i7P-MoLvdjWduw',
  authDomain: 'bamboche-1362a.firebaseapp.com',
  databaseURL: 'https://bamboche-1362a-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'bamboche-1362a',
  appId: '1:86011766840:web:e6cfc262af5a3acf2bdecd',
};

// Deux identités indépendantes dans le même navigateur : se connecter ou se déconnecter
// de son compte ne change rien à l'identité anonyme qui vote.
const guestApp = initializeApp(config);
const accountApp = initializeApp(config, 'compte');

export const guestAuth = getAuth(guestApp);
export const guestDb = getDatabase(guestApp);
export const accountAuth = getAuth(accountApp);
export const accountDb = getDatabase(accountApp);
