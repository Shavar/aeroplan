import React from "react";
import { MODAL_OVERLAY_CLASS } from "@/constants";

/**
 * A custom confirmation modal for deleting trips.
 */
interface ConfirmDeleteProps {
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDelete: React.FC<ConfirmDeleteProps> = ({ onCancel, onConfirm }) => {
  return (
    <div className={MODAL_OVERLAY_CLASS}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
        <div className="p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
              <span className="material-symbols-outlined text-red-600">warning</span>
            </div>
            <div className="ml-4 text-left">
              <h3 className="text-lg leading-6 font-medium text-gray-900">Delete Trip</h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete this trip? This action cannot be undone.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 rounded-b-lg">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-full shadow-lg bg-white text-gray-700 text-sm font-medium border border-gray-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className=" px-4 py-2 rounded-full shadow-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};
