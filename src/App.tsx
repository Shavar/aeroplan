import React, { useMemo, useEffect, useCallback } from "react";
import type { Trip, Totals } from "@/types";
import { filterTripsByYear, sortTripsByDate, calculateYearTotals, calculateNextYearData } from "@/utils";
import {
  Trips,
  Status,
  InfoModal,
  TripModal,
  ConfirmDelete,
  Settings,
  StatusTracker,
  YearToggle,
  Header,
  Loading,
  TermsOfServiceModal,
  PrivacyPolicyModal,
} from "@/components";

import { useFirebase } from "@/hooks/useFirebase";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useAppData } from "@/hooks/useAppData";
import { useDataOperations } from "@/hooks/useDataOperations";
import { useDataSync } from "@/hooks/useDataSync";
import { AppStateProvider, DataProvider, useAppState } from "@/contexts";

const AppContent: React.FC = () => {
  const { currentYear, nextYear, selectedYear, setSelectedYear } = useAppState();

  // --- Custom Hooks ---
  const {
    yearDataCurrent,
    setYearDataCurrent,
    trips,
    setTrips,
    isSyncing,
    setIsSyncing,
    isModalOpen,
    editingTrip,
    confirmingDelete,
    setConfirmingDelete,
    isSettingsModalOpen,
    infoTrip,
    setInfoTrip,
    isTermsModalOpen,
    isPrivacyModalOpen,
    handleOpenModal,
    handleCloseModal,
    handleOpenSettingsModal,
    handleCloseSettingsModal,
    handleOpenTermsModal,
    handleCloseTermsModal,
    handleOpenPrivacyModal,
    handleClosePrivacyModal,
    handleDataClear,
  } = useAppData();

  // --- Firebase Integration ---
  const handleUserStateChange = useCallback((userId: string | null, storageMode: "local" | "firestore") => {
    console.log(`User state changed: ${userId ? `User ${userId}` : "Guest"}, Storage: ${storageMode}`);
  }, []);

  const {
    db,
    analytics,
    userId,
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
  const yearDataNext = useMemo(() => {
    return calculateNextYearData(totalsCurrent, yearDataCurrent.hasPremiumCard);
  }, [totalsCurrent, yearDataCurrent.hasPremiumCard]);

  const totalsNext = useMemo<Totals>(() => {
    return calculateYearTotals(yearDataNext, tripsForNextYear);
  }, [yearDataNext, tripsForNextYear]);

  // --- State for current view ---
  const currentYearData = selectedYear === currentYear ? yearDataCurrent : yearDataNext;
  const currentTotals: Totals = selectedYear === currentYear ? totalsCurrent : totalsNext;
  const currentTrips: Trip[] = selectedYear === currentYear ? tripsForCurrentYear : tripsForNextYear;

  const sortedTripsForYear = useMemo<Trip[]>(() => {
    return sortTripsByDate(currentTrips);
  }, [currentTrips]);

  // --- Data Operations Hook ---
  const {
    handleStartingDataChange,
    handleSaveTrip,
    handleDeleteTrip: deleteTrip,
    isUpdating,
  } = useDataOperations({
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
  });

  // --- Data Sync Hook ---
  useDataSync({
    storageMode,
    userId,
    db,
    appId,
    currentYear,
    selectedYear,
    nextYear,
    trips,
    yearDataCurrent,
    setYearDataCurrent,
    setTrips,
    setIsSyncing,
    yearDataNext,
    analyticsEvents,
    isUpdating,
  });

  // --- Page View Tracking ---
  useEffect(() => {
    if (analytics) {
      analyticsEvents.pageView({
        page: "main_app",
        user_type: userId ? "authenticated" : "guest",
        user_id: userId || "anonymous",
      });
    }
  }, [analytics, userId, analyticsEvents]);

  // --- URL Parameter Handling ---
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const modal = params.get("modal");

    if (modal === "terms") {
      handleOpenTermsModal();
    } else if (modal === "privacy") {
      handleOpenPrivacyModal();
    }
  }, [handleOpenTermsModal, handleOpenPrivacyModal]);

  // --- Close Modal and Update URL ---
  const handleCloseTermsWithUrl = () => {
    handleCloseTermsModal();
    const url = new URL(window.location.href);
    url.searchParams.delete("modal");
    window.history.replaceState({}, "", url.toString());
  };

  const handleClosePrivacyWithUrl = () => {
    handleClosePrivacyModal();
    const url = new URL(window.location.href);
    url.searchParams.delete("modal");
    window.history.replaceState({}, "", url.toString());
  };

  // --- Sign Out Wrapper ---
  const handleSignOut = async () => {
    await firebaseSignOut();
    handleCloseSettingsModal();
  };

  // --- Delete Trip Wrapper ---
  const handleDeleteTrip = async () => {
    if (confirmingDelete) {
      await deleteTrip(confirmingDelete);
      setConfirmingDelete(null);
    }
  };

  if (storageMode === "loading") {
    return <Loading />;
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
        <Header
          userId={userId}
          userDisplayName={userDisplayName}
          userEmail={userEmail}
          userPhotoURL={userPhotoURL}
          isSyncing={isSyncing}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onOpenSettingsModal={handleOpenSettingsModal}
        />

        <main className="container mx-auto max-w-5xl mt-6">
          <YearToggle
            currentYear={currentYear}
            nextYear={nextYear}
            selectedYear={selectedYear}
            onSelectYear={setSelectedYear}
          />

          <Status handleOpenSettingsModal={handleOpenSettingsModal} />

          <div className="flex flex-wrap gap-6">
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

        {/* --- Terms of Service Modal --- */}
        {isTermsModalOpen && <TermsOfServiceModal onClose={handleCloseTermsWithUrl} />}

        {/* --- Privacy Policy Modal --- */}
        {isPrivacyModalOpen && <PrivacyPolicyModal onClose={handleClosePrivacyWithUrl} />}

        <footer className="text-center text-sm text-gray-500 py-8 mt-8">
          <div className="mt-2 space-x-4">
            <a
              href="?modal=terms"
              onClick={(e) => {
                e.preventDefault();
                handleOpenTermsModal();
                const url = new URL(window.location.href);
                url.searchParams.set("modal", "terms");
                window.history.pushState({}, "", url.toString());
              }}
              className="text-gray-600 hover:text-gray-800"
            >
              Terms of Service
            </a>
            <a
              href="?modal=privacy"
              onClick={(e) => {
                e.preventDefault();
                handleOpenPrivacyModal();
                const url = new URL(window.location.href);
                url.searchParams.set("modal", "privacy");
                window.history.pushState({}, "", url.toString());
              }}
              className="text-gray-600 hover:text-gray-800"
            >
              Privacy Policy
            </a>
          </div>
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
