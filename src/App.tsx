import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, collection, addDoc, getDocs } from "firebase/firestore";
import type { StatusName, YearData, Trip, TripWithCalculations, Totals } from "@/types";
import { DEFAULT_YEAR_DATA } from "@/constants";
import {
  calculateTripEarnings,
  filterTripsByYear,
  sortTripsByDate,
  calculateYearTotals,
  calculateNextYearData,
  loadYearDataFromLocal,
  loadTripsFromLocal,
  saveYearDataToLocal,
  saveTripsToLocal,
} from "@/utils";
import {
  Trips,
  Status,
  InfoModal,
  TripModal,
  ConfirmDelete,
  Settings,
  StatusTracker,
  ProgressBar,
  YearToggle,
} from "@/components";
import { Logo, GoogleIcon } from "@/icons";
import { useFirebase } from "@/hooks/useFirebase";
import { useAnalytics } from "@/hooks/useAnalytics";
import { AppStateProvider, DataProvider, useAppState } from "@/contexts";

const AppContent: React.FC = () => {
  const { currentYear, nextYear, selectedYear, setSelectedYear } = useAppState();

  // --- App Data State ---
  // Store starting data ONLY for the base year (currentYear)
  const [yearDataCurrent, setYearDataCurrent] = useState<YearData>({ ...DEFAULT_YEAR_DATA });
  // Store all trips in a single array
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  // --- UI State ---
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null); // Stores trip ID
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false); // New state for settings
  const [infoTrip, setInfoTrip] = useState<Trip | null>(null); // New state for info modal

  // --- Firebase Integration ---
  const handleDataClear = useCallback(() => {
    setTrips([]);
    setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
  }, []);

  const handleUserStateChange = useCallback((userId: string | null, storageMode: "local" | "firestore") => {
    // This callback is triggered when user state changes
    console.log(`User state changed: ${userId ? `User ${userId}` : "Guest"}, Storage: ${storageMode}`);
  }, []);

  const {
    db,
    analytics,
    userId,
    //user, // For user details
    userDisplayName,
    userEmail,
    userPhotoURL,
    appId,
    storageMode,
    authError,
    envProvidedAuth,
    handleGoogleSignIn,
    handleSignOut: firebaseSignOut,
  } = useFirebase({
    onUserStateChange: handleUserStateChange,
    onDataClear: handleDataClear,
  });

  // --- Analytics Integration ---
  const analyticsEvents = useAnalytics(analytics);

  // --- Data Sync Function ---
  const syncLocalDataToFirebase = useCallback(
    async (userId: string) => {
      if (!db) return;

      setIsSyncing(true);
      console.log("🔄 Starting data sync to Firebase...");

      try {
        // Get local data
        const localYearData = loadYearDataFromLocal(currentYear);
        const localTrips = loadTripsFromLocal();

        // Check if user has any local data to sync
        const hasLocalYearData = JSON.stringify(localYearData) !== JSON.stringify(DEFAULT_YEAR_DATA);
        const hasLocalTrips = localTrips.length > 0;

        if (!hasLocalYearData && !hasLocalTrips) {
          console.log("📭 No local data to sync");
          setIsSyncing(false);
          return;
        }

        // Sync year data if it exists locally
        if (hasLocalYearData) {
          const yearDataRef = doc(db, "artifacts", appId, "users", userId, "aeroplanData", String(currentYear));
          const existingDoc = await getDoc(yearDataRef);

          if (!existingDoc.exists()) {
            await setDoc(yearDataRef, localYearData);
            console.log("📤 Synced year data to Firebase");
          } else {
            console.log("📋 Year data already exists in Firebase, keeping Firebase version");
          }
        }

        // Sync trips - merge with existing Firebase trips
        if (hasLocalTrips) {
          const tripsColRef = collection(db, "artifacts", appId, "users", userId, "trips");

          // Get existing Firebase trips
          const existingTripsSnapshot = await getDocs(tripsColRef);
          const existingTrips = existingTripsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Trip);

          // Find trips that exist locally but not in Firebase
          const tripsToSync = localTrips.filter(
            (localTrip) => !existingTrips.some((firebaseTrip) => firebaseTrip.destination === localTrip.destination)
          );

          // Add unique local trips to Firebase
          for (const trip of tripsToSync) {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { id, ...tripData } = trip; // Remove local ID
            await addDoc(tripsColRef, tripData);
          }

          if (tripsToSync.length > 0) {
            console.log(`📤 Synced ${tripsToSync.length} trips to Firebase`);
            // Track sync event
            if (analytics) {
              analyticsEvents.settingsChanged({
                setting: "data_sync",
                value: `${tripsToSync.length}_trips_synced`,
              });
            }
          } else {
            console.log("📋 All trips already exist in Firebase");
          }
        }

        console.log("✅ Data sync completed successfully");
      } catch (error) {
        console.error("❌ Error during data sync:", error);
      } finally {
        setIsSyncing(false);
      }
    },
    [db, appId, currentYear, analytics, analyticsEvents]
  );

  // --- Sync Trigger Effect ---
  useEffect(() => {
    // Trigger sync when user signs in and Firebase is ready
    if (userId && storageMode === "firestore" && db) {
      syncLocalDataToFirebase(userId);
    }
  }, [userId, storageMode, db, syncLocalDataToFirebase]);

  // --- Page View Tracking ---
  useEffect(() => {
    if (analytics) {
      analyticsEvents.pageView({
        page: "main_app",
        user_type: userId ? "authenticated" : "guest",
        user_id: userId || "anonymous",
      });
    }
  }, [analytics, userId]); // Include userId to track when auth state changes

  useEffect(() => {
    let isMounted = true; // Prevent state updates if component unmounts

    const loadData = async () => {
      // 1. Load from LocalStorage
      if (storageMode === "local") {
        console.log("Loading data from LocalStorage...");
        if (isMounted) {
          setYearDataCurrent(loadYearDataFromLocal(currentYear));
          setTrips(loadTripsFromLocal());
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
    return filterTripsByYear(trips, currentYear);
  }, [trips, currentYear]);

  const tripsForNextYear = useMemo<Trip[]>(() => {
    return filterTripsByYear(trips, nextYear);
  }, [trips, nextYear]);

  // --- Current Year Calculations ---
  const totalsCurrent = useMemo<Totals>(() => {
    return calculateYearTotals(yearDataCurrent, tripsForCurrentYear);
  }, [yearDataCurrent, tripsForCurrentYear]);

  // --- Next Year Calculations (Derived from Current Year) ---
  const yearDataNext = useMemo<YearData & { appliedHeadStartBonus: number }>(() => {
    return calculateNextYearData(totalsCurrent, yearDataCurrent.hasPremiumCard);
  }, [totalsCurrent, yearDataCurrent.hasPremiumCard]);

  const totalsNext = useMemo<Totals>(() => {
    return calculateYearTotals(yearDataNext, tripsForNextYear);
  }, [yearDataNext, tripsForNextYear]);

  // --- State for current view ---
  const currentYearData: YearData & { appliedHeadStartBonus?: number } =
    selectedYear === currentYear ? yearDataCurrent : yearDataNext;
  const currentTotals: Totals = selectedYear === currentYear ? totalsCurrent : totalsNext;
  const currentTrips: Trip[] = selectedYear === currentYear ? tripsForCurrentYear : tripsForNextYear;

  const sortedTripsForYear = useMemo<Trip[]>(() => {
    return sortTripsByDate(currentTrips);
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
          saveTripsToLocal(newTrips);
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
      saveYearDataToLocal(currentYear, newData);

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
        saveTripsToLocal(newTrips);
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

  const handleOpenSettingsModal = () => {
    setIsSettingsModalOpen(true);
  };

  const handleCloseSettingsModal = () => {
    setIsSettingsModalOpen(false);
  };

  // --- Sign Out Wrapper ---
  const handleSignOut = async () => {
    await firebaseSignOut();
    handleCloseSettingsModal(); // Close settings after sign out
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
      let allTrips = loadTripsFromLocal();
      if (editingTrip) {
        allTrips = allTrips.map((t) => (t.id === editingTrip.id ? tripWithYear : t));
        // Track trip update
        analyticsEvents.tripUpdated({
          tripId: editingTrip.id,
          field: "multiple",
        });
      } else {
        allTrips.push(tripWithYear);
        // Track trip creation
        analyticsEvents.tripCreated({
          destination: tripWithYear.destination,
          tripType: "flight",
        });
      }
      saveTripsToLocal(allTrips);
      setTrips(allTrips); // Manually update state for local
    } else if (storageMode === "firestore" && userId && db) {
      try {
        if (editingTrip) {
          const tripRef = doc(db, "artifacts", appId, "users", userId, "trips", editingTrip.id);
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id, ...tripDataToUpdate } = tripWithYear;
          await updateDoc(tripRef, tripDataToUpdate);
          // Track trip update
          analyticsEvents.tripUpdated({
            tripId: editingTrip.id,
            field: "multiple",
          });
        } else {
          // For new trips, add to firestore. onSnapshot will update state.
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id, ...dataToAdd } = tripWithYear; // Remove id for addDoc
          const tripsColRef = collection(db, "artifacts", appId, "users", userId, "trips");
          await addDoc(tripsColRef, dataToAdd);
          // Track trip creation
          analyticsEvents.tripCreated({
            destination: tripWithYear.destination,
            tripType: "flight",
          });
        }
      } catch (error) {
        console.error("Error saving trip:", error);
      }
    }
  };

  const handleDeleteTrip = async () => {
    const tripIdToDelete = confirmingDelete;
    setConfirmingDelete(null); // Close modal

    if (!tripIdToDelete) return;

    if (storageMode === "local") {
      let allTrips = loadTripsFromLocal();
      allTrips = allTrips.filter((t) => t.id !== tripIdToDelete);
      saveTripsToLocal(allTrips);
      setTrips(allTrips); // Manually update state
      // Track trip deletion
      analyticsEvents.tripDeleted({ tripId: tripIdToDelete });
    } else if (storageMode === "firestore" && userId && db) {
      try {
        const tripRef = doc(db, "artifacts", appId, "users", userId, "trips", tripIdToDelete);
        await deleteDoc(tripRef);
        // Track trip deletion
        analyticsEvents.tripDeleted({ tripId: tripIdToDelete });
        // onSnapshot will update state
      } catch (error) {
        console.error("Error deleting trip:", error);
      }
    }
  };

  if (storageMode === "loading") {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Logo />
          <h2 className="mt-4 text-xl font-semibold text-gray-700">Connecting...</h2>
        </div>
      </div>
    );
  }

  return (
    <DataProvider
      yearDataCurrent={yearDataCurrent}
      yearDataNext={yearDataNext}
      trips={trips}
      tripsForCurrentYear={tripsForCurrentYear}
      tripsForNextYear={tripsForNextYear}
      sortedTripsForYear={sortedTripsForYear}
      totalsCurrent={totalsCurrent}
      totalsNext={totalsNext}
      currentYearData={currentYearData}
      currentTotals={currentTotals}
      currentTrips={currentTrips}
    >
      <div className="min-h-screen bg-gray-100 font-sans text-gray-800">
        <header className="bg-white shadow-sm">
          <div className="container mx-auto max-w-5xl px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-red-600">
                <Logo />
              </span>
            </div>
            <div className="flex items-center gap-4">
              {userId ? (
                <span className="text-xs bg-green-100 text-green-800 font-medium px-2 py-0.5 rounded-full">
                  Hi {userDisplayName || userEmail?.split("@")[0] || "User"}!
                </span>
              ) : (
                <div className="flex items-center gap-3">
                  {authError ? (
                    <p className="text-center text-red-400 text-xs font-medium px-2 py-0.5 rounded-full">{authError}</p>
                  ) : (
                    <span className="text-xs bg-yellow-100 text-yellow-800 font-medium px-2 py-0.5 rounded-full">
                      Sign in to save your status progress and sync across devices.
                    </span>
                  )}

                  <button
                    onClick={handleGoogleSignIn}
                    className="relative inline-flex items-center hover:cursor-pointer justify-center h-10 px-5 bg-white border border-gray-300 rounded-full shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 transition-all duration-200 overflow-hidden"
                    title="Sign in with Google"
                  >
                    <div className="absolute inset-0 bg-gray-100 opacity-0 hover:opacity-100 transition-opacity duration-200"></div>
                    <div className="relative flex items-center gap-2">
                      <div className="w-4 h-4">
                        <GoogleIcon />
                      </div>
                      <span className="text-sm font-medium text-gray-700">Sign in</span>
                    </div>
                  </button>
                </div>
              )}
              {userId && userPhotoURL && (
                <button
                  onClick={handleOpenSettingsModal}
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  title={userId ? "Open Settings" : "User Profile"}
                >
                  <img
                    src={userPhotoURL}
                    alt="Profile"
                    className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                  />
                </button>
              )}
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
                  className="relative inline-flex items-center hover:cursor-pointer justify-center h-10 px-5 bg-white border border-gray-300 rounded-full shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 transition-all duration-200 overflow-hidden"
                  title="Sign in with Google"
                >
                  <div className="absolute inset-0 bg-gray-100 opacity-0 hover:opacity-100 transition-opacity duration-200"></div>
                  <div className="relative flex items-center gap-2">
                    <div className="w-4 h-4">
                      <GoogleIcon />
                    </div>
                    <span className="text-sm font-medium text-gray-700">Sign in</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {userId && storageMode === "firestore" && (
          <div className="bg-green-800 text-white">
            <div className="container mx-auto max-w-5xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm">
                {userPhotoURL && (
                  <img src={userPhotoURL} alt="Profile" className="w-8 h-8 rounded-full border-2 border-white/20" />
                )}
                <div className="text-center sm:text-left">
                  {isSyncing ? (
                    <span className="flex items-center gap-2">
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      🔄 Syncing local data to cloud...
                    </span>
                  ) : (
                    <div>
                      <div className="font-medium">
                        ✅ Welcome back, {userDisplayName || userEmail?.split("@")[0] || "User"}!
                      </div>
                      <div className="text-xs opacity-90">Your data is synced to the cloud</div>
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={firebaseSignOut}
                disabled={isSyncing}
                className={`flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-green-800 focus:ring-red-500 ${
                  isSyncing ? "bg-gray-500 text-gray-300 cursor-not-allowed" : "bg-red-600 text-white hover:bg-red-700"
                }`}
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="container mx-auto max-w-5xl p-4 mt-6">
          <YearToggle
            currentYear={currentYear}
            nextYear={nextYear}
            selectedYear={selectedYear}
            onSelectYear={setSelectedYear}
          />

          <Status handleOpenSettingsModal={handleOpenSettingsModal} />

          <ProgressBar />

          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col w-1/3">
              <StatusTracker />
            </div>
            <div className="flex flex-col flex-1">
              <Trips
                onAddTrip={() => handleOpenModal(null)}
                onEditTrip={handleOpenModal}
                onDeleteTrip={(id) => setConfirmingDelete(id)}
                onShowInfo={setInfoTrip}
              />
            </div>
          </div>
        </main>

        {/* --- Add/Edit Trip Modal --- */}
        {isModalOpen && <TripModal trip={editingTrip} onClose={handleCloseModal} onSave={handleSaveTrip} />}

        {/* --- Confirm Delete Modal --- */}
        {confirmingDelete && <ConfirmDelete onCancel={() => setConfirmingDelete(null)} onConfirm={handleDeleteTrip} />}

        {/* --- Settings Modal --- */}
        {isSettingsModalOpen && (
          <Settings
            onClose={handleCloseSettingsModal}
            onStartingDataChange={handleStartingDataChange}
            onSignOut={handleSignOut}
            userId={userId}
            envProvidedAuth={envProvidedAuth}
          />
        )}

        {/* --- Info Modal --- */}
        {infoTrip && <InfoModal trip={infoTrip} onClose={() => setInfoTrip(null)} />}

        <footer className="text-center text-sm text-gray-500 py-8 mt-8">
          Built to track the 2026+ Aeroplan SQC program. Not affiliated with Air Canada.
        </footer>
      </div>
    </DataProvider>
  );
};

const App: React.FC = () => {
  return (
    <AppStateProvider>
      <AppContent />
    </AppStateProvider>
  );
};

export default App;
