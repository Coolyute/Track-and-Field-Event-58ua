// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCJbrYC2vGAOJn0hpadlJDlme4qCXfSTNA",
  authDomain: "track-master-pro-30e08.firebaseapp.com",
  projectId: "track-master-pro-30e08",
  storageBucket: "track-master-pro-30e08.firebasestorage.app",
  messagingSenderId: "321496545986",
  appId: "1:321496545986:web:d7487915741f42aaff595b",
  measurementId: "G-0MEN26BETG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Analytics (optional)
const analytics = getAnalytics(app);