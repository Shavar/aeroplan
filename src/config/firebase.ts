// Declare global build-time constants
declare const __FIREBASE_API_KEY__: string;
declare const __FIREBASE_AUTH_DOMAIN__: string;
declare const __FIREBASE_PROJECT_ID__: string;
declare const __FIREBASE_STORAGE_BUCKET__: string;
declare const __FIREBASE_MESSAGING_SENDER_ID__: string;
declare const __FIREBASE_APP_ID__: string;
declare const __FIREBASE_MEASUREMENT_ID__: string;
declare const __APP_ID__: string;

export const firebaseConfig = {
  apiKey: __FIREBASE_API_KEY__ || import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: __FIREBASE_AUTH_DOMAIN__ || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: __FIREBASE_PROJECT_ID__ || import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: __FIREBASE_STORAGE_BUCKET__ || import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: __FIREBASE_MESSAGING_SENDER_ID__ || import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: __FIREBASE_APP_ID__ || import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: __FIREBASE_MEASUREMENT_ID__ || import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const appId = __APP_ID__ || import.meta.env.VITE_APP_ID || "aeroplan-web";
