import React from "react";
import type { Trip } from "@/types";
import { formatNumber } from "@/utils";

/**
 * Displays a single trip item.
 */
interface TripItemProps {
  trip: Trip;
  cumulativeSqc: number;
  cumulativePoints: number;
  onEdit: (trip: Trip) => void;
  onDelete: (id: string) => void;
  onShowInfo: (trip: Trip) => void;
}

export const TripItem: React.FC<TripItemProps> = ({
  trip,
  cumulativeSqc,
  cumulativePoints,
  onEdit,
  onDelete,
  onShowInfo,
}) => {
  return (
    <div className="border border-gray-200 rounded-2xl p-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
        <div className="flex-1 mb-3 sm:mb-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
              {new Date(trip.travelDate).toLocaleDateString("en-US", {
                timeZone: "UTC",
                month: "short",
                day: "numeric",
              })}
            </span>
            <h3 className="text-lg font-semibold text-gray-900">{trip.destination}</h3>
          </div>
          <p className="text-sm text-gray-600 mt-1">{trip.fareType}</p>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="text-right flex-1 sm:flex-auto">
            <div className="text-lg font-bold text-red-600">+{formatNumber(trip.calculatedSqc)}</div>
            <div className="text-xs text-gray-500">SQC</div>
          </div>
          <div className="text-right flex-1 sm:flex-auto">
            <div className="text-lg font-bold text-gray-800">+{formatNumber(trip.calculatedPoints)}</div>
            <div className="text-xs text-gray-500">Points</div>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => onShowInfo(trip)}
              className="p-2 text-gray-500 hover:text-blue-600 hover:cursor-pointer"
              aria-label="Show calculation info"
            >
              <span className="material-symbols-outlined !text-lg">info</span>
            </button>
            <button
              onClick={() => onEdit(trip)}
              className="p-2 text-gray-500 hover:text-blue-600 hover:cursor-pointer "
              aria-label="Edit trip"
            >
              <span className="material-symbols-outlined !text-lg">edit_square</span>
            </button>
            <button
              onClick={() => onDelete(trip.id)}
              className="p-2 text-gray-500 hover:text-red-600 hover:cursor-pointer "
              aria-label="Delete trip"
            >
              <span className="material-symbols-outlined !text-lg">delete</span>
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-100 mt-3 pt-3 space-y-1">
        <p className="text-sm text-gray-600 font-medium">As of this trip:</p>
        <p className="text-sm text-gray-800 ml-2">
          - Total SQC: <span className="font-semibold">{formatNumber(cumulativeSqc)}</span>
        </p>
        <p className="text-sm text-gray-800 ml-2">
          - Total Points: <span className="font-semibold">{formatNumber(cumulativePoints)}</span>
        </p>
      </div>
    </div>
  );
};
