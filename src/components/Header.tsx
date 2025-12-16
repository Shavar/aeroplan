import React from "react";
import { Logo, GoogleIcon } from "@/icons";

interface HeaderProps {
  userId: string | null;
  userDisplayName?: string | null;
  userEmail?: string | null;
  userPhotoURL?: string | null;
  isSyncing: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onOpenSettingsModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  userId,
  userDisplayName,
  userEmail,
  userPhotoURL,
  isSyncing,
  authError,
  onGoogleSignIn,
  onOpenSettingsModal,
}) => {
  return (
    <header className="bg-white/80 backdrop-blur-md sticky top-0 z-12 border border-gray-200 dark:border-subtle-dark">
      <div className="container mx-auto max-w-5xl px-2 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Logo />
        </div>
        <div className="flex items-center gap-4">
          {userId ? (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full">
              {isSyncing
                ? "Syncing local data to cloud..."
                : `Hi ${userDisplayName || userEmail?.split("@")[0] || "User"}, your data is synced!`}
            </span>
          ) : (
            <div className="flex items-center gap-3">
              {authError ? (
                <p className="text-center text-red-400 text-xs font-medium px-2 py-0.5 rounded-full">{authError}</p>
              ) : (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full">
                  Sign in to save your status progress and sync across devices.
                </span>
              )}

              <button
                onClick={onGoogleSignIn}
                className="relative inline-flex items-center hover:cursor-pointer justify-center h-10 px-5 bg-white border border-gray-300 rounded-full shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 transition-all duration-200 overflow-hidden"
                title="Sign in with Google"
              >
                <div className="absolute inset-0 bg-gray-100 opacity-0 hover:opacity-100 transition-opacity duration-200"></div>
                <div className="relative flex items-center gap-2">
                  <div className="w-4 h-4">
                    <GoogleIcon />
                  </div>
                  <span className="text-sm font-medium text-gray-700">Sign in</span>
                </div>
              </button>
            </div>
          )}
          {userId && userPhotoURL && (
            <button
              onClick={onOpenSettingsModal}
              className="flex items-center hover:cursor-pointer justify-center w-14 h-14 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              title={userId ? "Open Settings" : "User Profile"}
            >
              <img
                src={userPhotoURL}
                alt="Profile"
                className="w-14 h-14 rounded-full object-cover border-2 border-gray-200"
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
