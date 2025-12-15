import React from "react";
import { formatNumber } from "@/utils";
import { useAppState, useData } from "@/contexts";

/**
 * Displays the projected status and progress bar for the selected year.
 */
export const StatusTracker: React.FC = () => {
  const { selectedYear } = useAppState();
  const { currentTotals } = useData();

  return (
    <div className="bg-white p-8 rounded-3xl shadow-soft">
      <div className="text-2xl font-semibold text-gray-600">Projections for {selectedYear}</div>
      <div className="text-sm text-gray-600 mb-4">Estimated using status, balances, and trips.</div>
      <div className="flex flex-col justify-between">
        <div className="flex-1 bg-white mb-4 p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">Elite Status</div>
            <div className="text-2xl font-bold text-red-600">{currentTotals.achievedStatusName}</div>
          </div>
        </div>
        <div className="flex-1 bg-white mb-4 p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600 flex items-center justify-center md:justify-start gap-1.5">
              <span>Status Qualifying Credits</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(currentTotals.totalProjectedSqc)}</div>
          </div>
        </div>
        <div className="flex-1 bg-white mb-4 p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">Aeroplan Points</div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(currentTotals.totalProjectedPoints)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatusTracker;
