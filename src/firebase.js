import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCHvKwbhI7rDH_AKlWFsgTaaiUo-6yUKtE",
  authDomain: "rsc-events-database.firebaseapp.com",
  projectId: "rsc-events-database",
  storageBucket: "rsc-events-database.firebasestorage.app",
  messagingSenderId: "849424808515",
  appId: "1:849424808515:web:0340b99e49c019937c771c"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);