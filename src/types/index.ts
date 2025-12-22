import type { Dispatch, SetStateAction, MutableRefObject } from "react";

export type StatusName = "None" | "25K" | "35K" | "50K" | "75K" | "Super Elite";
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

// Base interface for data operations hooks
export interface BaseDataOperationsProps {
  storageMode: string;
  userId: string | null;
  db: unknown;
  appId: string;
  currentYear: number;
  selectedYear: number;
  yearDataCurrent: YearData;
  trips: Trip[];
  setYearDataCurrent: Dispatch<SetStateAction<YearData>>;
  setTrips: Dispatch<SetStateAction<Trip[]>>;
}

// Analytics events type
export interface AnalyticsEvents {
  // User actions
  tripCreated: (data: { destination?: string; tripType?: string }) => void;
  tripUpdated: (data: { tripId: string; field: string }) => void;
  tripDeleted: (data: { tripId: string }) => void;

  // Status tracking
  statusChecked: (data: { airline?: string; frequent?: boolean }) => void;
  statusEarned: (data: { status: string; airline: string }) => void;

  // App navigation
  pageView: (data: { page: string; user_type: string; user_id: string }) => void;

  // Settings
  settingsChanged: (data: { setting: string; value: string }) => void;
}

// Interface for useDataOperations hook
export interface UseDataOperationsProps extends BaseDataOperationsProps {
  editingTrip: Trip | null;
  handleCloseModal: () => void;
  analyticsEvents: AnalyticsEvents;
}

// Interface for useDataSync hook
export interface UseDataSyncProps extends BaseDataOperationsProps {
  nextYear: number;
  setIsSyncing: Dispatch<SetStateAction<boolean>>;
  yearDataNext: YearData;
  analyticsEvents: AnalyticsEvents;
  isUpdating?: MutableRefObject<boolean>;
}
