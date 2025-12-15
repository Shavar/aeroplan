import React from "react";
import { formatNumber } from "@/utils";
import { useAppState, useData } from "@/contexts";

/**
 * Displays the projected status and progress bar for the selected year.
 */
interface StatusProps {
  handleOpenSettingsModal: () => void;
}

export const Status: React.FC<StatusProps> = ({ handleOpenSettingsModal }) => {
  const { selectedYear, currentYear, nextYear } = useAppState();
  const { currentYearData, currentTotals } = useData();

  const labels = {
    current: {
      heading: "Current Status & Balances",
      description: `Your current status and balances for ${currentYear}. Keep this updated with the balance of your Aeroplan activity.`,
    },
    next: {
      heading: "Status",
      description: `Projected starting Elite status and balances for ${nextYear} based on your ${currentYear} balance and planned trips.`,
    },
  };

  const isCurrentYear = selectedYear === currentYear;
  const currentLabels = isCurrentYear ? labels.current : labels.next;
  const showBonusIndicator = selectedYear !== currentYear && (currentYearData.appliedHeadStartBonus || 0) > 0;

  const sqc = Number(currentYearData.startingSqc) || 0;
  const points = Number(currentYearData.startingAeroplanPoints) || 0;
  const appliedHeadStartBonus = currentYearData.appliedHeadStartBonus || 0;

  return (
    <div className="bg-white dark:bg-surface-dark rounded-3xl shadow-soft dark:shadow-none dark:border dark:border-subtle-dark overflow-hidden relative my-8">
      <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
        <svg className="w-64 h-64 text-primary fill-current transform rotate-12" viewBox="0 0 24 24">
          <path d="M12,2C6.48,2,2,6.48,2,12s4.48,10,10,10s10-4.48,10-10S17.52,2,12,2z M12.88,16.5l0.66-2.2 c0.66,0.22,1.32,0.44,1.98,0.66l-0.88-2.64c0.88,0.22,1.76,0.22,2.42,0.22c-1.32-1.1-2.64-1.98-3.96-3.08l-1.32,1.98 c0-1.1-0.22-2.2-0.22-3.3c-0.22,1.1-0.22,2.2-0.22,3.3l-1.32-1.98c-1.32,1.1-2.64,1.98-3.96,3.08c0.66,0,1.54,0,2.42-0.22 l-0.88,2.64c0.66-0.22,1.32-0.44,1.98-0.66L11.12,16.5C11.12,16.5,12.88,16.5,12.88,16.5z"></path>
        </svg>
      </div>
      <div className="p-8 lg:p-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-8">
            <div>
              <div className="flex justify-between items-start mb-2">
                <h2 className="text-gray-600 font-semibold text-2xl">{currentLabels.heading}</h2>
              </div>
              <p className="text-gray-600 text-sm font-normal leading-normal">{currentLabels.description}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-6 bg-gray-50 dark:bg-black/20 rounded-2xl border border-transparent dark:border-subtle-dark hover:border-primary/20 transition duration-300">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                  Elite Status
                </p>
                <p className="text-3xl text-primary">{currentYearData.startingStatus}</p>
              </div>
              <div className="p-6 bg-gray-50 dark:bg-black/20 rounded-2xl border border-transparent dark:border-subtle-dark hover:border-primary/20 transition duration-300">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                  <span>SQC</span>
                  {showBonusIndicator && (
                    <span
                      className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full"
                      title={`+${formatNumber(appliedHeadStartBonus)} SQC Head Start bonus`}
                    >
                      +10%
                    </span>
                  )}
                </p>
                <p className="text-3xl text-gray-900 dark:text-white">{formatNumber(sqc)}</p>
              </div>
              <div className="p-6 bg-gray-50 dark:bg-black/20 rounded-2xl border border-transparent dark:border-subtle-dark hover:border-primary/20 transition duration-300">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                  Points
                </p>
                <p className="text-3xl text-gray-900 dark:text-white">{formatNumber(points)}</p>
              </div>
            </div>

            <button
              onClick={handleOpenSettingsModal}
              disabled={!isCurrentYear}
              className={`group bg-white dark:bg-gray-800 border px-4 py-2 rounded-full shadow-lg font-medium text-sm transition-all duration-300 shadow-sm flex items-center gap-2 hover:cursor-pointer ${
                isCurrentYear
                  ? "border-red-600 text-red-600 bg-red-600 hover:text-white hover:bg-red-700 hover:bg-red-600 focus:ring-red-500 hover:shadow-glow "
                  : "border-gray-300 text-gray-500 cursor-not-allowed"
              }`}
            >
              <span className="material-icons-round text-lg group-hover:rotate-180 transition-transform">sync</span>
              Update Elite Status
            </button>
          </div>
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-gray-50/50 dark:bg-black/20 rounded-2xl border border-gray-200 dark:border-subtle-dark">
            <div className="w-full text-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Progress to {currentTotals.nextStatusInfo.name}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {formatNumber(currentTotals.totalProjectedSqc)} / {formatNumber(currentTotals.nextStatusInfo.sqc)} SQC
              </p>
            </div>
            <div className="relative w-56 h-56">
              <svg className="circular-chart text-primary w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="circle-bg"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                ></path>
                <path
                  className="circle stroke-current"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  stroke-dasharray={`${currentTotals.progressToNextStatus}, 100`}
                ></path>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-display font-bold text-gray-900 dark:text-white">{`${Math.round(currentTotals.progressToNextStatus)}%`}</span>
                <span className="text-xs text-gray-400 uppercase tracking-widest mt-1">Completed</span>
              </div>
            </div>
            <div className="mt-6 text-center text-xs text-gray-400">
              {formatNumber(currentTotals.nextStatusInfo.sqc - currentTotals.totalProjectedSqc)} SQC to reach next tier
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
