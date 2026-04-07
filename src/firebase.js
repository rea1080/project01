import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyCtx75QumvyQjUL5vqcrEZwbJCHPzEbQOM",
  authDomain: "my-pcu-smart.firebaseapp.com",
  projectId: "my-pcu-smart",
  storageBucket: "my-pcu-smart.firebasestorage.app",
  messagingSenderId: "767105837913",
  appId: "1:767105837913:web:076b59d558e374aad0fa48"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
