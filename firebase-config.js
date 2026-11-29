
import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import { getAuth } from
"https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import { getFirestore } from
"https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

import { getStorage } from
"https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";

const firebaseConfig = {
     apiKey: "AIzaSyAHW9p-NeAkf04WKTPGDyqQyE9YdZeD8Xc",
  authDomain: "connectlive-app.firebaseapp.com",
  projectId: "connectlive-app",
  storageBucket: "connectlive-app.firebasestorage.app",
  messagingSenderId: "223865176042",
  appId: "1:223865176042:web:54dfbc9d300562c6177c93",
  measurementId: "G-59YREJ6TY6"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

console.log("ConnectLive Firebase initialized!");
