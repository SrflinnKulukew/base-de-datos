// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "d-printflow-fjg86",
  "appId": "1:116881332906:web:2b171aeb7b956fe2398ed3",
  "storageBucket": "d-printflow-fjg86.appspot.com",
  "apiKey": "AIzaSyCqqPUj6UvM3LMSc6xHil3wxMXIh8v-SGU",
  "authDomain": "d-printflow-fjg86.firebaseapp.com",
  "measurementId": "",
  "messagingSenderId": "116881332906"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { db, auth, app, storage };
