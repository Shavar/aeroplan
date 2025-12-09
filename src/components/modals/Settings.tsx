import React from "react";
import type { YearData } from "@/types";
import { CurrentStatusForm } from "@/components";
import { XIcon } from "@/icons";
import { useAppState, useData } from "@/contexts";

/**
 * NEW Modal component for settings.
 */
interface SettingsProps {
  onClose: () => void;
  onStartingDataChange: (newData: YearData) => void;
  onSignOut: () => void;
  userId: string | null;
  envProvidedAuth: boolean;
}

export const Settings: React.FC<SettingsProps> = ({
  onClose,
  onStartingDataChange,
  onSignOut,
  userId,
  envProvidedAuth,
}) => {
  const { selectedYear, currentYear } = useAppState();
  const { currentYearData } = useData();
  const isEditable = selectedYear === currentYear;
  const isLoggedIn = !!userId;

  return (
    <div
      className="fixed inset-0 z-10 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold">Settings</h2>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <XIcon />
          </button>
        </div>

        {/* Render the existing form inside the modal body */}
        <div className="p-6">
          <CurrentStatusForm
            currentYearData={currentYearData}
            onStartingDataChange={onStartingDataChange}
            selectedYear={selectedYear}
            isEditable={isEditable}
            currentYear={currentYear}
          />

          {/* Sign Out Button */}
          {isLoggedIn && !envProvidedAuth && (
            <div className="border-t pt-6 mt-6">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full px-4 py-2 bg-gray-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                Sign Out
              </button>
              <p className="text-xs text-gray-500 mt-2 text-center">
                You will be signed out and your data will be loaded from this browser's local storage (Guest Mode).
              </p>
            </div>
          )}
          {envProvidedAuth && (
            <p className="text-sm text-gray-500 mt-4 text-center">You are signed in through your environment.</p>
          )}
        </div>

        <div className="p-6 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
