import React from "react";
import type { StatusName } from "@/types";
import { formatNumber } from "@/utils";

interface HeaderProps {
  sqc: number;
  points: number;
  statusName: StatusName;
  onUpdateStatusClick: () => void;
  selectedYear: number;
  currentYear: number;
  appliedHeadStartBonus: number;
}

export const Header: React.FC<HeaderProps> = ({
  sqc,
  points,
  statusName,
  onUpdateStatusClick,
  selectedYear,
  currentYear,
  appliedHeadStartBonus,
}) => {
  const statusLabel = selectedYear === currentYear ? "Current Status" : "Starting Status";
  const sqcLabel = selectedYear === currentYear ? "Current SQC" : "Starting SQC";
  const pointsLabel = selectedYear === currentYear ? "Current Points" : "Starting Points";
  const showBonusIndicator = selectedYear !== currentYear && appliedHeadStartBonus > 0;

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-4 flex-1">
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{statusLabel}</div>
            <div className="text-2xl font-bold text-red-600">{statusName}</div>
          </div>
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
          <div className="text-center md:text-left">
            <div className="text-sm text-gray-600">{pointsLabel}</div>
            <div className="text-2xl font-bold text-gray-900">{formatNumber(points)}</div>
          </div>
        </div>
        <div className="flex-shrink-0 w-full md:w-auto">
          <button
            onClick={onUpdateStatusClick}
            className="w-full md:w-auto px-4 py-2 bg-white text-gray-700 text-sm font-medium rounded-md border border-gray-300 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Update Starting Status
          </button>
        </div>
      </div>
    </div>
  );
};
