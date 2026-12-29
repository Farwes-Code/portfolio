"use client";

import { useEffect } from "react";
import { qualityTier } from "@/lib/quality";

/** Tags <html> with the device tier, so CSS can calm things down on slow machines. */
export function QualityMarker() {
  useEffect(() => {
    document.documentElement.dataset.qualityTier = qualityTier();
  }, []);
  return null;
}
