import { useState, useEffect } from "react";
import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  signInWithCustomToken,
  onAuthStateChanged,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth";
import { getFirestore, setLogLevel, type Firestore } from "firebase/firestore";

interface UseFirebaseReturn {
  auth: Auth | null;
  db: Firestore | null;
  userId: string | null;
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
  const [userId, setUserId] = useState<string | null>(null);
  const [appId, setAppId] = useState<string>("default-app-id");
  const [storageMode, setStorageMode] = useState<"loading" | "local" | "firestore">("loading");
  const [authError, setAuthError] = useState<string | null>(null);
  const [envProvidedAuth, setEnvProvidedAuth] = useState<boolean>(false);

  // --- Firebase Initialization Effect ---
  useEffect(() => {
    // Declaring these variables in the scope for Firebase
    const globalFirebaseConfig = (window as unknown as { __firebase_config?: string }).__firebase_config;
    const globalAppId = (window as unknown as { __app_id?: string }).__app_id;
    const globalToken = (window as unknown as { __initial_auth_token?: string }).__initial_auth_token;

    const initFirebase = async () => {
      const localAppId = typeof globalAppId !== "undefined" ? globalAppId : null;

      if (!localAppId || typeof globalFirebaseConfig === "undefined") {
        console.log("Firebase config not found. Falling back to Guest Mode (LocalStorage).");
        setStorageMode("local");
        onUserStateChange?.(null, "local");
        return;
      }

      try {
        setAppId(localAppId);
        const firebaseConfig = JSON.parse(globalFirebaseConfig);
        const app: FirebaseApp = initializeApp(firebaseConfig);
        const authInstance: Auth = getAuth(app);
        const dbInstance: Firestore = getFirestore(app);
        setLogLevel("debug");
        setAuth(authInstance);
        setDb(dbInstance);

        // Check for environment-provided token first
        if (typeof globalToken !== "undefined") {
          console.log("Attempting sign-in with custom token...");
          setEnvProvidedAuth(true); // Hide manual sign-in buttons
          try {
            await signInWithCustomToken(authInstance, globalToken);
          } catch (tokenError) {
            console.error("Custom token sign-in failed:", tokenError);
            // Fallback to allowing manual sign-in
            setEnvProvidedAuth(false);
          }
        }

        onAuthStateChanged(authInstance, async (user) => {
          if (user) {
            console.log("Firebase user signed in:", user.uid);
            setUserId(user.uid);
            setStorageMode("firestore");
            onUserStateChange?.(user.uid, "firestore");
          } else {
            console.log("No user signed in. App in Guest Mode.");
            setUserId(null);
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
      // onAuthStateChanged will clear user data and switch to local mode
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return {
    auth,
    db,
    userId,
    appId,
    storageMode,
    authError,
    envProvidedAuth,
    handleGoogleSignIn,
    handleAppleSignIn,
    handleSignOut,
  };
}
