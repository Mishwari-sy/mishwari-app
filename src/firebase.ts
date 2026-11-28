import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBZYJpguACHWa0gF0MKfcY4qvsWdF1KRjw",
  authDomain: "mishwari-latakia.firebaseapp.com",
  projectId: "mishwari-latakia",
  storageBucket: "mishwari-latakia.firebasestorage.app",
  messagingSenderId: "552267450771",
  appId: "1:552267450771:web:fc77010349318bb0c0c066"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);