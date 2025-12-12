import React from "react";
import { formatNumber } from "@/utils";
import { useData } from "@/contexts";

export const ProgressBar: React.FC = () => {
  const { currentTotals } = useData();

  return (
    <div className="flex flex-col gap-3 mt-8 mb-14">
      {currentTotals.achievedStatusName === "Super Elite" ? (
        <div className="text-center text-lg font-semibold text-green-600 pt-6">Super Elite Achieved!</div>
      ) : (
        <div className="pt-6">
          <div className="flex justify-between items-end text-base text-gray-600 mb-2">
            <span className="text-2xl font-semibold text-gray-600">
              Progress to {currentTotals.nextStatusInfo.name}
            </span>
            <span className="text-sm text-gray-600">
              {formatNumber(currentTotals.totalProjectedSqc)} / {formatNumber(currentTotals.nextStatusInfo.sqc)} SQC
            </span>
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
