import React from "react";
import type { StatusName, StatusLevel } from "@/types";
import { formatNumber } from "@/utils";
import { YearToggle } from "@/components";

/**
 * Displays the projected status and progress bar for the selected year.
 */
interface StatusTrackerProps {
  totalProjectedSqc: number;
  totalProjectedPoints: number;
  achievedStatusName: StatusName;
  nextStatusInfo: StatusLevel;
  progressToNextStatus: number;
  selectedYear: number;
  currentYear: number;
  nextYear: number;
  onSelectYear: (year: number) => void;
}

export const StatusTracker: React.FC<StatusTrackerProps> = ({
  totalProjectedSqc,
  totalProjectedPoints,
  achievedStatusName,
  nextStatusInfo,
  progressToNextStatus,
  selectedYear,
  currentYear,
  nextYear,
  onSelectYear,
}) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* Moved YearToggle here */}
      <YearToggle
        currentYear={currentYear}
        nextYear={nextYear}
        selectedYear={selectedYear}
        onSelectYear={onSelectYear}
      />

      {/* --- Projected Totals (MOVED BACK) --- */}
      <div className="mt-6 space-y-4">
        <h2 className="text-lg font-semibold">Projected Totals for {selectedYear}</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-sm text-gray-600">Projected SQC</div>
            <div className="text-3xl font-bold text-red-600">{formatNumber(totalProjectedSqc)}</div>
          </div>
          <div className="text-center">
            <div className="text-sm text-gray-600">Projected Points</div>
            <div className="text-3xl font-bold text-gray-900">{formatNumber(totalProjectedPoints)}</div>
          </div>
        </div>

        <div className="text-center text-lg font-semibold text-gray-700">
          Projected Status: <span className="text-red-600">{achievedStatusName}</span>
        </div>
      </div>

      {/* --- Progress Bar --- */}
      {achievedStatusName === "Super Elite" ? (
        <div className="text-center text-lg font-semibold text-green-600 pt-6">Super Elite Achieved!</div>
      ) : (
        <div className="pt-6">
          <h2 className="text-lg font-semibold mb-4">Progress to Next Status</h2>
          <div className="flex justify-between text-sm font-medium text-gray-600 mb-1">
            <span>Progress to {nextStatusInfo.name}</span>
            <span>{formatNumber(nextStatusInfo.sqc)} SQC</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className="bg-red-600 h-4 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressToNextStatus}%` }}
            ></div>
          </div>
          <div className="text-right text-sm text-gray-600 mt-1">{Math.round(progressToNextStatus)}%</div>
        </div>
      )}
    </div>
  );
};

export default StatusTracker;
