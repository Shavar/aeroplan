import React, { useState, useMemo, useEffect, useRef } from "react";
import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, collection, addDoc, setLogLevel, type Firestore } from "firebase/firestore";

// --- Type Definitions ---
type StatusName = "None" | "Aeroplan 25K" | "Aeroplan 35K" | "Aeroplan 50K" | "Aeroplan 75K" | "Super Elite";
type FareName = "Economy Basic" | "Economy Standard" | "Economy Flex" | "Economy Comfort" | "Economy Latitude" | "Premium Economy" | "Business Class";

interface StatusLevel {
  name: StatusName;
  sqc: number;
  pointsMultiplier: number;
  next: StatusName;
}

// Type for the STATUS_LEVELS constant
const STATUS_LEVELS: Record<StatusName, StatusLevel> = {
  None: { name: "None", sqc: 0, pointsMultiplier: 1, next: "Aeroplan 25K" },
  "Aeroplan 25K": { name: "Aeroplan 25K", sqc: 25000, pointsMultiplier: 2, next: "Aeroplan 35K" },
  "Aeroplan 35K": { name: "Aeroplan 35K", sqc: 35000, pointsMultiplier: 3, next: "Aeroplan 50K" },
  "Aeroplan 50K": { name: "Aeroplan 50K", sqc: 50000, pointsMultiplier: 4, next: "Aeroplan 75K" },
  "Aeroplan 75K": { name: "Aeroplan 75K", sqc: 75000, pointsMultiplier: 5, next: "Super Elite" },
  "Super Elite": { name: "Super Elite", sqc: 125000, pointsMultiplier: 6, next: "Super Elite" },
};

// Type for the FARE_MULTIPLIERS constant
const FARE_MULTIPLIERS: Record<FareName, number> = {
  "Economy Basic": 0,
  "Economy Standard": 2,
  "Economy Flex": 4,
  "Economy Comfort": 4,
  "Economy Latitude": 4,
  "Premium Economy": 4,
  "Business Class": 4,
};

const STATUS_OPTIONS: StatusName[] = Object.keys(STATUS_LEVELS) as StatusName[];
const FARE_OPTIONS: FareName[] = Object.keys(FARE_MULTIPLIERS) as FareName[];

interface YearData {
  startingStatus: StatusName;
  startingSqc: number;
  startingAeroplanPoints: number;
  hasPremiumCard: boolean;
  appliedHeadStartBonus?: number; // This is added in yearDataNext, so make optional
}

const DEFAULT_YEAR_DATA: YearData = {
  startingStatus: "None",
  startingSqc: 0,
  startingAeroplanPoints: 0,
  hasPremiumCard: false,
};

interface TripFormData {
  destination: string;
  travelDate: string;
  fareType: FareName;
  baseFare: number;
}

interface CalculatedTripFields {
  calculatedSqc: number;
  calculatedPoints: number;
}

interface Trip extends TripFormData, CalculatedTripFields {
  id: string;
  year: number;
}

// Type for the object passed from TripModal to onSave
interface TripWithCalculations extends TripFormData, CalculatedTripFields {
  id?: string;
}

// Type for the totals objects
interface Totals {
  totalProjectedSqc: number;
  totalProjectedPoints: number;
  achievedStatusName: StatusName;
  achievedStatusInfo: StatusLevel;
  nextStatusInfo: StatusLevel;
  progressToNextStatus: number;
}

// --- Helper Functions ---

/**
 * Calculates the SQC and Aeroplan points earned for a single trip.
 * @param {number} baseFare - The "Air transportation charges".
 * @param {string} fareType - The selected fare type (e.g., 'Economy Standard').
 * @param {string} currentStatus - The user's *starting* status for the year.
 * @returns {{calculatedSqc: number, calculatedPoints: number}}
 */
const calculateTripEarnings = (baseFare: number, fareType: FareName, currentStatus: StatusName): CalculatedTripFields => {
  const sqcMultiplier = FARE_MULTIPLIERS[fareType] || 0;
  const pointsMultiplier = STATUS_LEVELS[currentStatus]?.pointsMultiplier || 1;

  const calculatedSqc = baseFare * sqcMultiplier;
  // Aeroplan points are earned on all fares, including Basic, based on status multiplier
  const calculatedPoints = baseFare * pointsMultiplier;

  return { calculatedSqc, calculatedPoints };
};

/**
 * Formats a number with commas.
 * @param {number} value - The number to format.
 * @returns {string} A comma-separated string.
 */
const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("en-US").format(value);
};

// --- Icon Components (using inline SVG for simplicity) ---

const PlaneIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4.5 21 3c-1.5-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 5.2 5.2c.4.4 1 .5 1.3.3l.5-.3c.4-.3.6-.7.5-1.2z" />
  </svg>
);

const EditIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const TrashIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

const PlusIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

const XIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const AlertTriangleIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const CogIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.11-.19-.38-.25-.59-.1l-2.4 1c-.46-.35-.98-.64-1.54-.86L14.05 2.5c-.04-.23-.25-.4-.49-.4h-3.84c-.24 0-.45.17-.49.4L8.78 4.64c-.56.22-1.08.5-1.54.86l-2.4-1c-.21-.15-.48-.09-.59.1L2.33 7.9c-.11.19-.06.46.12.61l2.03 1.58c-.04.3-.06.61-.06.94s.02.64.06.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.11.19.38.25.59.1l2.4-1c.46.35.98.64 1.54.86L9.95 21.5c.04.23.25.4.49.4h3.84c.24 0 .45-.17.49-.4l.54-2.64c.56-.22 1.08-.5 1.54-.86l2.4 1c.21.15.48-.09.59-.1l1.92-3.32c.11-.19.06.46-.12-.61l-2.03-1.58z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const InfoIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="16" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12.01" y2="8" />
  </svg>
);

const GoogleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M17.64 9.20455C17.64 8.56818 17.58 7.95 17.475 7.36364H9V10.8409H13.8409C13.6364 12.0455 13.0091 13.05 11.9727 13.7273V15.8182H14.7C16.4864 14.1364 17.64 11.8864 17.64 9.20455Z"
      fill="#4285F4"
    />
    <path
      d="M9 18C11.4318 18 13.4727 17.1818 14.7 15.8182L11.9727 13.7273C11.1545 14.2818 10.1636 14.6364 9 14.6364C6.9 14.6364 5.11364 13.2273 4.4 11.3636H1.52727V13.4545C2.78182 16.0909 5.64545 18 9 18Z"
      fill="#34A853"
    />
    <path
      d="M4.4 11.3636C4.18182 10.7273 4.06364 10.0455 4.06364 9.34091C4.06364 8.63636 4.18182 7.95455 4.4 7.31818V5.22727H1.52727C0.536364 7.14545 0 9.77273 0 12.5C0 15.2273 0.536364 17.8545 1.52727 19.7727L4.4 17.6818C4.18182 17.0455 4.06364 16.3636 4.06364 15.6591C4.06364 14.9545 4.18182 14.2727 4.4 13.6364V11.3636Z"
      fill="#FBBC05"
    />
    <path
      d="M9 3.36364C10.2545 3.36364 11.3364 3.81818 12.2182 4.65909L14.7545 2.12273C13.4727 0.868182 11.4318 0 9 0C5.64545 0 2.78182 1.90909 1.52727 4.54545L4.4 6.63636C5.11364 4.77273 6.9 3.36364 9 3.36364Z"
      fill="#EA4335"
    />
  </svg>
);

const AppleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M14.605 11.16C14.66 10.01 15.12 8.95 15.86 8.2C15.13 7.42 14.07 7.03 12.9 7.06C11.74 7.03 10.63 7.5 9.92 8.28C9.22 9.04 8.79 10.14 8.84 11.28C8.86 12.45 9.36 13.56 10.1 14.28C10.82 14.98 11.83 15.34 12.99 15.3C13.09 15.3 13.19 15.3 13.29 15.29C14.39 15.21 15.3 14.69 15.88 13.82C15.22 13.39 14.7 12.72 14.605 11.16V11.16ZM12.3 5.48C12.98 4.7 13.43 3.63 13.28 2.5C12.11 2.59 10.99 3.19 10.3 4.02C9.62 4.79 9.1 5.86 9.28 6.96C10.45 6.9 11.57 6.3 12.3 5.48Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * NEW: A simple reusable toggle switch component.
 */
interface ToggleSwitchProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

