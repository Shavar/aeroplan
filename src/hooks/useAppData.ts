import { useState, useCallback } from "react";
import type { Trip, YearData } from "@/types";
import { DEFAULT_YEAR_DATA } from "@/constants";

/**
 * Custom hook for managing app state including data and UI modals
 */
export const useAppData = () => {
  // --- App Data State ---
  const [yearDataCurrent, setYearDataCurrent] = useState<YearData>({ ...DEFAULT_YEAR_DATA });
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  // --- UI State ---
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [infoTrip, setInfoTrip] = useState<Trip | null>(null);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState<boolean>(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState<boolean>(false);

  // --- Modal Handlers ---
  const handleOpenModal = useCallback((trip: Trip | null = null) => {
    setEditingTrip(trip);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setEditingTrip(null);
    setIsModalOpen(false);
  }, []);

  const handleOpenSettingsModal = useCallback(() => {
    setIsSettingsModalOpen(true);
  }, []);

  const handleCloseSettingsModal = useCallback(() => {
    setIsSettingsModalOpen(false);
  }, []);

  const handleOpenTermsModal = useCallback(() => {
    setIsTermsModalOpen(true);
  }, []);

  const handleCloseTermsModal = useCallback(() => {
    setIsTermsModalOpen(false);
  }, []);

  const handleOpenPrivacyModal = useCallback(() => {
    setIsPrivacyModalOpen(true);
  }, []);

  const handleClosePrivacyModal = useCallback(() => {
    setIsPrivacyModalOpen(false);
  }, []);

  // --- Data Clear Handler ---
  const handleDataClear = useCallback(() => {
    setTrips([]);
    setYearDataCurrent({ ...DEFAULT_YEAR_DATA });
  }, []);

  return {
    // Data state
    yearDataCurrent,
    setYearDataCurrent,
    trips,
    setTrips,
    isSyncing,
    setIsSyncing,

    // UI state
    isModalOpen,
    editingTrip,
    confirmingDelete,
    setConfirmingDelete,
    isSettingsModalOpen,
    infoTrip,
    setInfoTrip,
    isTermsModalOpen,
    isPrivacyModalOpen,

    // Handlers
    handleOpenModal,
    handleCloseModal,
    handleOpenSettingsModal,
    handleCloseSettingsModal,
    handleOpenTermsModal,
    handleCloseTermsModal,
    handleOpenPrivacyModal,
    handleClosePrivacyModal,
    handleDataClear,
  };
};
