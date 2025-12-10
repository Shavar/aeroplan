import { useState, useEffect } from "react";
import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { getFirestore, setLogLevel, type Firestore } from "firebase/firestore";
import { getAnalytics, logEvent, type Analytics } from "firebase/analytics";
import { firebaseConfig, appId as configAppId } from "@/config/firebase";

interface UseFirebaseReturn {
  auth: Auth | null;
  db: Firestore | null;
  analytics: Analytics | null;
  userId: string | null;
  user: User | null;
  userDisplayName: string | null;
  userEmail: string | null;
  userPhotoURL: string | null;
  appId: string;
  storageMode: "loading" | "local" | "firestore";
  authError: string | null;
  envProvidedAuth: boolean;
  handleGoogleSignIn: () => Promise<void>;
  handleAppleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
}

interface UseFirebaseProps {
  onUserStateChange?: (userId: string | null, storageMode: "local" | "firestore") => void;
  onDataClear?: () => void;
}

export function useFirebase({ onUserStateChange, onDataClear }: UseFirebaseProps = {}): UseFirebaseReturn {
  // --- Firebase & Storage State ---
  const [auth, setAuth] = useState<Auth | null>(null);
  const [db, setDb] = useState<Firestore | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userPhotoURL, setUserPhotoURL] = useState<string | null>(null);
  const [appId, setAppId] = useState<string>("default-app-id");
  const [storageMode, setStorageMode] = useState<"loading" | "local" | "firestore">("loading");
  const [authError, setAuthError] = useState<string | null>(null);
  const [envProvidedAuth] = useState<boolean>(false); // Always false now since we removed env auth

  // --- Firebase Initialization Effect ---
  useEffect(() => {
    const initFirebase = async () => {
      try {
        setAppId(configAppId);
        const app: FirebaseApp = initializeApp(firebaseConfig);
        const authInstance: Auth = getAuth(app);
        const dbInstance: Firestore = getFirestore(app);

        // Initialize Analytics only if measurementId is configured
        let analyticsInstance: Analytics | null = null;
        if (firebaseConfig.measurementId) {
          analyticsInstance = getAnalytics(app);
          console.log("Firebase Analytics initialized");
        }

        setLogLevel("debug");
        setAuth(authInstance);
        setDb(dbInstance);
        setAnalytics(analyticsInstance);

        onAuthStateChanged(authInstance, async (user) => {
          if (user) {
            console.log("Firebase user signed in:", user.uid);
            setUserId(user.uid);
            setUser(user);
            setUserDisplayName(user.displayName);
            setUserEmail(user.email);
            setUserPhotoURL(user.photoURL);
            setStorageMode("firestore");
            onUserStateChange?.(user.uid, "firestore");
          } else {
            console.log("No user signed in. App in Guest Mode.");
            setUserId(null);
            setUser(null);
            setUserDisplayName(null);
            setUserEmail(null);
            setUserPhotoURL(null);
            setStorageMode("local");
            // Clear any previous user's state
            onDataClear?.();
            onUserStateChange?.(null, "local");
          }
        });
      } catch (error) {
        console.error("Firebase init failed, falling back to local storage:", error);
        setStorageMode("local");
        onUserStateChange?.(null, "local");
      }
    };
    initFirebase();
  }, [onUserStateChange, onDataClear]);

  // --- Auth Handlers ---
  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      // Log Analytics event
      if (analytics) {
        logEvent(analytics, "login", { method: "google" });
      }
      // onAuthStateChanged will handle the state updates
    } catch (error: unknown) {
      console.error("Error during Google sign-in:", error);
      setAuthError(error instanceof Error ? error.message : "An unknown error occurred");
    }
  };

  const handleAppleSignIn = async () => {
    if (!auth) return;
    setAuthError(null);
    const provider = new OAuthProvider("apple.com");
    try {
      await signInWithPopup(auth, provider);
      // Log Analytics event
      if (analytics) {
        logEvent(analytics, "login", { method: "apple" });
      }
      // onAuthStateChanged will handle the state updates
    } catch (error: unknown) {
      console.error("Error during Apple sign-in:", error);
      setAuthError(error instanceof Error ? error.message : "An unknown error occurred");
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      // Log Analytics event
      if (analytics) {
        logEvent(analytics, "logout");
      }
      // onAuthStateChanged will clear user data and switch to local mode
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return {
    auth,
    db,
    analytics,
    userId,
    user,
    userDisplayName,
    userEmail,
    userPhotoURL,
    appId,
    storageMode,
    authError,
    envProvidedAuth,
    handleGoogleSignIn,
    handleAppleSignIn,
    handleSignOut,
  };
}