function ToggleSwitch({ label, checked, onChange, disabled = false }: ToggleSwitchProps) {
  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <label className="flex items-center justify-between cursor-pointer">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={handleToggle}
        disabled={disabled}
        className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 ${
          checked ? "bg-red-600" : "bg-gray-200"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${checked ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </label>
  );
}

// --- Main Components ---

/**
 * Main application component.
 */
export default function App() {
  // --- Dynamic Year Setup ---
  const currentYear = useMemo<number>(() => new Date().getFullYear(), []); // e.g., 2025
  const nextYear = currentYear + 1; // e.g., 2026

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  // --- Firebase & Storage State ---
  const [auth, setAuth] = useState<Auth | null>(null);
  const [db, setDb] = useState<Firestore | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [appId, setAppId] = useState<string>("default-app-id");
  const [storageMode, setStorageMode] = useState<"loading" | "local" | "firestore">("loading");
  const [authError, setAuthError] = useState<string | null>(null);
  const [envProvidedAuth, setEnvProvidedAuth] = useState<boolean>(false);

  // --- App Data State ---
  // Store starting data ONLY for the base year (currentYear)
  const [yearDataCurrent, setYearDataCurrent] = useState<YearData>({ ...DEFAULT_YEAR_DATA });
  // Store all trips in a single array
  const [trips, setTrips] = useState<Trip[]>([]);

  // --- UI State ---
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null); // Stores trip ID
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false); // New state for settings
  const [infoTrip, setInfoTrip] = useState<Trip | null>(null); // New state for info modal

  // --- Firebase Initialization Effect ---
  useEffect(() => {
    // Declaring these variables in the scope for Firebase
    const globalFirebaseConfig = (window as any).__firebase_config;
    const globalAppId = (window as any).__app_id;
    const globalToken = (window as any).__initial_auth_token;

    const initFirebase = async () => {
      const localAppId = typeof globalAppId !== "undefined" ? globalAppId : null;

      if (!localAppId || typeof globalFirebaseConfig === "undefined") {
        console.log("Firebase config not found. Falling back to Guest Mode (LocalStorage).");
        setStorageMode("local");
        return;
      }

      try {
        setAppId(localAppId);
        const firebaseConfig = JSON.parse(globalFirebaseConfig);
        const app: FirebaseApp = initializeApp(firebaseConfig);
        const authInstance: Auth = getAuth(app);
        const dbInstance: Firestore = getFirestore(app);
        setLogLevel("Debug");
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
          } else {
            console.log("No user signed in. App in Guest Mode.");
            setUserId(null);
            setStorageMode("local");
            // Clear any previous user's state
            setTrips([]);
            setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
          }
        });
      } catch (error) {
        console.error("Firebase init failed, falling back to local storage:", error);
        setStorageMode("local");
      }
    };
    initFirebase();
  }, []);

  // --- Data Loading Effect ---
  useEffect(() => {
    // 1. Load from LocalStorage
    if (storageMode === "local") {
      console.log("Loading data from LocalStorage...");
      const localData = localStorage.getItem(`aeroplanData_${currentYear}`);
      if (localData) {
        setYearDataCurrent(JSON.parse(localData) as YearData);
      } else {
        setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
      }
      const localTrips = localStorage.getItem("aeroplanTrips");
      if (localTrips) {
        setTrips(JSON.parse(localTrips) as Trip[]);
      } else {
        setTrips([]);
      }
    }

    // 2. Load from Firestore
    if (storageMode === "firestore" && userId && db) {
      console.log(`Loading data from Firestore for user ${userId}...`);

      // Load yearDataCurrent
      const yearDataRef = doc(db, "artifacts", appId, "users", userId, "aeroplanData", String(currentYear));
      getDoc(yearDataRef)
        .then((docSnap) => {
          if (docSnap.exists()) {
            setYearDataCurrent(docSnap.data() as YearData);
          } else {
            setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
          }
        })
        .catch((error) => console.error("Error loading year data:", error));

      // Load trips (real-time)
      const tripsColRef = collection(db, "artifacts", appId, "users", userId, "trips");
      const unsubscribe = onSnapshot(
        tripsColRef,
        (snapshot) => {
          const firestoreTrips = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id } as Trip));
          setTrips(firestoreTrips);
        },
        (error) => {
          console.error("Error with trip snapshot:", error);
        }
      );

      return () => unsubscribe(); // Cleanup snapshot listener
    }
  }, [storageMode, userId, db, appId, currentYear]);

  // --- Derived State (Year-Specific Calculations) ---

  // Filter trips for each year
  const tripsForCurrentYear = useMemo<Trip[]>(() => {
    return trips.filter((t) => t.year === currentYear);
  }, [trips, currentYear]);

  const tripsForNextYear = useMemo<Trip[]>(() => {
    return trips.filter((t) => t.year === nextYear);
  }, [trips, nextYear]);

  // --- Current Year Calculations ---
  const totalsCurrent = useMemo<Totals>(() => {
    const tripsSqc = tripsForCurrentYear.reduce((sum, trip) => sum + (trip.calculatedSqc || 0), 0);
    const totalProjectedSqc = (Number(yearDataCurrent.startingSqc) || 0) + tripsSqc;

    const tripsPoints = tripsForCurrentYear.reduce((sum, trip) => sum + (trip.calculatedPoints || 0), 0);
    const totalProjectedPoints = (Number(yearDataCurrent.startingAeroplanPoints) || 0) + tripsPoints;

    let achievedStatusName: StatusName = "None";
    for (const statusName of STATUS_OPTIONS) {
      if (totalProjectedSqc >= STATUS_LEVELS[statusName].sqc) {
        achievedStatusName = statusName;
      } else {
        break;
      }
    }

    // --- UPDATED Progress Bar Logic ---
    // 1. Get info based on the STARTING status
    const achievedStatusInfo = STATUS_LEVELS[achievedStatusName];
    const nextStatusInfo = STATUS_LEVELS[achievedStatusInfo.next];

    let progressToNextStatus = 0;
    if (achievedStatusName === "Super Elite") {
      progressToNextStatus = 100;
    } else {
      const currentLevelSqc = achievedStatusInfo.sqc;
      const nextLevelSqc = nextStatusInfo.sqc;
      const sqcNeededForThisTier = nextLevelSqc - currentLevelSqc;
      const sqcEarnedInThisTier = totalProjectedSqc - currentLevelSqc;
      if (sqcNeededForThisTier > 0) {
        progressToNextStatus = Math.max(0, Math.min(100, (sqcEarnedInThisTier / sqcNeededForThisTier) * 100));
      } else {
        progressToNextStatus = 100;
      }
    }

    // --- Original variables needed for other parts of UI ---

    return {
      totalProjectedSqc,
      totalProjectedPoints,
      achievedStatusName,
      achievedStatusInfo,
      nextStatusInfo: nextStatusInfo, // <-- PASS THE CORRECT ONE
      progressToNextStatus,
    };
  }, [yearDataCurrent, tripsForCurrentYear]);

  // --- Next Year Calculations (Derived from Current Year) ---
  const yearDataNext = useMemo<YearData & { appliedHeadStartBonus: number }>(() => {
    // Calculate the Head Start Bonus
    // NEW RULE: Bonus only applies if user has premium card AND earned a status (not 'None')
    const earnedStatus = totalsCurrent.achievedStatusName !== "None";
    const headStartBonus = yearDataCurrent.hasPremiumCard && earnedStatus ? Math.floor(totalsCurrent.totalProjectedSqc * 0.1) : 0;

    // Next year's starting data is current year's final data
    return {
      startingStatus: totalsCurrent.achievedStatusName,
      startingSqc: 0 + headStartBonus, // SQC resets + bonus
      startingAeroplanPoints: totalsCurrent.totalProjectedPoints, // Points roll over
      hasPremiumCard: yearDataCurrent.hasPremiumCard, // Default next year's card status to current
      appliedHeadStartBonus: headStartBonus, // <-- Pass the bonus amount
    };
  }, [totalsCurrent, yearDataCurrent.hasPremiumCard]); // Dependencies are correct

  const totalsNext = useMemo<Totals>(() => {
    const tripsSqc = tripsForNextYear.reduce((sum, trip) => sum + (trip.calculatedSqc || 0), 0);
    const totalProjectedSqc = (Number(yearDataNext.startingSqc) || 0) + tripsSqc;

    const tripsPoints = tripsForNextYear.reduce((sum, trip) => sum + (trip.calculatedPoints || 0), 0);
    const totalProjectedPoints = (Number(yearDataNext.startingAeroplanPoints) || 0) + tripsPoints;

    let achievedStatusName: StatusName = "None";
    for (const statusName of STATUS_OPTIONS) {
      if (totalProjectedSqc >= STATUS_LEVELS[statusName].sqc) {
        achievedStatusName = statusName;
      } else {
        break;
      }
    }

    // --- UPDATED Progress Bar Logic ---
    // 1. Get info based on the STARTING status for *next year*
    const achievedStatusInfo = STATUS_LEVELS[achievedStatusName];
    const nextStatusInfo = STATUS_LEVELS[achievedStatusInfo.next]; // This is the target

    let progressToNextStatus = 0;
    if (achievedStatusName === "Super Elite") {
      progressToNextStatus = 100;
    } else {
      const currentLevelSqc = achievedStatusInfo.sqc;
      const nextLevelSqc = nextStatusInfo.sqc;

      const sqcNeededForThisTier = nextLevelSqc - currentLevelSqc;
      const sqcEarnedInThisTier = totalProjectedSqc - currentLevelSqc; // totalProjectedSqc for *next year*

      if (sqcNeededForThisTier > 0) {
        progressToNextStatus = Math.max(0, Math.min(100, (sqcEarnedInThisTier / sqcNeededForThisTier) * 100));
      } else {
        progressToNextStatus = 100;
      }
    }

    // --- Original variables needed for other parts of UI ---

    return {
      totalProjectedSqc,
      totalProjectedPoints,
      achievedStatusName,
      achievedStatusInfo,
      nextStatusInfo: nextStatusInfo, // <-- PASS THE CORRECT ONE
      progressToNextStatus,
    };
  }, [yearDataNext, tripsForNextYear]);

  // --- State for current view ---
  const currentYearData: YearData & { appliedHeadStartBonus?: number } = selectedYear === currentYear ? yearDataCurrent : yearDataNext;
  const currentTotals: Totals = selectedYear === currentYear ? totalsCurrent : totalsNext;
  const currentTrips: Trip[] = selectedYear === currentYear ? tripsForCurrentYear : tripsForNextYear;

  const sortedTripsForYear = useMemo<Trip[]>(() => {
    return [...currentTrips].sort((a, b) => new Date(a.travelDate).getTime() - new Date(b.travelDate).getTime());
  }, [currentTrips]);

  // --- NEW: Effect to recalculate next year's trips when status rolls over ---
  const prevNextYearStatusRef = useRef<StatusName>(yearDataNext.startingStatus);

  useEffect(() => {
    const newNextYearStatus = yearDataNext.startingStatus;
    const oldNextYearStatus = prevNextYearStatusRef.current;

    // Check if the derived status has actually changed
    if (newNextYearStatus !== oldNextYearStatus) {
      console.log(`Recalculating ${nextYear} trips due to status change: ${oldNextYearStatus} -> ${newNextYearStatus}`);

      // This logic will be async, so let's wrap it.
      const recalculateNextYearTrips = async () => {
        const tripsToRecalculate = trips.filter((t) => t.year === nextYear);

        if (tripsToRecalculate.length === 0) {
          console.log("No trips to recalculate for next year.");
          return;
        }

        if (storageMode === "local") {
          const newTrips = trips.map((trip) => {
            if (trip.year === nextYear) {
              const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
                trip.baseFare,
                trip.fareType,
                newNextYearStatus // Use the NEW status
              );
              return { ...trip, calculatedSqc, calculatedPoints };
            }
            return trip;
          });
          setTrips(newTrips);
          localStorage.setItem("aeroplanTrips", JSON.stringify(newTrips));
          console.log(`Recalculated ${tripsToRecalculate.length} trips in LocalStorage.`);
        } else if (storageMode === "firestore" && userId && db) {
          // For Firestore, we just update the docs.
          // onSnapshot will handle the 'setTrips' call.
          try {
            for (const trip of tripsToRecalculate) {
              const { calculatedSqc, calculatedPoints } = calculateTripEarnings(trip.baseFare, trip.fareType, newNextYearStatus);
              const tripRef = doc(db, "artifacts", appId, "users", userId, "trips", trip.id);
              await updateDoc(tripRef, {
                calculatedSqc: calculatedSqc,
                calculatedPoints: calculatedPoints,
              });
            }
            console.log(`Updated ${tripsToRecalculate.length} trips in Firestore. onSnapshot will refresh UI.`);
          } catch (error) {
            console.error("Error recalculating next year trips in Firestore:", error);
          }
        }
      };

      recalculateNextYearTrips();

      // Update the ref to the new status
      prevNextYearStatusRef.current = newNextYearStatus;
    }
    // We add 'trips' as a dependency so that 'tripsToRecalculate' is always fresh
  }, [yearDataNext.startingStatus, nextYear, storageMode, userId, db, appId, trips]);

  // --- Event Handlers (CRUD) ---

  const handleSelectYear = (year: number) => {
    setSelectedYear(year);
  };

  /**
   * Saves changes to the starting data for the current year.
   * UPDATED: Now recalculates points for all trips if status changes.
   */
  const handleStartingDataChange = async (newData: YearData) => {
    const oldStatus = yearDataCurrent.startingStatus;
    const newStatus = newData.startingStatus;
    const statusChanged = oldStatus !== newStatus;

    // 1. Update React state immediately for snappy UI
    setYearDataCurrent(newData);

    if (storageMode === "local") {
      // --- LocalStorage Logic ---
      localStorage.setItem(`aeroplanData_${currentYear}`, JSON.stringify(newData));

      if (statusChanged) {
        console.log(`Status changed. Recalculating points for ${currentYear} (LocalStorage)...`);
        const newTrips = trips.map((trip) => {
          if (trip.year === currentYear) {
            const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
              trip.baseFare,
              trip.fareType,
              newStatus // Use the NEW status
            );
            return { ...trip, calculatedSqc, calculatedPoints };
          }
          return trip;
        });

        // Update trips state and persist to local storage
        setTrips(newTrips);
        localStorage.setItem("aeroplanTrips", JSON.stringify(newTrips));
      }
    } else if (storageMode === "firestore" && userId && db) {
      // --- Firestore Logic ---
      try {
        // Save the new year data
        const yearDataRef = doc(db, "artifacts", appId, "users", userId, "aeroplanData", String(currentYear));
        await setDoc(yearDataRef, newData, { merge: true });

        if (statusChanged) {
          console.log(`Status changed. Recalculating points for ${currentYear} (Firestore)...`);

          // Get *current* trips for this year from state
          const tripsForCurrentYear = trips.filter((t) => t.year === currentYear);

          // Update all trip documents.
          // onSnapshot will handle updating the React 'trips' state automatically.
          for (const trip of tripsForCurrentYear) {
            const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
              trip.baseFare,
              trip.fareType,
              newStatus // Use the NEW status
            );

            const tripRef = doc(db, "artifacts", appId, "users", userId, "trips", trip.id);
            await updateDoc(tripRef, {
              calculatedSqc: calculatedSqc,
              calculatedPoints: calculatedPoints,
            });
          }
          console.log(`Updated ${tripsForCurrentYear.length} trips in Firestore. onSnapshot will refresh UI.`);
        }
      } catch (error) {
        console.error("Error saving starting data and recalculating trips:", error);
      }
    }
  };

  const handleOpenModal = (trip: Trip | null = null) => {
    setEditingTrip(trip);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setEditingTrip(null);
    setIsModalOpen(false);
  };

  // New Handlers for Settings Modal
  const handleOpenSettingsModal = () => {
    setIsSettingsModalOpen(true);
  };

  const handleCloseSettingsModal = () => {
    setIsSettingsModalOpen(false);
  };

  // --- NEW Auth Handlers ---
  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      // onAuthStateChanged will handle the state updates
    } catch (error: any) {
      console.error("Error during Google sign-in:", error);
      setAuthError(error.message);
    }
  };

  const handleAppleSignIn = async () => {
    if (!auth) return;
    setAuthError(null);
    const provider = new OAuthProvider("apple.com");
    try {
      await signInWithPopup(auth, provider);
      // onAuthStateChanged will handle the state updates
    } catch (error: any) {
      console.error("Error during Apple sign-in:", error);
      setAuthError(error.message);
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      // onAuthStateChanged will clear user data and switch to local mode
      handleCloseSettingsModal(); // Close settings after sign out
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  /**
   * Saves a new trip or updates an existing trip.
   */
  const handleSaveTrip = async (trip: TripWithCalculations) => {
    const tripWithYear: Trip = {
      ...trip,
      id: trip.id || Date.now().toString(), // Use existing id or create one for local
      year: selectedYear,
    };

    // Close modal first for snappy UI
    handleCloseModal();

    if (storageMode === "local") {
      let allTrips = JSON.parse(localStorage.getItem("aeroplanTrips") || "[]") as Trip[];
      if (editingTrip) {
        allTrips = allTrips.map((t) => (t.id === editingTrip.id ? tripWithYear : t));
      } else {
        allTrips.push(tripWithYear);
      }
      localStorage.setItem("aeroplanTrips", JSON.stringify(allTrips));
      setTrips(allTrips); // Manually update state for local
    } else if (storageMode === "firestore" && userId && db) {
      try {
        if (editingTrip) {
          const tripRef = doc(db, "artifacts", appId, "users", userId, "trips", editingTrip.id);
          await updateDoc(tripRef, tripWithYear);
        } else {
          // For new trips, add to firestore. onSnapshot will update state.
          const { id, ...dataToAdd } = tripWithYear; // Remove id for addDoc
          const tripsColRef = collection(db, "artifacts", appId, "users", userId, "trips");
          await addDoc(tripsColRef, dataToAdd);
        }
      } catch (error) {
        console.error("Error saving trip:", error);
      }
    }
  };

  /**
   * Deletes a trip.
   */
  const handleDeleteTrip = async () => {
    const tripIdToDelete = confirmingDelete;
    setConfirmingDelete(null); // Close modal

    if (!tripIdToDelete) return;

    if (storageMode === "local") {
      let allTrips = JSON.parse(localStorage.getItem("aeroplanTrips") || "[]") as Trip[];
      allTrips = allTrips.filter((t) => t.id !== tripIdToDelete);
      localStorage.setItem("aeroplanTrips", JSON.stringify(allTrips));
      setTrips(allTrips); // Manually update state
    } else if (storageMode === "firestore" && userId && db) {
      try {
        const tripRef = doc(db, "artifacts", appId, "users", userId, "trips", tripIdToDelete);
        await deleteDoc(tripRef);
        // onSnapshot will update state
      } catch (error) {
        console.error("Error deleting trip:", error);
      }
    }
  };

  // --- Render Loading State ---
  if (storageMode === "loading") {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <PlaneIcon />
          <h2 className="mt-4 text-xl font-semibold text-gray-700">Connecting...</h2>
        </div>
      </div>
    );
  }

  // --- Render Main App ---
  return (
    <div className="min-h-screen bg-gray-100 font-sans text-gray-800">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto max-w-5xl px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-red-600">
              <PlaneIcon />
            </span>
            <h1 className="text-2xl font-bold text-gray-900">Aeroplan SQC Planner</h1>
          </div>
          <div className="text-center sm:text-right">
            <h2 className="text-2xl font-bold text-gray-900">Planning for {selectedYear}</h2>
            <div className="flex items-center justify-center sm:justify-end gap-3 mt-1">
              {!userId && <span className="text-xs bg-yellow-100 text-yellow-800 font-medium px-2 py-0.5 rounded-full">Guest Mode</span>}
            </div>
          </div>
        </div>
      </header>

      {/* --- Sign-In Bar --- */}
      {!userId && !envProvidedAuth && storageMode !== "loading" && (
        <div className="bg-gray-800 text-white">
          <div className="container mx-auto max-w-5xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-center sm:text-left">Sign in to save your data to the cloud.</p>
            <div className="flex items-center gap-3">
              <button
                onClick={handleGoogleSignIn}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-md shadow-sm hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500"
              >
                <GoogleIcon />
                Sign in with Google
              </button>
              <button
                onClick={handleAppleSignIn}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-black text-white text-sm font-medium rounded-md shadow-sm hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-white"
              >
                <AppleIcon />
                Sign in with Apple
              </button>
            </div>
          </div>
          {authError && <p className="text-center text-red-400 text-xs pb-2">{authError}</p>}
        </div>
      )}

      <main className="container mx-auto max-w-5xl p-4 mt-6">
        {/* --- NEW Current Status Header --- */}
        <CurrentStatusHeader
          statusName={currentYearData.startingStatus}
          sqc={Number(currentYearData.startingSqc) || 0}
          points={Number(currentYearData.startingAeroplanPoints) || 0}
          onUpdateStatusClick={handleOpenSettingsModal}
          selectedYear={selectedYear}
          currentYear={currentYear}
          appliedHeadStartBonus={currentYearData.appliedHeadStartBonus || 0}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {/* --- Left Column: Status & Progress --- */}
          <div className="md:col-span-1 space-y-6">
            <StatusTracker
              // Pass projected totals
              totalProjectedSqc={currentTotals.totalProjectedSqc}
              totalProjectedPoints={currentTotals.totalProjectedPoints}
              achievedStatusName={currentTotals.achievedStatusName}
              // Pass progress bar info
              nextStatusInfo={currentTotals.nextStatusInfo}
              progressToNextStatus={currentTotals.progressToNextStatus}
              // Pass toggle props
              currentYear={currentYear}
              nextYear={nextYear}
              selectedYear={selectedYear}
              onSelectYear={handleSelectYear}
            />
          </div>

          {/* --- Right Column: Trips --- */}
          <div className="md:col-span-2">
            <TripList
              trips={sortedTripsForYear}
              currentSqc={Number(currentYearData.startingSqc) || 0}
              currentAeroplanPoints={Number(currentYearData.startingAeroplanPoints) || 0}
              onAddTrip={() => handleOpenModal(null)}
              onEditTrip={handleOpenModal}
              onDeleteTrip={(id) => setConfirmingDelete(id)}
              onShowInfo={setInfoTrip} // Pass handler
            />
          </div>
        </div>
      </main>

      {/* --- Add/Edit Trip Modal --- */}
      {isModalOpen && (
        <TripModal
          trip={editingTrip}
          currentStatus={currentYearData.startingStatus}
          onClose={handleCloseModal}
          onSave={handleSaveTrip}
          selectedYear={selectedYear}
        />
      )}

      {/* --- Confirm Delete Modal --- */}
      {confirmingDelete && <ConfirmDeleteModal onCancel={() => setConfirmingDelete(null)} onConfirm={handleDeleteTrip} />}

      {/* --- Settings Modal --- */}
      {isSettingsModalOpen && (
        <SettingsModal
          onClose={handleCloseSettingsModal}
          currentYearData={currentYearData}
          onStartingDataChange={handleStartingDataChange}
          selectedYear={selectedYear}
          isEditable={selectedYear === currentYear}
          currentYear={currentYear}
          onSignOut={handleSignOut}
          isLoggedIn={!!userId}
          isEnvAuth={envProvidedAuth}
        />
      )}

      {/* --- NEW Info Modal --- */}
      {infoTrip && <InfoModal trip={infoTrip} startingStatus={currentYearData.startingStatus} onClose={() => setInfoTrip(null)} />}

      <footer className="text-center text-sm text-gray-500 py-8 mt-8">Built to track the 2026+ Aeroplan SQC program. Not affiliated with Air Canada.</footer>
    </div>
  );
}

