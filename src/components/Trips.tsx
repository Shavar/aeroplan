import React from "react";
import type { Trip } from "@/types";
import { TripItem } from "./TripItem";
import { PlusIcon } from "@/icons";
import { useData } from "@/contexts";

/**
 * Displays the list of upcoming trips for the selected year.
 */
interface TripListProps {
  onAddTrip: () => void;
  onEditTrip: (trip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onShowInfo: (trip: Trip) => void;
}

export const Trips: React.FC<TripListProps> = ({ onAddTrip, onEditTrip, onDeleteTrip, onShowInfo }) => {
  const { sortedTripsForYear, currentYearData } = useData();

  let cumulativeSqc = Number(currentYearData.startingSqc) || 0;
  let cumulativePoints = Number(currentYearData.startingAeroplanPoints) || 0;

  return (
    <>
      <div className="flex justify-between items-end mb-4">
        <div className="flex flex-1 flex-col align-end">
          <div className="text-2xl font-semibold text-gray-600 md-4">Upcoming Trips</div>
          <div className="text-sm text-gray-600">
            Plan your trips to reach your desired status by the end of the year.
          </div>
        </div>
        <button
          onClick={onAddTrip}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          <PlusIcon />
          Add Trip
        </button>
      </div>
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex justify-between items-center mb-4"></div>
        <div className="space-y-4">
          {sortedTripsForYear.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No trips added for this year.</p>
          ) : (
            sortedTripsForYear.map((trip) => {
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
    </>
  );
};
