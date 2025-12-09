import React from "react";
import { formatNumber } from "@/utils";
import { YearToggle } from "@/components";
import { useAppState, useData } from "@/contexts";

/**
 * Displays the projected status and progress bar for the selected year.
 */
export const StatusTracker: React.FC = () => {
  const { selectedYear, currentYear, nextYear, setSelectedYear } = useAppState();
  const { currentTotals } = useData();

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="text-lg font-semibold pb-2 text-gray-600">Projected</div>
      <YearToggle
        currentYear={currentYear}
        nextYear={nextYear}
        selectedYear={selectedYear}
        onSelectYear={setSelectedYear}
      />

      <div className="mt-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-left">
            <div className="text-sm text-gray-600">SQC</div>
            <div className="text-3xl font-bold text-red-600">{formatNumber(currentTotals.totalProjectedSqc)}</div>
          </div>
          <div className="text-left">
            <div className="text-sm text-gray-600">Points</div>
            <div className="text-3xl font-bold text-gray-900">{formatNumber(currentTotals.totalProjectedPoints)}</div>
          </div>
        </div>

        <div className="text-center text-lg font-semibold text-gray-700">
          Status: <span className="text-red-600">{currentTotals.achievedStatusName}</span>
        </div>
      </div>

      {/* --- Progress Bar --- */}
      {currentTotals.achievedStatusName === "Super Elite" ? (
        <div className="text-center text-lg font-semibold text-green-600 pt-6">Super Elite Achieved!</div>
      ) : (
        <div className="pt-6">
          <div className="flex justify-between text-sm font-medium text-gray-600 mb-1">
            <span>Progress to {currentTotals.nextStatusInfo.name}</span>
            <span>{formatNumber(currentTotals.nextStatusInfo.sqc)} SQC</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className="bg-red-600 h-4 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${currentTotals.progressToNextStatus}%` }}
            ></div>
          </div>
          <div className="text-right text-sm text-gray-600 mt-1">{Math.round(currentTotals.progressToNextStatus)}%</div>
        </div>
      )}
    </div>
  );
};

export default StatusTracker;
