import React from "react";

/**
 * Component with buttons to toggle between years.
 */
interface YearToggleProps {
  currentYear: number;
  nextYear: number;
  selectedYear: number;
  onSelectYear: (year: number) => void;
}

export const YearToggle: React.FC<YearToggleProps> = ({ currentYear, nextYear, selectedYear, onSelectYear }) => {
  const baseClasses = "relative px-8 py-2 rounded-full text-sm font-semibold hover:cursor-pointer";
  const activeClasses = "text-white bg-red-600 shadow-lg transition-all transform hover:scale-105 z-10";
  const inactiveClasses =
    "px-8 py-2 rounded-full text-sm font-medium text-slate-500 hover:text-red-600 transition-colors";

  return (
    <div className="flex justify-center">
      <div className="bg-white p-1.5 rounded-full shadow-soft inline-flex items-center relative">
        <button
          onClick={() => onSelectYear(currentYear)}
          className={`${baseClasses} ${selectedYear === currentYear ? activeClasses : inactiveClasses}`}
        >
          {currentYear}
        </button>
        <button
          onClick={() => onSelectYear(nextYear)}
          className={`${baseClasses} ${selectedYear === nextYear ? activeClasses : inactiveClasses}`}
        >
          {nextYear}
        </button>
      </div>
    </div>
  );
};
