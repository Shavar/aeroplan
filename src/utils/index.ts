import type { StatusName, FareName, CalculatedTripFields, YearData, Trip, Totals } from "@/types";
import { STATUS_LEVELS, FARE_MULTIPLIERS, STATUS_OPTIONS, DEFAULT_YEAR_DATA } from "@/constants";

/**
 * Calculates the SQC and Aeroplan points earned for a single trip.
 * @param {number} baseFare - The "Air transportation charges".
 * @param {string} fareType - The selected fare type (e.g., 'Economy Standard').
 * @param {string} currentStatus - The user's *starting* status for the year.
 * @returns {{calculatedSqc: number, calculatedPoints: number}}
 */
export const calculateTripEarnings = (
  baseFare: number,
  fareType: FareName,
  currentStatus: StatusName
): CalculatedTripFields => {
  const sqcMultiplier = FARE_MULTIPLIERS[fareType] || 0;
  const pointsMultiplier = STATUS_LEVELS[currentStatus]?.pointsMultiplier || 1;

  // Round to whole numbers - no decimal points for SQC or Aeroplan points
  const calculatedSqc = Math.round(baseFare * sqcMultiplier);
  // Aeroplan points are earned on all fares, including Basic, based on status multiplier
  const calculatedPoints = Math.round(baseFare * pointsMultiplier);

  return { calculatedSqc, calculatedPoints };
};

/**
 * Formats a number with commas and no decimal places.
 * @param {number} value - The number to format.
 * @returns {string} A comma-separated string with no decimal places.
 */
export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(value));
};

/**
 * Filters trips by a specific year.
 * @param {Trip[]} trips - Array of all trips.
 * @param {number} year - Year to filter by.
 * @returns {Trip[]} Trips for the specified year.
 */
export const filterTripsByYear = (trips: Trip[], year: number): Trip[] => {
  return trips.filter((trip) => trip.year === year);
};

/**
 * Sorts trips by travel date in ascending order.
 * @param {Trip[]} trips - Array of trips to sort.
 * @returns {Trip[]} Sorted trips.
 */
export const sortTripsByDate = (trips: Trip[]): Trip[] => {
  return [...trips].sort((a, b) => new Date(a.travelDate).getTime() - new Date(b.travelDate).getTime());
};

/**
 * Calculates totals for a given year based on year data and trips.
 * @param {YearData} yearData - Starting data for the year.
 * @param {Trip[]} trips - Trips for the year.
 * @returns {Totals} Calculated totals including status and progress.
 */
export const calculateYearTotals = (yearData: YearData, trips: Trip[]): Totals => {
  const tripsSqc = trips.reduce((sum, trip) => sum + (trip.calculatedSqc || 0), 0);
  const totalProjectedSqc = Math.round((Number(yearData.startingSqc) || 0) + tripsSqc);

  const tripsPoints = trips.reduce((sum, trip) => sum + (trip.calculatedPoints || 0), 0);
  const totalProjectedPoints = Math.round((Number(yearData.startingAeroplanPoints) || 0) + tripsPoints);

  let achievedStatusName: StatusName = "None";
  for (const statusName of STATUS_OPTIONS) {
    if (totalProjectedSqc >= STATUS_LEVELS[statusName].sqc) {
      achievedStatusName = statusName;
    } else {
      break;
    }
  }

  const achievedStatusInfo = STATUS_LEVELS[achievedStatusName];
  const nextStatusInfo = STATUS_LEVELS[achievedStatusInfo.next];

  let progressToNextStatus = 0;
  if (achievedStatusName === "Super Elite") {
    progressToNextStatus = 100;
  } else {
    const currentLevelSqc = achievedStatusInfo.sqc;
    const nextLevelSqc = nextStatusInfo.sqc;
    const sqcNeededForThisTier = nextLevelSqc - currentLevelSqc;
    const sqcEarnedInThisTier = totalProjectedSqc - currentLevelSqc;
    if (sqcNeededForThisTier > 0) {
      progressToNextStatus = Math.max(0, Math.min(100, (sqcEarnedInThisTier / sqcNeededForThisTier) * 100));
    } else {
      progressToNextStatus = 100;
    }
  }

  return {
    totalProjectedSqc,
    totalProjectedPoints,
    achievedStatusName,
    achievedStatusInfo,
    nextStatusInfo,
    progressToNextStatus,
  };
};

/**
 * Calculates next year's starting data based on current year's results.
 * @param {Totals} currentTotals - Current year's calculated totals.
 * @param {boolean} hasPremiumCard - Whether user has premium card.
 * @returns {YearData & { appliedHeadStartBonus: number }} Next year's starting data with bonus.
 */
export const calculateNextYearData = (
  currentTotals: Totals,
  hasPremiumCard: boolean
): YearData & { appliedHeadStartBonus: number } => {
  const earnedStatus = currentTotals.achievedStatusName !== "None";
  // Round the head start bonus to whole numbers (it's 10% of SQC earned)
  const headStartBonus = hasPremiumCard && earnedStatus ? Math.round(currentTotals.totalProjectedSqc * 0.1) : 0;

  return {
    startingStatus: currentTotals.achievedStatusName,
    startingSqc: 0 + headStartBonus,
    startingAeroplanPoints: Math.round(currentTotals.totalProjectedPoints),
    hasPremiumCard,
    appliedHeadStartBonus: headStartBonus,
  };
};

/**
 * Loads year data from localStorage.
 * @param {number} year - Year to load data for.
 * @returns {YearData} Year data or default if not found.
 */
export const loadYearDataFromLocal = (year: number): YearData => {
  const localData = localStorage.getItem(`aeroplanData_${year}`);
  return localData ? (JSON.parse(localData) as YearData) : { ...DEFAULT_YEAR_DATA };
};

/**
 * Loads trips from localStorage.
 * @returns {Trip[]} Array of trips or empty array if not found.
 */
export const loadTripsFromLocal = (): Trip[] => {
  const localTrips = localStorage.getItem("aeroplanTrips");
  return localTrips ? (JSON.parse(localTrips) as Trip[]) : [];
};

/**
 * Saves year data to localStorage.
 * @param {number} year - Year to save data for.
 * @param {YearData} data - Year data to save.
 */
export const saveYearDataToLocal = (year: number, data: YearData): void => {
  localStorage.setItem(`aeroplanData_${year}`, JSON.stringify(data));
};

/**
 * Saves trips to localStorage.
 * @param {Trip[]} trips - Array of trips to save.
 */
export const saveTripsToLocal = (trips: Trip[]): void => {
  localStorage.setItem("aeroplanTrips", JSON.stringify(trips));
};
