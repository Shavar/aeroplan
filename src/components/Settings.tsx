import React from "react";
import type { StatusName, YearData } from "@/types";
import { STATUS_OPTIONS } from "@/constants";
import { formatNumber } from "@/utils";
import { ToggleSwitch } from "@/components";

/**
 * Form for setting current status and SQC for the selected year.
 * This component no longer has its own card wrapper.
 */
interface CurrentStatusFormProps {
  currentYearData: YearData & { appliedHeadStartBonus?: number };
  onStartingDataChange: (newData: YearData) => void;
  selectedYear: number;
  isEditable: boolean;
  currentYear: number;
}

export const CurrentStatusForm: React.FC<CurrentStatusFormProps> = ({
  currentYearData,
  onStartingDataChange,
  selectedYear,
  isEditable,
  currentYear,
}) => {
  const { startingStatus, startingSqc, startingAeroplanPoints, hasPremiumCard, appliedHeadStartBonus } =
    currentYearData;

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, startingStatus: e.target.value as StatusName });
  };

  const handleSqcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, startingSqc: e.target.valueAsNumber || 0 });
  };

  const handlePointsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, startingAeroplanPoints: e.target.valueAsNumber || 0 });
  };

  const handleCardToggle = (isChecked: boolean) => {
    if (!isEditable) return;
    onStartingDataChange({ ...currentYearData, hasPremiumCard: isChecked });
  };

  const inputClasses =
    "w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500";
  const disabledClasses = "bg-gray-100 cursor-not-allowed";
  const showBonusIndicator = !isEditable && appliedHeadStartBonus && appliedHeadStartBonus > 0;

  return (
    <>
      <h2 className="text-lg font-semibold mb-4">Starting Status for {selectedYear}</h2>
      {!isEditable && (
        <p className="text-sm text-yellow-800 bg-yellow-100 p-3 rounded-md mb-4">
          The starting status for {selectedYear} is automatically calculated from your {currentYear} plan.
        </p>
      )}
      <div className="space-y-4">
        <div>
          <label htmlFor="currentStatus" className="block text-sm font-medium text-gray-700 mb-1">
            Starting Status
          </label>
          <select
            id="currentStatus"
            value={startingStatus}
            onChange={handleStatusChange}
            disabled={!isEditable}
            className={`${inputClasses} ${!isEditable ? disabledClasses : ""}`}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Your starting status determines your Aeroplan points multiplier for {selectedYear}.
          </p>
        </div>
        <div>
          <label htmlFor="currentSqc" className="block text-sm font-medium text-gray-700 mb-1">
            <span className="flex items-center gap-1.5">
              <span>Starting SQC</span>
              {showBonusIndicator && (
                <span
                  className="text-xs font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full"
                  title={`+${formatNumber(appliedHeadStartBonus)} SQC Head Start bonus`}
                >
                  +10%
                </span>
              )}
            </span>
          </label>
          <input
            type="number"
            id="currentSqc"
            value={startingSqc}
            onChange={handleSqcChange}
            disabled={!isEditable}
            placeholder="e.g., 5000"
            className={`${inputClasses} ${!isEditable ? disabledClasses : ""}`}
          />
        </div>
        <div>
          <label htmlFor="currentAeroplanPoints" className="block text-sm font-medium text-gray-700 mb-1">
            Starting Aeroplan Points
          </label>
          <input
            type="number"
            id="currentAeroplanPoints"
            value={startingAeroplanPoints}
            onChange={handlePointsChange}
            disabled={!isEditable}
            placeholder="e.g., 50000"
            className={`${inputClasses} ${!isEditable ? disabledClasses : ""}`}
          />
        </div>

        {/* --- NEW Toggle Switch --- */}
        <div className="border-t pt-4 mt-4">
          <ToggleSwitch
            label="Aeroplan Premium Credit Card"
            checked={hasPremiumCard || false}
            onChange={handleCardToggle}
            disabled={!isEditable}
          />
          <p className="text-xs text-gray-500 mt-2">
            If enabled, and you earn an Elite Status this year, a 10% bonus (based on your total projected SQC) will be
            added to your Next Year's starting SQC.
          </p>
        </div>
      </div>
    </>
  );
};
