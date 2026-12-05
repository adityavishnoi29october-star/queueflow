/**
 * QueueFlow - Firebase Configuration
 * Initializes the Firebase app and exposes `window.firebaseDb` for QueueStore.
 */
const firebaseConfig = {
  apiKey: "AIzaSyAaEf_3TDkg4spmbgg-vSbptAauO_08ngQ",
  authDomain: "queueflow-34ab2.firebaseapp.com",
  databaseURL: "https://queueflow-34ab2-default-rtdb.firebaseio.com",
  projectId: "queueflow-34ab2",
  storageBucket: "queueflow-34ab2.firebasestorage.app",
  messagingSenderId: "279776414174",
  appId: "1:279776414174:web:b5a6f17221e98a3b65f54f",
  measurementId: "G-FKSG3VGN69"
};

if (typeof firebase !== "undefined") {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }
  window.firebaseDb = firebase.database();
} else {
  console.error("Firebase SDK failed to load. Check your internet connection or CDN script tags.");
}
