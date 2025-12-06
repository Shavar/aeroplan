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
  const baseClasses =
    "w-full text-center px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2";
  const activeClasses = "bg-red-600 text-white shadow";
  const inactiveClasses = "bg-white text-gray-700 hover:bg-gray-50";

  return (
    <div className="grid grid-cols-2 gap-0.5 bg-gray-300 rounded-lg overflow-hidden shadow-sm">
      <button
        onClick={() => onSelectYear(currentYear)}
        className={`${baseClasses} rounded-l-lg ${selectedYear === currentYear ? activeClasses : inactiveClasses}`}
      >
        {currentYear} Plan
      </button>
      <button
        onClick={() => onSelectYear(nextYear)}
        className={`${baseClasses} rounded-r-lg ${selectedYear === nextYear ? activeClasses : inactiveClasses}`}
      >
        {nextYear} Plan
      </button>
    </div>
  );
};
