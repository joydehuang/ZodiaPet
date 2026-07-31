import { MemoryProductId } from "@/lib/memory";
import type { MemoryFeedbackChoice } from "@/lib/memories/feedback";

export type MemoryEventName =
  | "offer_viewed"
  | "checkout_intent"
  | "share_menu_opened"
  | "social_share"
  | "purchase_completed"
  | "free_unlock_started"
  | "free_unlock_completed"
  | "feedback_submitted";

export type SocialChannel =
  | "native"
  | "x"
  | "facebook"
  | "instagram"
  | "tiktok"
  | "youtube"
  | "pinterest"
  | "reddit"
  | "copy_link";

export interface ReferralContext {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  referralCode: string | null;
  referrer: string | null;
  landingPath: string | null;
}

export interface MemoryMonetizationEvent {
  event: MemoryEventName;
  memoryId?: string;
  companion?: string;
  product?: MemoryProductId;
  channel?: SocialChannel;
  feedback?: MemoryFeedbackChoice;
  occurredAt: string;
  referral: ReferralContext;
}

const QUEUE_KEY = "zodiapet-memory-analytics-queue";
const REFERRAL_KEY = "zodiapet-referral-context";

function emptyReferral(): ReferralContext {
  return {
    source: null,
    medium: null,
    campaign: null,
    referralCode: null,
    referrer: null,
    landingPath: null,
  };
}

export function getReferralContext(): ReferralContext {
  if (typeof window === "undefined") return emptyReferral();

  const params = new URLSearchParams(window.location.search);
  const captured: ReferralContext = {
    source: params.get("utm_source"),
    medium: params.get("utm_medium"),
    campaign: params.get("utm_campaign"),
    referralCode: params.get("ref"),
    referrer: document.referrer || null,
    landingPath: `${window.location.pathname}${window.location.search}`,
  };
  const hasAttribution = Object.entries(captured).some(
    ([key, value]) => key !== "landingPath" && Boolean(value),
  );

  if (hasAttribution) {
    try {
      localStorage.setItem(REFERRAL_KEY, JSON.stringify(captured));
    } catch {
      // Attribution must never interrupt the product experience.
    }
    return captured;
  }

  try {
    const stored = localStorage.getItem(REFERRAL_KEY);
    return stored ? (JSON.parse(stored) as ReferralContext) : captured;
  } catch {
    return captured;
  }
}

export function trackMemoryEvent(
  input: Omit<MemoryMonetizationEvent, "occurredAt" | "referral">,
) {
  const event: MemoryMonetizationEvent = {
    ...input,
    occurredAt: new Date().toISOString(),
    referral: getReferralContext(),
  };
  if (typeof window === "undefined") return event;

  try {
    const stored = localStorage.getItem(QUEUE_KEY);
    const queue = stored
      ? (JSON.parse(stored) as MemoryMonetizationEvent[])
      : [];
    localStorage.setItem(
      QUEUE_KEY,
      JSON.stringify([...queue.slice(-99), event]),
    );
  } catch {
    // Analytics must never interrupt the memory or sharing experience.
  }

  window.dispatchEvent(
    new CustomEvent("zodiapet:memory-event", { detail: event }),
  );
  return event;
}