/**
 * NEW: Header component to show projected totals.
 */
interface CurrentStatusHeaderProps {
  sqc: number;
  points: number;
  statusName: StatusName;
  onUpdateStatusClick: () => void;
  selectedYear: number;
  currentYear: number;
  appliedHeadStartBonus: number;
}
function CurrentStatusHeader({ sqc, points, statusName, onUpdateStatusClick, selectedYear, currentYear, appliedHeadStartBonus }: CurrentStatusHeaderProps) {
  const statusLabel = selectedYear === currentYear ? "Current Status" : "Starting Status";
  const sqcLabel = selectedYear === currentYear ? "Current SQC" : "Starting SQC";
  const pointsLabel = selectedYear === currentYear ? "Current Points" : "Starting Points";
  const showBonusIndicator = selectedYear !== currentYear && appliedHeadStartBonus > 0;

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-4 flex-1">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{statusLabel}</div>
            <div className="text-2xl font-bold text-red-600">{statusName}</div>
          </div>
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600 flex items-center justify-center md:justify-start gap-1.5">
              <span>{sqcLabel}</span>
              {showBonusIndicator && (
                <span
                  className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full"
                  title={`+${formatNumber(appliedHeadStartBonus)} SQC Head Start bonus`}
                >
                  +10%
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(sqc)}</div>
          </div>
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{pointsLabel}</div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(points)}</div>
          </div>
        </div>
        <div className="flex-shrink-0 w-full md:w-auto">
          <button
            onClick={onUpdateStatusClick}
            className="w-full md:w-auto px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-md border border-gray-300 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Update Starting Status
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * NEW Modal component for settings.
 */
interface SettingsModalProps {
  onClose: () => void;
  currentYearData: YearData & { appliedHeadStartBonus?: number };
  onStartingDataChange: (newData: YearData) => void;
  selectedYear: number;
  isEditable: boolean;
  currentYear: number;
  onSignOut: () => void;
  isLoggedIn: boolean;
  isEnvAuth: boolean;
}
function SettingsModal({
  onClose,
  currentYearData,
  onStartingDataChange,
  selectedYear,
  isEditable,
  currentYear,
  onSignOut,
  isLoggedIn,
  isEnvAuth,
}: SettingsModalProps) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold">Settings</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XIcon />
          </button>
        </div>

        {/* Render the existing form inside the modal body */}
        <div className="p-6">
          <CurrentStatusForm
            currentYearData={currentYearData}
            onStartingDataChange={onStartingDataChange}
            selectedYear={selectedYear}
            isEditable={isEditable}
            currentYear={currentYear}
          />

          {/* Sign Out Button */}
          {isLoggedIn && !isEnvAuth && (
            <div className="border-t pt-6 mt-6">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Sign Out
              </button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                You will be signed out and your data will be loaded from this browser's local storage (Guest Mode).
              </p>
            </div>
          )}
          {isEnvAuth && <p className="text-sm text-gray-500 mt-4 text-center">You are signed in through your environment.</p>}
        </div>

        <div className="p-6 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Form for setting current status and SQC for the selected year.
 * This component no longer has its own card wrapper.
 */
interface CurrentStatusFormProps {
  currentYearData: YearData & { appliedHeadStartBonus?: number };
  onStartingDataChange: (newData: YearData) => void;
  selectedYear: number;
  isEditable: boolean;
  currentYear: number;
}
function CurrentStatusForm({ currentYearData, onStartingDataChange, selectedYear, isEditable, currentYear }: CurrentStatusFormProps) {
  const { startingStatus, startingSqc, startingAeroplanPoints, hasPremiumCard, appliedHeadStartBonus } = currentYearData;

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, startingStatus: e.target.value as StatusName });
  };

  const handleSqcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, startingSqc: e.target.valueAsNumber || 0 });
  };

  const handlePointsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, startingAeroplanPoints: e.target.valueAsNumber || 0 });
  };

  const handleCardToggle = (isChecked: boolean) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, hasPremiumCard: isChecked });
  };

  const inputClasses = "w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500";
  const disabledClasses = "bg-gray-100 cursor-not-allowed";
  const showBonusIndicator = !isEditable && appliedHeadStartBonus && appliedHeadStartBonus > 0;

  return (
    <>
      <h2 className="text-lg font-semibold mb-4">Starting Status for {selectedYear}</h2>
      {!isEditable && (
        <p className="text-sm text-yellow-800 bg-yellow-100 p-3 rounded-md mb-4">
          The starting status for {selectedYear} is automatically calculated from your {currentYear} plan.
        </p>
      )}
      <div className="space-y-4">
        <div>
          <label htmlFor="currentStatus" className="block text-sm font-medium text-gray-700 mb-1">
            Starting Status
          </label>
          <select
            id="currentStatus"
            value={startingStatus}
            onChange={handleStatusChange}
            disabled={!isEditable}
            className={`${inputClasses} ${!isEditable ? disabledClasses : ""}`}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">Your starting status determines your Aeroplan points multiplier for {selectedYear}.</p>
        </div>
        <div>
          <label htmlFor="currentSqc" className="block text-sm font-medium text-gray-700 mb-1">
            <span className="flex items-center gap-1.5">
              <span>Starting SQC</span>
              {showBonusIndicator && (
                <span
                  className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full"
                  title={`+${formatNumber(appliedHeadStartBonus)} SQC Head Start bonus`}
                >
                  +10%
                </span>
              )}
            </span>
          </label>
          <input
            type="number"
            id="currentSqc"
            value={startingSqc}
            onChange={handleSqcChange}
            disabled={!isEditable}
            placeholder="e.g., 5000"
            className={`${inputClasses} ${!isEditable ? disabledClasses : ""}`}
          />
        </div>
        <div>
          <label htmlFor="currentAeroplanPoints" className="block text-sm font-medium text-gray-700 mb-1">
            Starting Aeroplan Points
          </label>
          <input
            type="number"
            id="currentAeroplanPoints"
            value={startingAeroplanPoints}
            onChange={handlePointsChange}
            disabled={!isEditable}
            placeholder="e.g., 50000"
            className={`${inputClasses} ${!isEditable ? disabledClasses : ""}`}
          />
        </div>

        {/* --- NEW Toggle Switch --- */}
        <div className="border-t pt-4 mt-4">
          <ToggleSwitch label="Aeroplan Premium Credit Card" checked={hasPremiumCard || false} onChange={handleCardToggle} disabled={!isEditable} />
          <p className="text-xs text-gray-500 mt-2">
            If enabled, and you earn an Elite Status this year, a 10% bonus (based on your total projected SQC) will be added to your Next Year's starting SQC.
          </p>
        </div>
      </div>
    </>
  );
}

