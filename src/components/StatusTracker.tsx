import React from "react";
import { formatNumber } from "@/utils";
import { GridItem } from "@/components";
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
      <div className="flex flex-col justify-between gap-4">
        <GridItem title="Elite Status" value={currentTotals.achievedStatusName} highlight />
        <GridItem title="SQC" value={formatNumber(currentTotals.totalProjectedSqc)} />
        <GridItem title="Points" value={formatNumber(currentTotals.totalProjectedPoints)} />
      </div>
    </div>
  );
};

export default StatusTracker;
