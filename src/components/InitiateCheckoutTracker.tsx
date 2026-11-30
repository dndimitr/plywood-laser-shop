"use client";

import { useEffect, useRef } from "react";
import { META_CONSENT_EVENT, trackInitiateCheckout } from "@/lib/tracking-client";

type Props = {
  value: number;
  contentIds: string[];
  numItems: number;
  gaId?: string | null;
};

/** Fires Meta InitiateCheckout and GA4 begin_checkout once consent and gtag are ready. */
export function InitiateCheckoutTracker({
  value,
  contentIds,
  numItems,
  gaId,
}: Props) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current || value <= 0) return;
    let cancelled = false;

    async function fire() {
      if (sent.current || cancelled) return;
      const result = await trackInitiateCheckout({
        value,
        contentIds,
        numItems,
        gaId,
      });
      if (result.ga4) sent.current = true;
    }

    void fire();
    const onConsent = () => void fire();
    window.addEventListener(META_CONSENT_EVENT, onConsent);
    const t = window.setInterval(() => void fire(), 900);
    const stop = window.setTimeout(() => window.clearInterval(t), 20000);
    return () => {
      cancelled = true;
      window.removeEventListener(META_CONSENT_EVENT, onConsent);
      window.clearInterval(t);
      window.clearTimeout(stop);
    };
  }, [value, contentIds, numItems, gaId]);

  return null;
}
