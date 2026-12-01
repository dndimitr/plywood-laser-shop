import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { CONSENT_STORAGE_KEY } from "@/lib/seo-client";
import { UTM_STORAGE_KEY, trackViewItem } from "@/lib/tracking-client";

const GA_ID = "G-D35KHFP3RV";
const ADS_ID = "AW-18604434807";

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
};

function memoryStore(): Store {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      map.set(key, String(value));
    },
    removeItem: (key) => {
      map.delete(key);
    },
    clear: () => map.clear(),
  };
}

const calls: unknown[][] = [];
let gtag: ((...args: unknown[]) => void) | undefined;
let fbqCalls = 0;

function installBrowser() {
  const local = memoryStore();
  const session = memoryStore();
  gtag = (...args: unknown[]) => {
    calls.push(args);
  };
  fbqCalls = 0;
  Object.assign(globalThis, {
    localStorage: local,
    sessionStorage: session,
    window: {
      gtag,
      fbq: () => {
        fbqCalls += 1;
      },
      dataLayer: [] as unknown[],
    },
  });
}

function viewItemCalls() {
  return calls.filter(
    (args) => args[0] === "event" && args[1] === "view_item",
  );
}

beforeEach(() => {
  calls.length = 0;
  installBrowser();
});

test("sends view_item to the GA4 id with currency, value, and item fields", () => {
  localStorage.setItem(CONSENT_STORAGE_KEY, "accepted");
  sessionStorage.setItem(
    UTM_STORAGE_KEY,
    JSON.stringify({
      utm_source: "google",
      utm_medium: "cpc",
      utm_campaign: "spring",
      utm_content: "ad1",
      utm_term: "plywood",
      gclid: "gclid123",
    }),
  );

  const sent = trackViewItem({
    contentId: "drevo-surtse",
    contentName: "Дървено сърце",
    value: 24.5,
    gaId: GA_ID,
  });

  assert.equal(sent, true);
  assert.equal(fbqCalls, 0);
  const events = viewItemCalls();
  assert.equal(events.length, 1);
  assert.deepEqual(events[0]?.[2], {
    currency: "EUR",
    value: 24.5,
    items: [
      {
        item_id: "drevo-surtse",
        item_name: "Дървено сърце",
        quantity: 1,
        price: 24.5,
      },
    ],
    campaign_id: "spring",
    campaign: "spring",
    source: "google",
    medium: "cpc",
    term: "plywood",
    content: "ad1",
    gclid: "gclid123",
    send_to: GA_ID,
  });
  const routedToAds = calls.some((args) => {
    const payload = args[2];
    if (!payload || typeof payload !== "object") return false;
    return (payload as { send_to?: string }).send_to === ADS_ID;
  });
  assert.equal(routedToAds, false);
  assert.equal(
    calls.some((args) => args[0] === "config" || args[1] === "conversion"),
    false,
  );
});

test("does not fire without marketing consent", () => {
  localStorage.setItem(CONSENT_STORAGE_KEY, "rejected");
  const sent = trackViewItem({
    contentId: "drevo-surtse",
    contentName: "Дървено сърце",
    value: 24.5,
    gaId: GA_ID,
  });
  assert.equal(sent, false);
  assert.deepEqual(calls, []);
  assert.equal(fbqCalls, 0);
});

test("does not fire when gtag or the GA4 id is missing", () => {
  localStorage.setItem(CONSENT_STORAGE_KEY, "accepted");
  gtag = undefined;
  Object.assign(window, { gtag: undefined });
  assert.equal(
    trackViewItem({
      contentId: "drevo-surtse",
      contentName: "Дървено сърце",
      value: 10,
      gaId: GA_ID,
    }),
    false,
  );

  Object.assign(window, {
    gtag: (...args: unknown[]) => {
      calls.push(args);
    },
  });
  assert.equal(
    trackViewItem({
      contentId: "drevo-surtse",
      contentName: "Дървено сърце",
      value: 10,
      gaId: "  ",
    }),
    false,
  );
  assert.equal(
    trackViewItem({
      contentId: "   ",
      contentName: "Дървено сърце",
      value: 10,
      gaId: GA_ID,
    }),
    false,
  );
  assert.deepEqual(viewItemCalls(), []);
});

test("uses an explicit currency and can send again on a later view", () => {
  localStorage.setItem(CONSENT_STORAGE_KEY, "accepted");
  assert.equal(
    trackViewItem({
      contentId: "kutia",
      contentName: "Кутия",
      value: 18,
      currency: "EUR",
      gaId: `  ${GA_ID}  `,
    }),
    true,
  );
  assert.equal(
    trackViewItem({
      contentId: "kutia",
      contentName: "Кутия",
      value: 18,
      currency: "EUR",
      gaId: GA_ID,
    }),
    true,
  );
  const events = viewItemCalls();
  assert.equal(events.length, 2);
  const payload = events[0]?.[2] as { currency: string; send_to: string };
  assert.equal(payload.currency, "EUR");
  assert.equal(payload.send_to, GA_ID);
});

test("does nothing during SSR when window is missing", () => {
  const holder = globalThis as { window?: Window };
  const previous = holder.window;
  holder.window = undefined;
  try {
    assert.equal(
      trackViewItem({
        contentId: "kutia",
        contentName: "Кутия",
        value: 18,
        gaId: GA_ID,
      }),
      false,
    );
    assert.deepEqual(viewItemCalls(), []);
  } finally {
    holder.window = previous;
  }
});
