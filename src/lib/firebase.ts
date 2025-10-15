// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDu8u82Cfyd0Gw3Kk7svLHyZFehVSwF1so",
  authDomain: "mocktailbilling.firebaseapp.com",
  projectId: "mocktailbilling",
  storageBucket: "mocktailbilling.firebasestorage.app",
  messagingSenderId: "31494659225",
  appId: "1:31494659225:web:7c09da7fd73595892eec08",
  measurementId: "G-T55CV46Y9F"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);

export { app, analytics, db };