import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// Valeurs publiques par nature : ce sont les règles de la base qui protègent les données.
const app = initializeApp({
  apiKey: 'AIzaSyD7wux4dWGqRQ666_Nx2i7P-MoLvdjWduw',
  authDomain: 'bamboche-1362a.firebaseapp.com',
  databaseURL: 'https://bamboche-1362a-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'bamboche-1362a',
  appId: '1:86011766840:web:e6cfc262af5a3acf2bdecd',
});

export const auth = getAuth(app);
export const db = getDatabase(app);
