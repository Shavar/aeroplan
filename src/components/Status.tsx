import React from "react";
import { formatNumber } from "@/utils";
import { useAppState, useData } from "@/contexts";
import { InfoIcon } from "@/icons";

/**
 * Displays the projected status and progress bar for the selected year.
 */
interface StatusProps {
  handleOpenSettingsModal: () => void;
}

export const Status: React.FC<StatusProps> = ({ handleOpenSettingsModal }) => {
  const { selectedYear, currentYear, nextYear } = useAppState();
  const { currentYearData } = useData();

  const labels = {
    current: {
      heading: "Current Status & Balances",
      description: `Your current status and balances for ${currentYear}. Keep this updated with the balance of your Aeroplan activity.`,
      status: "Status",
      sqc: "Current SQC",
      points: "Current Points",
    },
    next: {
      heading: "Starting Status",
      description: `Projected starting Elite status and balances for ${nextYear} based on your ${currentYear} balance and planned trips.`,
      status: "Starting Status",
      sqc: "Starting SQC",
      points: "Starting Points",
    },
  };

  const isCurrentYear = selectedYear === currentYear;
  const currentLabels = isCurrentYear ? labels.current : labels.next;
  const showBonusIndicator = selectedYear !== currentYear && (currentYearData.appliedHeadStartBonus || 0) > 0;

  const sqc = Number(currentYearData.startingSqc) || 0;
  const points = Number(currentYearData.startingAeroplanPoints) || 0;
  const appliedHeadStartBonus = currentYearData.appliedHeadStartBonus || 0;

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
        <div className="flex flex-col gap-2">
          <p className="text-gray-600 font-semibold text-3xl font-black leading-tight tracking-[-0.033em]">
            {currentLabels.heading}
          </p>
          <p className="text-gray-600 text-sm font-normal leading-normal">{currentLabels.description}</p>
        </div>
        <div className="flex justify-end">
          <div className="flex-shrink-0 w-full md:w-auto">
            <button
              onClick={handleOpenSettingsModal}
              disabled={!isCurrentYear}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors ${
                isCurrentYear
                  ? "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500"
                  : "bg-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              <InfoIcon />
              Update Elite Status
            </button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-4 mb-6">
        <div className="flex-1 bg-white p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{currentLabels.status}</div>
            <div className="text-2xl font-bold text-red-600">{currentYearData.startingStatus}</div>
          </div>
        </div>
        <div className="flex-1 bg-white p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600 flex items-center justify-center md:justify-start gap-1.5">
              <span>{currentLabels.sqc}</span>
              {showBonusIndicator && (
                <span
                  className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full"
                  title={`+${formatNumber(appliedHeadStartBonus)} SQC Head Start bonus`}
                >
                  +10%
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(sqc)}</div>
          </div>
        </div>
        <div className="flex-1 bg-white p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{currentLabels.points}</div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(points)}</div>
          </div>
        </div>
      </div>
    </>
  );
};
