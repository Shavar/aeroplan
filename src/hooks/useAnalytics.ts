import { logEvent, type Analytics } from "firebase/analytics";
import { useMemo, useCallback } from "react";

interface AnalyticsEvents {
  // User actions
  tripCreated: (data: { destination?: string; tripType?: string }) => void;
  tripUpdated: (data: { tripId: string; field: string }) => void;
  tripDeleted: (data: { tripId: string }) => void;

  // Status tracking
  statusChecked: (data: { airline?: string; frequent?: boolean }) => void;
  statusEarned: (data: { status: string; airline: string }) => void;

  // App navigation
  pageView: (data: { page: string; user_type: string; user_id: string }) => void;

  // Settings
  settingsChanged: (data: { setting: string; value: string }) => void;
}

export function useAnalytics(analytics: Analytics | null): AnalyticsEvents {
  const logAnalyticsEvent = useCallback(
    (eventName: string, eventParams?: Record<string, string | number | boolean>) => {
      if (analytics) {
        try {
          logEvent(analytics, eventName, eventParams);
          console.log("Analytics event logged:", eventName, eventParams);
        } catch (error) {
          console.warn("Failed to log analytics event:", error);
        }
      }
    },
    [analytics]
  );

  return useMemo(
    () => ({
      tripCreated: (data) => logAnalyticsEvent("trip_created", data),
      tripUpdated: (data) => logAnalyticsEvent("trip_updated", data),
      tripDeleted: (data) => logAnalyticsEvent("trip_deleted", data),
      statusChecked: (data) => logAnalyticsEvent("status_checked", data),
      statusEarned: (data) => logAnalyticsEvent("status_earned", data),
      pageView: (data) => logAnalyticsEvent("page_view", data),
      settingsChanged: (data) => logAnalyticsEvent("settings_changed", data),
    }),
    [logAnalyticsEvent]
  );
}
