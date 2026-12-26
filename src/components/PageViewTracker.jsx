import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { analyticsEnabled, shouldTrackPath } from "../data/analyticsTrack.js";
import { trackPageView } from "../services/analyticsService.js";

export default function PageViewTracker() {
  const location = useLocation();

  useEffect(() => {
    if (!analyticsEnabled()) return undefined;
    if (!shouldTrackPath(location.pathname)) return undefined;
    void trackPageView(location.pathname);
    return undefined;
  }, [location.pathname]);

  return null;
}
