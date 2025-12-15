import React, { useState } from "react";
import type { TripWithCalculations, Trip, FareName } from "@/types";
import { FARE_OPTIONS, MODAL_OVERLAY_CLASS } from "@/constants";
import { calculateTripEarnings } from "@/utils";
import { useAppState, useData } from "@/contexts";

/**
 * Modal form for adding or editing a trip.
 */
interface TripModalProps {
  trip: Trip | null;
  onClose: () => void;
  onSave: (trip: TripWithCalculations) => void;
}
interface TripModalState {
  destination: string;
  travelDate: string;
  fareType: FareName;
  baseFare: string | number;
}

export const TripModal: React.FC<TripModalProps> = ({ trip, onClose, onSave }) => {
  const { selectedYear } = useAppState();
  const { currentYearData } = useData();
  const currentStatus = currentYearData.startingStatus;

  const getTodayString = () => new Date().toISOString().split("T")[0];

  const getDefaultDate = () => {
    if (trip?.travelDate) {
      return trip.travelDate;
    }
    const today = getTodayString();
    const currentYear = new Date().getFullYear();

    if (selectedYear === currentYear) {
      // If today is in the current year, use it
      return today;
    } else {
      // Otherwise, default to Jan 1st of the selected year
      return `${selectedYear}-01-01`;
    }
  };

  const [formData, setFormData] = useState<TripModalState>({
    destination: trip?.destination || "",
    travelDate: getDefaultDate(),
    fareType: trip?.fareType || FARE_OPTIONS[1], // Default to Standard
    baseFare: trip?.baseFare || "",
  });

  // Set min/max dates for the date picker based on the selected year
  const minDate = `${selectedYear}-01-01`;
  const maxDate = `${selectedYear}-12-31`;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "fareType" ? (value as FareName) : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const baseFareNum = Number(formData.baseFare) || 0;
    const { calculatedSqc, calculatedPoints } = calculateTripEarnings(
      baseFareNum,
      formData.fareType,
      currentStatus // Pass the year's STARTING status
    );

    onSave({
      destination: formData.destination,
      travelDate: formData.travelDate,
      fareType: formData.fareType,
      baseFare: baseFareNum,
      id: trip?.id, // Pass id back if it exists (for editing)
      calculatedSqc: calculatedSqc,
      calculatedPoints: calculatedPoints,
    });
  };

  return (
    <div className={MODAL_OVERLAY_CLASS} onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="flex justify-between items-center p-6 border-b">
            <h2 className="text-xl font-semibold">{trip ? "Edit Trip" : "Add New Trip"}</h2>
            <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 hover:cursor-pointer">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label htmlFor="destination" className="block text-sm font-medium text-gray-700 mb-1">
                Destination
              </label>
              <input
                type="text"
                name="destination"
                id="destination"
                value={formData.destination}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
                placeholder="e.g., London (LHR)"
              />
            </div>

            <div>
              <label htmlFor="travelDate" className="block text-sm font-medium text-gray-700 mb-1">
                Travel Date
              </label>
              <input
                type="date"
                name="travelDate"
                id="travelDate"
                value={formData.travelDate}
                onChange={handleChange}
                required
                min={minDate}
                max={maxDate}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                The trip will be added to your <span className="font-semibold">{selectedYear}</span> plan.
              </p>
            </div>

            <div>
              <label htmlFor="fareType" className="block text-sm font-medium text-gray-700 mb-1">
                Fare Type
              </label>
              <select
                name="fareType"
                id="fareType"
                value={formData.fareType}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              >
                {FARE_OPTIONS.map((fare) => (
                  <option key={fare} value={fare}>
                    {fare}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="baseFare" className="block text-sm font-medium text-gray-700 mb-1">
                Air Transportation Charges
              </label>
              <input
                type="number"
                name="baseFare"
                id="baseFare"
                value={formData.baseFare}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
                placeholder="0.00"
              />
              <p className="text-xs text-gray-500 mt-1">
                Base fare + carrier surcharges. Used to calculate SQC and Points.
              </p>
            </div>
          </div>

          <div className="p-6 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full shadow-lg bg-white text-gray-700 text-sm font-medium border border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 hover:cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-full shadow-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 hover:cursor-pointer"
            >
              {trip ? "Save Changes" : "Add Trip"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
