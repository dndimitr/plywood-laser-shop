"use client";

import { useEffect, useRef } from "react";
import { META_CONSENT_EVENT, trackViewItem } from "@/lib/tracking-client";

type Props = {
  contentId: string;
  contentName: string;
  value: number;
  currency?: string;
  /** GA4 measurement id. Empty skips the event. */
  gaId?: string | null;
};

/**
 * Fires GA4 `view_item` once per product page view, after marketing consent
 * and once `gtag` is available. Re-renders and a later `router.refresh()`
 * keep this instance mounted, so the ref blocks a second hit for the same
 * product. A new visit (remount, or a different product) can send again.
 */
export function ViewItemTracker({
  contentId,
  contentName,
  value,
  currency = "EUR",
  gaId,
}: Props) {
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    const measurementId = gaId?.trim();
    if (!measurementId) return;
    if (sentFor.current === contentId) return;

    let cancelled = false;
    let interval = 0;
    let stopTimer = 0;

    function stop() {
      window.clearInterval(interval);
      window.clearTimeout(stopTimer);
    }

    function fire() {
      if (cancelled || sentFor.current === contentId) return;
      const sent = trackViewItem({
        contentId,
        contentName,
        value,
        currency,
        gaId: measurementId,
      });
      if (!sent) return;
      sentFor.current = contentId;
      stop();
    }

    fire();
    if (cancelled || sentFor.current === contentId) return;

    window.addEventListener(META_CONSENT_EVENT, fire);
    interval = window.setInterval(fire, 800);
    stopTimer = window.setTimeout(stop, 20000);

    return () => {
      cancelled = true;
      window.removeEventListener(META_CONSENT_EVENT, fire);
      stop();
    };
  }, [contentId, contentName, value, currency, gaId]);

  return null;
}
