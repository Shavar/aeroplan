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
import type { StatusName, YearData, Trip, TripWithCalculations, Totals } from "@/types";
import { STATUS_LEVELS, STATUS_OPTIONS, DEFAULT_YEAR_DATA } from "@/constants";
import { calculateTripEarnings } from "@/utils";
import { Trips, Header, InfoModal, TripModal, ConfirmDelete, Settings, StatusTracker } from "@/components";
import { PlaneIcon, AppleIcon, GoogleIcon } from "@/icons";

/**
 * Main application component.
 */
const App: React.FC = () => {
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
    let isMounted = true; // Prevent state updates if component unmounts

    const loadData = async () => {
      // 1. Load from LocalStorage
      if (storageMode === "local") {
        console.log("Loading data from LocalStorage...");
        const localData = localStorage.getItem(`aeroplanData_${currentYear}`);
        if (isMounted) {
          if (localData) {
            setYearDataCurrent(JSON.parse(localData) as YearData);
          } else {
            setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
          }
        }
        const localTrips = localStorage.getItem("aeroplanTrips");
        if (isMounted) {
          if (localTrips) {
            setTrips(JSON.parse(localTrips) as Trip[]);
          } else {
            setTrips([]);
          }
        }
      }

      // 2. Load from Firestore
      if (storageMode === "firestore" && userId && db && isMounted) {
        console.log(`Loading data from Firestore for user ${userId}...`);

        // Load yearDataCurrent
        const yearDataRef = doc(db, "artifacts", appId, "users", userId, "aeroplanData", String(currentYear));
        getDoc(yearDataRef)
          .then((docSnap) => {
            if (isMounted) {
              if (docSnap.exists()) {
                setYearDataCurrent(docSnap.data() as YearData);
              } else {
                setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
              }
            }
          })
          .catch((error) => console.error("Error loading year data:", error));

        // Load trips (real-time)
        const tripsColRef = collection(db, "artifacts", appId, "users", userId, "trips");
        const unsubscribe = onSnapshot(
          tripsColRef,
          (snapshot) => {
            if (isMounted) {
              const firestoreTrips = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Trip);
              setTrips(firestoreTrips);
            }
          },
          (error) => {
            console.error("Error with trip snapshot:", error);
          }
        );

        return () => {
          isMounted = false;
          unsubscribe(); // Cleanup snapshot listener
        };
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [storageMode, userId, db, appId, currentYear]);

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

    return {
      totalProjectedSqc,
      totalProjectedPoints,
      achievedStatusName,
      achievedStatusInfo,
      nextStatusInfo,
      progressToNextStatus,
    };
  }, [yearDataCurrent, tripsForCurrentYear]);

  // --- Next Year Calculations (Derived from Current Year) ---
  const yearDataNext = useMemo<YearData & { appliedHeadStartBonus: number }>(() => {
    // Calculate the Head Start Bonus,only applies if user has premium card AND earned a status (not 'None')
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
        <Header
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
      {confirmingDelete && <ConfirmDelete onCancel={() => setConfirmingDelete(null)} onConfirm={handleDeleteTrip} />}

      {/* --- Settings Modal --- */}
      {isSettingsModalOpen && (
        <Settings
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
};

export default App;
