/* eslint-disable @typescript-eslint/no-unused-vars */
import { useCallback, useRef } from "react";
import { doc, setDoc, updateDoc, deleteDoc, collection, addDoc, type Firestore } from "firebase/firestore";
import type { YearData, Trip, TripWithCalculations, UseDataOperationsProps } from "@/types";
import { calculateTripEarnings, loadTripsFromLocal, saveYearDataToLocal, saveTripsToLocal } from "@/utils";

/**
 * Custom hook for data operations (CRUD operations for trips and year data)
 */
export const useDataOperations = ({
  storageMode,
  userId,
  db,
  appId,
  currentYear,
  selectedYear,
  yearDataCurrent,
  trips,
  setYearDataCurrent,
  setTrips,
  editingTrip,
  handleCloseModal,
  analyticsEvents,
}: UseDataOperationsProps) => {
  // Track when we're performing operations to prevent race conditions
  const isUpdatingRef = useRef<boolean>(false);
  /**
   * Saves changes to the starting data for the current year.
   * Recalculates points for all trips if status changes.
   */
  const handleStartingDataChange = useCallback(
    async (newData: YearData) => {
      const oldStatus = yearDataCurrent.startingStatus;
      const newStatus = newData.startingStatus;
      const statusChanged = oldStatus !== newStatus;

      // Update React state immediately for snappy UI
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
                newStatus
              );
              return { ...trip, calculatedSqc, calculatedPoints };
            }
            return trip;
          });

          setTrips(newTrips);
          saveTripsToLocal(newTrips);
        }
      } else if (storageMode === "firestore" && userId && db) {
        // --- Firestore Logic ---
        try {
          const yearDataRef = doc(
            db as Firestore,
            "artifacts",
            appId,
            "users",
            userId,
            "aeroplanData",
            String(currentYear)
          );
          await setDoc(yearDataRef, newData, { merge: true });

          if (statusChanged) {
            console.log(`Status changed. Recalculating points for ${currentYear} (Firestore)...`);
            const tripsForCurrentYear = trips.filter((t) => t.year === currentYear);

            for (const trip of tripsForCurrentYear) {
              const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
                trip.baseFare,
                trip.fareType,
                newStatus
              );

              const tripRef = doc(db as Firestore, "artifacts", appId, "users", userId, "trips", trip.id);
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
    },
    [yearDataCurrent.startingStatus, setYearDataCurrent, storageMode, currentYear, trips, setTrips, userId, db, appId]
  );

  /**
   * Saves a new trip or updates an existing trip.
   */
  const handleSaveTrip = useCallback(
    async (trip: TripWithCalculations) => {
      const tripWithYear: Trip = {
        ...trip,
        id: trip.id || Date.now().toString(),
        year: selectedYear,
      };

      // Close modal first for snappy UI
      handleCloseModal();

      // Set updating flag to prevent race conditions
      isUpdatingRef.current = true;

      if (storageMode === "local") {
        let allTrips = loadTripsFromLocal();
        if (editingTrip) {
          allTrips = allTrips.map((t) => (t.id === editingTrip.id ? tripWithYear : t));
          analyticsEvents?.tripUpdated?.({
            tripId: editingTrip.id,
            field: "multiple",
          });
        } else {
          allTrips.push(tripWithYear);
          analyticsEvents?.tripCreated?.({
            destination: tripWithYear.destination,
            tripType: "flight",
          });
        }
        saveTripsToLocal(allTrips);
        setTrips(allTrips);
        // Clear updating flag for local storage operations
        setTimeout(() => {
          isUpdatingRef.current = false;
        }, 100);
      } else if (storageMode === "firestore" && userId && db) {
        try {
          if (editingTrip) {
            const tripRef = doc(db as Firestore, "artifacts", appId, "users", userId, "trips", editingTrip.id);
            const { id, ...tripDataToUpdate } = tripWithYear;
            await updateDoc(tripRef, tripDataToUpdate);
            analyticsEvents?.tripUpdated?.({
              tripId: editingTrip.id,
              field: "multiple",
            });
          } else {
            const { id, ...dataToAdd } = tripWithYear;
            const tripsColRef = collection(db as Firestore, "artifacts", appId, "users", userId, "trips");
            await addDoc(tripsColRef, dataToAdd);
            analyticsEvents?.tripCreated?.({
              destination: tripWithYear.destination,
              tripType: "flight",
            });
          }
        } catch (error) {
          console.error("Error saving trip:", error);
        } finally {
          // Clear updating flag after operation completes
          setTimeout(() => {
            isUpdatingRef.current = false;
          }, 1000);
        }
      }
    },
    [selectedYear, handleCloseModal, storageMode, editingTrip, analyticsEvents, setTrips, userId, db, appId]
  );

  /**
   * Deletes a trip by ID
   */
  const handleDeleteTrip = useCallback(
    async (tripIdToDelete: string) => {
      console.log(`🗑️ Attempting to delete trip with ID: ${tripIdToDelete}`);
      console.log(`📦 Storage mode: ${storageMode}`);

      // Set updating flag to prevent race conditions
      isUpdatingRef.current = true;

      if (storageMode === "local") {
        let allTrips = loadTripsFromLocal();
        console.log(`📋 Before deletion: ${allTrips.length} trips`);
        allTrips = allTrips.filter((t) => t.id !== tripIdToDelete);
        console.log(`📋 After deletion: ${allTrips.length} trips`);
        saveTripsToLocal(allTrips);
        setTrips(allTrips);
        analyticsEvents.tripDeleted({ tripId: tripIdToDelete });
        console.log(`✅ Trip ${tripIdToDelete} deleted from local storage`);
        // Clear updating flag for local storage operations
        setTimeout(() => {
          isUpdatingRef.current = false;
        }, 100);
      } else if (storageMode === "firestore" && userId && db) {
        try {
          const tripRef = doc(db as Firestore, "artifacts", appId, "users", userId, "trips", tripIdToDelete);
          await deleteDoc(tripRef);
          analyticsEvents.tripDeleted({ tripId: tripIdToDelete });
        } catch (error) {
          console.error("Error deleting trip:", error);
        } finally {
          // Clear updating flag after operation completes
          setTimeout(() => {
            isUpdatingRef.current = false;
          }, 1000);
        }
      }
    },
    [storageMode, setTrips, analyticsEvents, userId, db, appId]
  );

  return {
    handleStartingDataChange,
    handleSaveTrip,
    handleDeleteTrip,
    isUpdating: isUpdatingRef,
  };
};
