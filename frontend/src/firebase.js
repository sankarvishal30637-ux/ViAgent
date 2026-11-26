
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBiBj4ZsoW24U--WLhqrdgJFIyxkLjGsMk",
  authDomain: "viagent-d00d4.firebaseapp.com",
  projectId: "viagent-d00d4",
  storageBucket: "viagent-d00d4.firebasestorage.app",
  messagingSenderId: "545907681199",
  appId: "1:545907681199:web:11632e9a0db0d19704b15a",
  measurementId: "G-XD7NS9J05N"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export default app;