/**
 * Component with buttons to toggle between years.
 */
interface YearToggleProps {
  currentYear: number;
  nextYear: number;
  selectedYear: number;
  onSelectYear: (year: number) => void;
}
function YearToggle({ currentYear, nextYear, selectedYear, onSelectYear }: YearToggleProps) {
  const baseClasses = "w-full text-center px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2";
  const activeClasses = "bg-red-600 text-white shadow";
  const inactiveClasses = "bg-white text-gray-700 hover:bg-gray-50";

  return (
    <div className="grid grid-cols-2 gap-0.5 bg-gray-300 rounded-lg overflow-hidden shadow-sm">
      <button
        onClick={() => onSelectYear(currentYear)}
        className={`${baseClasses} rounded-l-lg ${selectedYear === currentYear ? activeClasses : inactiveClasses}`}
      >
        {currentYear} Plan
      </button>
      <button onClick={() => onSelectYear(nextYear)} className={`${baseClasses} rounded-r-lg ${selectedYear === nextYear ? activeClasses : inactiveClasses}`}>
        {nextYear} Plan
      </button>
    </div>
  );
}

/**
 * Displays the projected status and progress bar for the selected year.
 */
interface StatusTrackerProps {
  totalProjectedSqc: number;
  totalProjectedPoints: number;
  achievedStatusName: StatusName;
  nextStatusInfo: StatusLevel;
  progressToNextStatus: number;
  selectedYear: number;
  currentYear: number;
  nextYear: number;
  onSelectYear: (year: number) => void;
}
function StatusTracker({
  totalProjectedSqc,
  totalProjectedPoints,
  achievedStatusName,
  nextStatusInfo,
  progressToNextStatus,
  selectedYear,
  currentYear,
  nextYear,
  onSelectYear,
}: StatusTrackerProps) {
  return (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* Moved YearToggle here */}
      <YearToggle currentYear={currentYear} nextYear={nextYear} selectedYear={selectedYear} onSelectYear={onSelectYear} />

      {/* --- Projected Totals (MOVED BACK) --- */}
      <div className="mt-6 space-y-4">
        <h2 className="text-lg font-semibold">Projected Totals for {selectedYear}</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-sm text-gray-600">Projected SQC</div>
            <div className="text-3xl font-bold text-red-600">{formatNumber(totalProjectedSqc)}</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-gray-600">Projected Points</div>
            <div className="text-3xl font-bold text-gray-900">{formatNumber(totalProjectedPoints)}</div>
          </div>
        </div>

        <div className="text-center text-lg font-semibold text-gray-700">
          Projected Status: <span className="text-red-600">{achievedStatusName}</span>
        </div>
      </div>

      {/* --- Progress Bar --- */}
      {achievedStatusName === "Super Elite" ? (
        <div className="text-center text-lg font-semibold text-green-600 pt-6">Super Elite Achieved!</div>
      ) : (
        <div className="pt-6">
          <h2 className="text-lg font-semibold mb-4">Progress to Next Status</h2>
          <div className="flex justify-between text-sm font-medium text-gray-600 mb-1">
            <span>Progress to {nextStatusInfo.name}</span>
            <span>{formatNumber(nextStatusInfo.sqc)} SQC</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div className="bg-red-600 h-4 rounded-full transition-all duration-500 ease-out" style={{ width: `${progressToNextStatus}%` }}></div>
          </div>
          <div className="text-right text-sm text-gray-600 mt-1">{Math.round(progressToNextStatus)}%</div>
        </div>
      )}
    </div>
  );
}

