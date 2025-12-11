import React from "react";
import { formatNumber } from "@/utils";
import { useAppState, useData } from "@/contexts";
import { YearToggle } from "@/components";

/**
 * Displays the projected status and progress bar for the selected year.
 */

export const Status: React.FC = () => {
  const { selectedYear, currentYear, nextYear, setSelectedYear } = useAppState();
  const { currentYearData } = useData();

  const currentLabel = selectedYear === currentYear ? "Current Standing" : "Starting Status";
  const statusLabel = selectedYear === currentYear ? "Status" : "Starting Status";
  const sqcLabel = selectedYear === currentYear ? "Current SQC" : "Starting SQC";
  const pointsLabel = selectedYear === currentYear ? "Current Points" : "Starting Points";
  const showBonusIndicator = selectedYear !== currentYear && (currentYearData.appliedHeadStartBonus || 0) > 0;

  const sqc = Number(currentYearData.startingSqc) || 0;
  const points = Number(currentYearData.startingAeroplanPoints) || 0;
  const appliedHeadStartBonus = currentYearData.appliedHeadStartBonus || 0;

  return (
    <>
      <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
        <div className="flex flex-col gap-2">
          <p className="text-gray-600 font-semibold text-4xl font-black leading-tight tracking-[-0.033em]">
            {currentLabel}
          </p>
          <p className="text-gray-600 text-base font-normal leading-normal">Last synced: Just now</p>
        </div>
        <div className="flex justify-end">
          <YearToggle
            currentYear={currentYear}
            nextYear={nextYear}
            selectedYear={selectedYear}
            onSelectYear={setSelectedYear}
          />
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-4 mb-6">
        <div className="flex-1 bg-white p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{statusLabel}</div>
            <div className="text-2xl font-bold text-red-600">{currentYearData.startingStatus}</div>
          </div>
        </div>
        <div className="flex-1 bg-white p-6 rounded-lg shadow">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600 flex items-center justify-center md:justify-start gap-1.5">
              <span>{sqcLabel}</span>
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
            <div className="text-sm text-gray-600">{pointsLabel}</div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(points)}</div>
          </div>
        </div>
      </div>
    </>
  );
};
