import React from "react";
import type { Trip } from "@/types";
import { TripItem } from "./TripItem";
import { PlusIcon } from "@/icons";
/**
 * Displays the list of upcoming trips for the selected year.
 */
interface TripListProps {
  trips: Trip[];
  currentSqc: number;
  currentAeroplanPoints: number;
  onAddTrip: () => void;
  onEditTrip: (trip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onShowInfo: (trip: Trip) => void;
}

export const Trips: React.FC<TripListProps> = ({
  trips,
  currentSqc,
  currentAeroplanPoints,
  onAddTrip,
  onEditTrip,
  onDeleteTrip,
  onShowInfo,
}) => {
  let cumulativeSqc = currentSqc;
  let cumulativePoints = currentAeroplanPoints;

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Upcoming Trips</h2>
        <button
          onClick={onAddTrip}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          <PlusIcon />
          Add Trip
        </button>
      </div>
      <div className="space-y-4">
        {trips.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No trips added for this year.</p>
        ) : (
          trips.map((trip) => {
            cumulativeSqc += trip.calculatedSqc;
            cumulativePoints += trip.calculatedPoints;
            return (
              <TripItem
                key={trip.id}
                trip={trip}
                cumulativeSqc={cumulativeSqc}
                cumulativePoints={cumulativePoints}
                onEdit={onEditTrip}
                onDelete={onDeleteTrip}
                onShowInfo={onShowInfo} // Pass handler down
              />
            );
          })
        )}
      </div>
    </div>
  );
};
