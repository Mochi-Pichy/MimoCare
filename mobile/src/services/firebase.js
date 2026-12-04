// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCKul9qVcv9fBW5KsrNmTcK1SC3TeDFQJ4",
  authDomain: "mimocare-e7cd9.firebaseapp.com",
  projectId: "mimocare-e7cd9",
  storageBucket: "mimocare-e7cd9.firebasestorage.app",
  messagingSenderId: "1069078444427",
  appId: "1:1069078444427:web:64c27322fb1f34c1fbd78e"
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth;
try {
  // Mantiene la sesión iniciada entre reinicios de la app
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
} catch {
  auth = getAuth(app); // ya estaba inicializado (Fast Refresh)
}

export { auth };
export const db = getFirestore(app);