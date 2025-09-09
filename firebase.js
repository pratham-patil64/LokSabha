import { initializeApp } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from "firebase/storage";

// IMPORTANT: Replace with your Firebase project's configuration object
const firebaseConfig = {
  apiKey: "AIzaSyC7mHz3q5nhMszNiPffM-ws8Se9PZM892w",
  authDomain: "civic-reporter-310d8.firebaseapp.com",
  projectId: "civic-reporter-310d8",
  storageBucket: "civic-reporter-310d8.firebasestorage.app",
  messagingSenderId: "676919605060",
  appId: "1:676919605060:web:1782b5cfc01fa8a14c4911",
  measurementId: "G-YB1YK6M27Y"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth with persistence to save the user's session
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

// Initialize Firestore
const db = getFirestore(app);

export { auth, db };
export const storage = getStorage(app);

