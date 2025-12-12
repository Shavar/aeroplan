import type { StatusName, FareName, StatusLevel, YearData } from "@/types";

// Type for the STATUS_LEVELS constant
export const STATUS_LEVELS: Record<StatusName, StatusLevel> = {
  None: { name: "None", sqc: 0, pointsMultiplier: 1, next: "Aeroplan 25K" },
  "Aeroplan 25K": { name: "Aeroplan 25K", sqc: 25000, pointsMultiplier: 2, next: "Aeroplan 35K" },
  "Aeroplan 35K": { name: "Aeroplan 35K", sqc: 35000, pointsMultiplier: 3, next: "Aeroplan 50K" },
  "Aeroplan 50K": { name: "Aeroplan 50K", sqc: 50000, pointsMultiplier: 4, next: "Aeroplan 75K" },
  "Aeroplan 75K": { name: "Aeroplan 75K", sqc: 75000, pointsMultiplier: 5, next: "Super Elite" },
  "Super Elite": { name: "Super Elite", sqc: 125000, pointsMultiplier: 6, next: "Super Elite" },
};

// Type for the FARE_MULTIPLIERS constant
export const FARE_MULTIPLIERS: Record<FareName, number> = {
  "Economy Basic": 0,
  "Economy Standard": 2,
  "Economy Flex": 4,
  "Economy Comfort": 4,
  "Economy Latitude": 4,
  "Premium Economy": 4,
  "Business Class": 4,
};

export const STATUS_OPTIONS: StatusName[] = Object.keys(STATUS_LEVELS) as StatusName[];
export const FARE_OPTIONS: FareName[] = Object.keys(FARE_MULTIPLIERS) as FareName[];

// Modal overlay className for consistent styling across all modals
export const MODAL_OVERLAY_CLASS =
  "fixed inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4";

export const DEFAULT_YEAR_DATA: YearData = {
  startingStatus: "None",
  startingSqc: 0,
  startingAeroplanPoints: 0,
  hasPremiumCard: false,
};