/**
 * Displays the list of upcoming trips for the selected year.
 */
interface TripListProps {
  trips: Trip[];
  currentSqc: number;
  currentAeroplanPoints: number;
  onAddTrip: () => void;
  onEditTrip: (trip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onShowInfo: (trip: Trip) => void;
}
function TripList({ trips, currentSqc, currentAeroplanPoints, onAddTrip, onEditTrip, onDeleteTrip, onShowInfo }: TripListProps) {
  let cumulativeSqc = currentSqc;
  let cumulativePoints = currentAeroplanPoints;

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Upcoming Trips</h2>
        <button
          onClick={onAddTrip}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          <PlusIcon />
          Add Trip
        </button>
      </div>
      <div className="space-y-4">
        {trips.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No trips added for this year.</p>
        ) : (
          trips.map((trip) => {
            cumulativeSqc += trip.calculatedSqc;
            cumulativePoints += trip.calculatedPoints;
            return (
              <TripItem
                key={trip.id}
                trip={trip}
                cumulativeSqc={cumulativeSqc}
                cumulativePoints={cumulativePoints}
                onEdit={onEditTrip}
                onDelete={onDeleteTrip}
                onShowInfo={onShowInfo} // Pass handler down
              />
            );
          })
        )}
      </div>
    </div>
  );
}

