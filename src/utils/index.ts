import type { StatusName, FareName, CalculatedTripFields } from "@/types";
import { STATUS_LEVELS, FARE_MULTIPLIERS } from "@/constants";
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

  const calculatedSqc = baseFare * sqcMultiplier;
  // Aeroplan points are earned on all fares, including Basic, based on status multiplier
  const calculatedPoints = baseFare * pointsMultiplier;

  return { calculatedSqc, calculatedPoints };
};

/**
 * Formats a number with commas.
 * @param {number} value - The number to format.
 * @returns {string} A comma-separated string.
 */
export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("en-US").format(value);
};
