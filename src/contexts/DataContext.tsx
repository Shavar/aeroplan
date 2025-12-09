import React, { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { YearData, Trip, Totals } from "@/types";

interface DataContextType {
  // Year data
  yearDataCurrent: YearData;
  yearDataNext: YearData & { appliedHeadStartBonus: number };

  // Trip data
  trips: Trip[];
  tripsForCurrentYear: Trip[];
  tripsForNextYear: Trip[];
  sortedTripsForYear: Trip[];

  // Calculated totals
  totalsCurrent: Totals;
  totalsNext: Totals;

  // Current view data (based on selected year)
  currentYearData: YearData & { appliedHeadStartBonus?: number };
  currentTotals: Totals;
  currentTrips: Trip[];
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};

interface DataProviderProps {
  children: ReactNode;
  yearDataCurrent: YearData;
  yearDataNext: YearData & { appliedHeadStartBonus: number };
  trips: Trip[];
  tripsForCurrentYear: Trip[];
  tripsForNextYear: Trip[];
  sortedTripsForYear: Trip[];
  totalsCurrent: Totals;
  totalsNext: Totals;
  currentYearData: YearData & { appliedHeadStartBonus?: number };
  currentTotals: Totals;
  currentTrips: Trip[];
}

export const DataProvider: React.FC<DataProviderProps> = ({
  children,
  yearDataCurrent,
  yearDataNext,
  trips,
  tripsForCurrentYear,
  tripsForNextYear,
  sortedTripsForYear,
  totalsCurrent,
  totalsNext,
  currentYearData,
  currentTotals,
  currentTrips,
}) => {
  const value = {
    yearDataCurrent,
    yearDataNext,
    trips,
    tripsForCurrentYear,
    tripsForNextYear,
    sortedTripsForYear,
    totalsCurrent,
    totalsNext,
    currentYearData,
    currentTotals,
    currentTrips,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