/**
 * Displays a single trip item.
 */
interface TripItemProps {
  trip: Trip;
  cumulativeSqc: number;
  cumulativePoints: number;
  onEdit: (trip: Trip) => void;
  onDelete: (id: string) => void;
  onShowInfo: (trip: Trip) => void;
}
function TripItem({ trip, cumulativeSqc, cumulativePoints, onEdit, onDelete, onShowInfo }: TripItemProps) {
  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div className="flex-1 mb-3 sm:mb-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
              {new Date(trip.travelDate).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" })}
            </span>
            <h3 className="text-lg font-semibold text-gray-900">{trip.destination}</h3>
          </div>
          <p className="text-sm text-gray-600 mt-1">{trip.fareType}</p>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="text-right flex-1 sm:flex-auto">
            <div className="text-lg font-bold text-red-600">+{formatNumber(trip.calculatedSqc)}</div>
            <div className="text-xs text-gray-500">SQC</div>
          </div>
          <div className="text-right flex-1 sm:flex-auto">
            <div className="text-lg font-bold text-gray-800">+{formatNumber(trip.calculatedPoints)}</div>
            <div className="text-xs text-gray-500">Points</div>
          </div>
          <div className="flex gap-1.5">
            <button onClick={() => onShowInfo(trip)} className="p-2 text-gray-500 hover:text-blue-600" aria-label="Show calculation info">
              <InfoIcon />
            </button>
            <button onClick={() => onEdit(trip)} className="p-2 text-gray-500 hover:text-blue-600" aria-label="Edit trip">
              <EditIcon />
            </button>
            <button onClick={() => onDelete(trip.id)} className="p-2 text-gray-500 hover:text-red-600" aria-label="Delete trip">
              <TrashIcon />
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-100 mt-3 pt-3 space-y-1">
        <p className="text-sm text-gray-600 font-medium">As of this trip:</p>
        <p className="text-sm text-gray-800 ml-2">
          - Total SQC: <span className="font-semibold">{formatNumber(cumulativeSqc)}</span>
        </p>
        <p className="text-sm text-gray-800 ml-2">
          - Total Points: <span className="font-semibold">{formatNumber(cumulativePoints)}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Modal form for adding or editing a trip.
 */
interface TripModalProps {
  trip: Trip | null;
  currentStatus: StatusName;
  onClose: () => void;
  onSave: (trip: TripWithCalculations) => void;
  selectedYear: number;
}
interface TripModalState {
  destination: string;
  travelDate: string;
  fareType: FareName;
  baseFare: string | number;
}
function TripModal({ trip, currentStatus, onClose, onSave, selectedYear }: TripModalProps) {
  const getTodayString = () => new Date().toISOString().split("T")[0];

  const getDefaultDate = () => {
    if (trip?.travelDate) {
      return trip.travelDate;
    }
    const today = getTodayString();
    const currentYear = new Date().getFullYear();

    if (selectedYear === currentYear) {
      // If today is in the current year, use it
      return today;
    } else {
      // Otherwise, default to Jan 1st of the selected year
      return `${selectedYear}-01-01`;
    }
  };

  const [formData, setFormData] = useState<TripModalState>({
    destination: trip?.destination || "",
    travelDate: getDefaultDate(),
    fareType: trip?.fareType || FARE_OPTIONS[1], // Default to Standard
    baseFare: trip?.baseFare || "",
  });

  // Set min/max dates for the date picker based on the selected year
  const minDate = `${selectedYear}-01-01`;
  const maxDate = `${selectedYear}-12-31`;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "fareType" ? (value as FareName) : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const baseFareNum = Number(formData.baseFare) || 0;
    const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
      baseFareNum,
      formData.fareType,
      currentStatus // Pass the year's STARTING status
    );

    onSave({
      destination: formData.destination,
      travelDate: formData.travelDate,
      fareType: formData.fareType,
      baseFare: baseFareNum,
      id: trip?.id, // Pass id back if it exists (for editing)
      calculatedSqc: calculatedSqc,
      calculatedPoints: calculatedPoints,
    });
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center p-6 border-b">
            <h2 className="text-xl font-semibold">{trip ? "Edit Trip" : "Add New Trip"}</h2>
            <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <XIcon />
            </button>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label htmlFor="destination" className="block text-sm font-medium text-gray-700 mb-1">
                Destination
              </label>
              <input
                type="text"
                name="destination"
                id="destination"
                value={formData.destination}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
                placeholder="e.g., London (LHR)"
              />
            </div>

            <div>
              <label htmlFor="travelDate" className="block text-sm font-medium text-gray-700 mb-1">
                Travel Date
              </label>
              <input
                type="date"
                name="travelDate"
                id="travelDate"
                value={formData.travelDate}
                onChange={handleChange}
                required
                min={minDate}
                max={maxDate}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                The trip will be added to your <span className="font-semibold">{selectedYear}</span> plan.
              </p>
            </div>

            <div>
              <label htmlFor="fareType" className="block text-sm font-medium text-gray-700 mb-1">
                Fare Type
              </label>
              <select
                name="fareType"
                id="fareType"
                value={formData.fareType}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              >
                {FARE_OPTIONS.map((fare) => (
                  <option key={fare} value={fare}>
                    {fare}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="baseFare" className="block text-sm font-medium text-gray-700 mb-1">
                Air Transportation Charges
              </label>
              <input
                type="number"
                name="baseFare"
                id="baseFare"
                value={formData.baseFare}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
                placeholder="0.00"
              />
              <p className="text-xs text-gray-500 mt-1">Base fare + carrier surcharges. Used to calculate SQC and Points.</p>
            </div>
          </div>

          <div className="p-6 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-md border border-gray-300 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              {trip ? "Save Changes" : "Add Trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * A custom confirmation modal for deleting trips.
 */
interface ConfirmDeleteModalProps {
  onCancel: () => void;
  onConfirm: () => void;
}
function ConfirmDeleteModal({ onCancel, onConfirm }: ConfirmDeleteModalProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
        <div className="p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
              <AlertTriangleIcon className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4 text-left">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Delete Trip</h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500">Are you sure you want to delete this trip? This action cannot be undone.</p>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 rounded-b-lg">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-md border border-gray-300 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * NEW: Modal to show calculation details for a trip.
 */
interface InfoModalProps {
  trip: Trip;
  startingStatus: StatusName;
  onClose: () => void;
}
function InfoModal({ trip, startingStatus, onClose }: InfoModalProps) {
  const sqcMultiplier = FARE_MULTIPLIERS[trip.fareType] || 0;
  const pointsMultiplier = STATUS_LEVELS[startingStatus]?.pointsMultiplier || 1;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold">Trip Calculation</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XIcon />
          </button>
        </div>

        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{trip.destination}</h3>
          <p className="text-sm text-gray-500 mb-4">
            {trip.fareType} on {new Date(trip.travelDate).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" })}
          </p>

          <div className="space-y-4">
            {/* --- SQC Calculation --- */}
            <div>
              <h4 className="text-md font-semibold text-red-600 mb-2">SQC Calculation</h4>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Base Fare:</span>
                <span className="font-medium">${formatNumber(trip.baseFare)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Fare Multiplier ({trip.fareType}):</span>
                <span className="font-medium">x{sqcMultiplier}</span>
              </div>
              <div className="flex justify-between items-center text-lg font-bold text-red-600 border-t pt-2 mt-2">
                <span>Total SQC Earned:</span>
                <span>{formatNumber(trip.calculatedSqc)}</span>
              </div>
            </div>

            {/* --- Aeroplan Points Calculation --- */}
            <div>
              <h4 className="text-md font-semibold text-gray-900 mb-2">Aeroplan Points Calculation</h4>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Base Fare:</span>
                <span className="font-medium">${formatNumber(trip.baseFare)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Status Multiplier ({startingStatus}):</span>
                <span className="font-medium">x{pointsMultiplier}</span>
              </div>
              <div className="flex justify-between items-center text-lg font-bold text-gray-900 border-t pt-2 mt-2">
                <span>Total Points Earned:</span>
                <span>{formatNumber(trip.calculatedPoints)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
