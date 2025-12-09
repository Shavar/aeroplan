import React, { createContext, useContext, useState, useMemo } from "react";
import type { ReactNode } from "react";

interface AppStateContextType {
  // Year management
  currentYear: number;
  nextYear: number;
  selectedYear: number;
  setSelectedYear: (year: number) => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (context === undefined) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
};

interface AppStateProviderProps {
  children: ReactNode;
}

export const AppStateProvider: React.FC<AppStateProviderProps> = ({ children }) => {
  // --- Dynamic Year Setup ---
  const currentYear = useMemo<number>(() => new Date().getFullYear(), []); // e.g., 2025
  const nextYear = currentYear + 1; // e.g., 2026

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const value = {
    currentYear,
    nextYear,
    selectedYear,
    setSelectedYear,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};
