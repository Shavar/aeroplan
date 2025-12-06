export type StatusName = "None" | "Aeroplan 25K" | "Aeroplan 35K" | "Aeroplan 50K" | "Aeroplan 75K" | "Super Elite";
export type FareName =
  | "Economy Basic"
  | "Economy Standard"
  | "Economy Flex"
  | "Economy Comfort"
  | "Economy Latitude"
  | "Premium Economy"
  | "Business Class";

export interface StatusLevel {
  name: StatusName;
  sqc: number;
  pointsMultiplier: number;
  next: StatusName;
}

export interface YearData {
  startingStatus: StatusName;
  startingSqc: number;
  startingAeroplanPoints: number;
  hasPremiumCard: boolean;
  appliedHeadStartBonus?: number; // This is added in yearDataNext, so make optional
}

export interface TripFormData {
  destination: string;
  travelDate: string;
  fareType: FareName;
  baseFare: number;
}

export interface CalculatedTripFields {
  calculatedSqc: number;
  calculatedPoints: number;
}

export interface Trip extends TripFormData, CalculatedTripFields {
  id: string;
  year: number;
}

// Type for the object passed from TripModal to onSave
export interface TripWithCalculations extends TripFormData, CalculatedTripFields {
  id?: string;
}

// Type for the totals objects
export interface Totals {
  totalProjectedSqc: number;
  totalProjectedPoints: number;
  achievedStatusName: StatusName;
  achievedStatusInfo: StatusLevel;
  nextStatusInfo: StatusLevel;
  progressToNextStatus: number;
}
