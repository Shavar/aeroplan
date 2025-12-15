import React from "react";
import type { Trip } from "@/types";
import { formatNumber } from "@/utils";
import { MODAL_OVERLAY_CLASS } from "@/constants";
import { FARE_MULTIPLIERS, STATUS_LEVELS } from "@/constants";
import { useData } from "@/contexts";

/**
 * NEW: Modal to show calculation details for a trip.
 */
interface InfoModalProps {
  trip: Trip;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ trip, onClose }) => {
  const { currentYearData } = useData();
  const startingStatus = currentYearData.startingStatus;

  const sqcMultiplier = FARE_MULTIPLIERS[trip.fareType] || 0;
  const pointsMultiplier = STATUS_LEVELS[startingStatus]?.pointsMultiplier || 1;

  return (
    <div className={MODAL_OVERLAY_CLASS} onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold">Trip Calculation</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 hover:cursor-pointer">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{trip.destination}</h3>
          <p className="text-sm text-gray-500 mb-4">
            {trip.fareType} on{" "}
            {new Date(trip.travelDate).toLocaleDateString("en-US", {
              timeZone: "UTC",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>

          <div className="space-y-4">
            {/* --- SQC Calculation --- */}
            <div>
              <h4 className="text-md font-semibold text-red-600 mb-2">SQC Calculation</h4>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Base Fare:</span>
                <span className="font-medium">${formatNumber(trip.baseFare)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Fare Multiplier ({trip.fareType}):</span>
                <span className="font-medium">x{sqcMultiplier}</span>
              </div>
              <div className="flex justify-between items-center text-lg font-bold text-red-600 border-t pt-2 mt-2">
                <span>Total SQC Earned:</span>
                <span>{formatNumber(trip.calculatedSqc)}</span>
              </div>
            </div>

            {/* --- Aeroplan Points Calculation --- */}
            <div>
              <h4 className="text-md font-semibold text-gray-900 mb-2">Aeroplan Points Calculation</h4>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Base Fare:</span>
                <span className="font-medium">${formatNumber(trip.baseFare)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Status Multiplier ({startingStatus}):</span>
                <span className="font-medium">x{pointsMultiplier}</span>
              </div>
              <div className="flex justify-between items-center text-lg font-bold text-gray-900 border-t pt-2 mt-2">
                <span>Total Points Earned:</span>
                <span>{formatNumber(trip.calculatedPoints)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-red-600 text-white text-sm font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 hover:cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
