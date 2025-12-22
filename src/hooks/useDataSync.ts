import { useEffect, useCallback, useRef } from "react";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  addDoc,
  getDocs,
  type Firestore,
} from "firebase/firestore";
import type { YearData, Trip, UseDataSyncProps } from "@/types";
import { DEFAULT_YEAR_DATA } from "@/constants";
import {
  loadYearDataFromLocal,
  loadTripsFromLocal,
  saveYearDataToLocal,
  saveTripsToLocal,
  calculateTripEarnings,
} from "@/utils";

/**
 * Custom hook for data synchronization between local storage and Firestore
 */
export const useDataSync = ({
  storageMode,
  userId,
  db,
  appId,
  currentYear,
  nextYear,
  trips,
  setYearDataCurrent,
  setTrips,
  setIsSyncing,
  analyticsEvents,
  yearDataNext,
  isUpdating,
}: UseDataSyncProps) => {
  // --- Data Sync Function ---
  const syncLocalDataToFirebase = useCallback(
    async (userId: string) => {
      if (!db) return;

      setIsSyncing(true);
      console.log("🔄 Starting bidirectional data sync...");

      try {
        const localYearData = loadYearDataFromLocal(currentYear);
        const localTrips = loadTripsFromLocal();

        const yearDataRef = doc(
          db as Firestore,
          "artifacts",
          appId,
          "users",
          userId,
          "aeroplanData",
          String(currentYear)
        );
        const tripsColRef = collection(db as Firestore, "artifacts", appId, "users", userId, "trips");

        const [yearDataSnap, tripsSnap] = await Promise.all([getDoc(yearDataRef), getDocs(tripsColRef)]);

        const firebaseYearData = yearDataSnap.exists() ? (yearDataSnap.data() as YearData) : null;
        const firebaseTrips = tripsSnap.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Trip);

        // --- MERGE YEAR DATA ---
        let mergedYearData = { ...DEFAULT_YEAR_DATA };
        const hasLocalYearData = JSON.stringify(localYearData) !== JSON.stringify(DEFAULT_YEAR_DATA);

        if (firebaseYearData && hasLocalYearData) {
          console.log("📋 Using Firebase year data (both local and Firebase data exist)");
          mergedYearData = firebaseYearData;
        } else if (firebaseYearData) {
          console.log("📥 Using Firebase year data");
          mergedYearData = firebaseYearData;
        } else if (hasLocalYearData) {
          console.log("📤 Syncing local year data to Firebase");
          await setDoc(yearDataRef, localYearData);
          mergedYearData = localYearData;
        }

        // --- MERGE TRIPS ---
        const allTrips = new Map<string, Trip>();

        firebaseTrips.forEach((trip) => {
          const key = `${trip.destination}-${trip.year}-${trip.baseFare}-${trip.fareType}`;
          allTrips.set(key, trip);
        });

        const tripsToSync: Trip[] = [];
        localTrips.forEach((localTrip) => {
          const key = `${localTrip.destination}-${localTrip.year}-${localTrip.baseFare}-${localTrip.fareType}`;
          if (!allTrips.has(key)) {
            allTrips.set(key, localTrip);
            tripsToSync.push(localTrip);
          }
        });

        for (const trip of tripsToSync) {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { id, ...tripData } = trip;
          await addDoc(tripsColRef, tripData);
        }

        if (tripsToSync.length > 0) {
          console.log(`📤 Synced ${tripsToSync.length} new trips to Firebase`);
        }

        const mergedTrips = Array.from(allTrips.values());
        console.log(`📊 Merged data: ${mergedTrips.length} total trips`);

        setYearDataCurrent(mergedYearData);
        setTrips(mergedTrips);

        saveYearDataToLocal(currentYear, mergedYearData);
        saveTripsToLocal(mergedTrips);

        if (tripsToSync.length > 0) {
          analyticsEvents.settingsChanged({
            setting: "data_sync",
            value: `${tripsToSync.length}_trips_synced`,
          });
        }

        console.log("✅ Bidirectional sync completed successfully");
      } catch (error) {
        console.error("❌ Error during data sync:", error);
      } finally {
        setIsSyncing(false);
      }
    },
    [db, appId, currentYear, analyticsEvents, setYearDataCurrent, setTrips, setIsSyncing]
  );

  // --- Sync Trigger Effect ---
  useEffect(() => {
    if (userId && storageMode === "firestore" && db) {
      syncLocalDataToFirebase(userId);
    }
  }, [userId, storageMode, db, syncLocalDataToFirebase]);

  // --- Data Loading Effect ---
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      if (storageMode === "local") {
        console.log("Loading data from LocalStorage...");
        if (isMounted) {
          const localTrips = loadTripsFromLocal();
          console.log(`📋 Loaded ${localTrips.length} trips from localStorage`);
          console.log(
            `📋 Local Trip IDs:`,
            localTrips.map((t) => `${t.destination}(${t.id})`)
          );
          setYearDataCurrent(loadYearDataFromLocal(currentYear));
          setTrips(localTrips);
        }
      }

      if (storageMode === "firestore" && userId && db && isMounted) {
        console.log(`Loading data from Firestore for user ${userId}...`);

        const yearDataRef = doc(
          db as Firestore,
          "artifacts",
          appId,
          "users",
          userId,
          "aeroplanData",
          String(currentYear)
        );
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

        const tripsColRef = collection(db as Firestore, "artifacts", appId, "users", userId, "trips");
        const unsubscribe = onSnapshot(
          tripsColRef,
          (snapshot) => {
            if (isMounted && !(isUpdating?.current || false)) {
              const firestoreTrips = snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }) as Trip);
              console.log(`📡 Real-time update: ${firestoreTrips.length} trips from Firestore`);
              console.log(
                `📋 Trip IDs:`,
                firestoreTrips.map((t) => `${t.destination}(${t.id})`)
              );
              setTrips(firestoreTrips);
              saveTripsToLocal(firestoreTrips);
            } else {
              console.log(
                `⏸️ Skipping real-time update (isMounted: ${isMounted}, isUpdating: ${isUpdating?.current || false})`
              );
            }
          },
          (error) => {
            console.error("Error with trip snapshot:", error);
          }
        );

        return () => {
          isMounted = false;
          unsubscribe();
        };
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [storageMode, userId, db, appId, currentYear]);

  // --- Next Year Trip Recalculation Effect ---
  const prevNextYearStatusRef = useRef<string>(yearDataNext.startingStatus);

  useEffect(() => {
    const currentStatus = yearDataNext.startingStatus;
    const previousStatus = prevNextYearStatusRef.current;

    // Only recalculate if the status actually changed
    if (currentStatus === previousStatus) {
      return;
    }

    console.log(`Status changed from ${previousStatus} to ${currentStatus}, recalculating next year trips...`);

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
              currentStatus
            );
            return { ...trip, calculatedSqc, calculatedPoints };
          }
          return trip;
        });
        setTrips(newTrips);
        saveTripsToLocal(newTrips);
        console.log(`Recalculated ${tripsToRecalculate.length} trips in LocalStorage.`);
      } else if (storageMode === "firestore" && userId && db) {
        try {
          for (const trip of tripsToRecalculate) {
            const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
              trip.baseFare,
              trip.fareType,
              currentStatus
            );
            const tripRef = doc(db as Firestore, "artifacts", appId, "users", userId, "trips", trip.id);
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

      // Update the ref to the new status
      prevNextYearStatusRef.current = currentStatus;
    };

    recalculateNextYearTrips();
  }, [yearDataNext.startingStatus, nextYear, storageMode, userId, db, appId]);

  return {
    syncLocalDataToFirebase,
  };
};
