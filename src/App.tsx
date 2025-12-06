import React, { useState, useMemo, useEffect, useRef } from "react";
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
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  addDoc,
  setLogLevel,
  type Firestore,
} from "firebase/firestore";
import type { StatusName, FareName, StatusLevel, YearData, Trip, TripWithCalculations, Totals } from "@/types";
import { STATUS_LEVELS, FARE_MULTIPLIERS, STATUS_OPTIONS, FARE_OPTIONS } from "@/constants";
import { calculateTripEarnings, formatNumber } from "@/utils";
import { CurrentStatusForm, YearToggle, Trips } from "@/components";
import { PlaneIcon, AppleIcon, GoogleIcon, AlertTriangleIcon, XIcon } from "@/icons";

const DEFAULT_YEAR_DATA: YearData = {
  startingStatus: "None",
  startingSqc: 0,
  startingAeroplanPoints: 0,
  hasPremiumCard: false,
};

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
    const globalFirebaseConfig = (window as unknown as { __firebase_config?: string }).__firebase_config;
    const globalAppId = (window as unknown as { __app_id?: string }).__app_id;
    const globalToken = (window as unknown as { __initial_auth_token?: string }).__initial_auth_token;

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
          const firestoreTrips = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Trip);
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
    const headStartBonus =
      yearDataCurrent.hasPremiumCard && earnedStatus ? Math.floor(totalsCurrent.totalProjectedSqc * 0.1) : 0;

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
  const currentYearData: YearData & { appliedHeadStartBonus?: number } =
    selectedYear === currentYear ? yearDataCurrent : yearDataNext;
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
              const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
                trip.baseFare,
                trip.fareType,
                newNextYearStatus
              );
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
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id, ...tripDataToUpdate } = tripWithYear;
          await updateDoc(tripRef, tripDataToUpdate);
        } else {
          // For new trips, add to firestore. onSnapshot will update state.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
              {!userId && (
                <span className="text-xs bg-yellow-100 text-yellow-800 font-medium px-2 py-0.5 rounded-full">
                  Guest Mode
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* --- Sign-In Bar --- */}
      {!userId && !envProvidedAuth && storageMode === "local" && (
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
            <Trips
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
      {confirmingDelete && (
        <ConfirmDeleteModal onCancel={() => setConfirmingDelete(null)} onConfirm={handleDeleteTrip} />
      )}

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
      {infoTrip && (
        <InfoModal trip={infoTrip} startingStatus={currentYearData.startingStatus} onClose={() => setInfoTrip(null)} />
      )}

      <footer className="text-center text-sm text-gray-500 py-8 mt-8">
        Built to track the 2026+ Aeroplan SQC program. Not affiliated with Air Canada.
      </footer>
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
function CurrentStatusHeader({
  sqc,
  points,
  statusName,
  onUpdateStatusClick,
  selectedYear,
  currentYear,
  appliedHeadStartBonus,
}: CurrentStatusHeaderProps) {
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
    <div
      className="fixed inset-0 z-10 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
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
          {isEnvAuth && (
            <p className="text-sm text-gray-500 mt-4 text-center">You are signed in through your environment.</p>
          )}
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
      <YearToggle
        currentYear={currentYear}
        nextYear={nextYear}
        selectedYear={selectedYear}
        onSelectYear={onSelectYear}
      />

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
            <div
              className="bg-red-600 h-4 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressToNextStatus}%` }}
            ></div>
          </div>
          <div className="text-right text-sm text-gray-600 mt-1">{Math.round(progressToNextStatus)}%</div>
        </div>
      )}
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
    <div
      className="fixed inset-0 z-10 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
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
              <p className="text-xs text-gray-500 mt-1">
                Base fare + carrier surcharges. Used to calculate SQC and Points.
              </p>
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
              <AlertTriangleIcon />
            </div>
            <div className="ml-4 text-left">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Delete Trip</h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete this trip? This action cannot be undone.
                </p>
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
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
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
            {trip.fareType} on{" "}
            {new Date(trip.travelDate).toLocaleDateString("en-US", {
              timeZone: "UTC",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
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
