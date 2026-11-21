export const FLAG_INFO: Record<string, { label: string; why: string }> = {
  shortened_link: { label: "Shortened link", why: "The text has a link shortener, which hides where the link really goes." },
  external_link: { label: "Web link", why: "The text contains a web link." },
  offplatform_contact: { label: "WhatsApp / Telegram link", why: "The text points to another messaging app." },
  possible_duplicate: { label: "Similar to another seller's listing", why: "Title and description closely match a recent listing from a different seller." },
  duplicate_own: { label: "Repeat of the seller's own listing", why: "Very similar to another active listing from the same seller." },
  new_account_volume: { label: "New account, many listings", why: "A very new account posted several listings in a day." },
  multiple_reports: { label: "Reported by several people", why: "Three or more different people reported this account in 7 days." },
  bulk_messaging: { label: "Same message to many people", why: "The same message was sent to 5 or more people within an hour." },
};

export const ACTION_LABELS: Record<string, string> = {
  listing_approved: "Approved a listing", listing_rejected: "Rejected a listing", listing_removed: "Removed a listing",
  listing_restored: "Restored a listing", user_suspended: "Suspended a user", user_unsuspended: "Reactivated a user",
  review_hidden: "Hid a review", review_restored: "Restored a review",
  verification_approved: "Approved a verification", verification_rejected: "Rejected a verification", verification_revoked: "Removed a verification",
  promotion_payment_recorded: "Recorded a promotion payment", promotion_ended: "Ended or cancelled a promotion",
};

export function describeFlag(kind: string, d: Record<string, unknown>): string {
  if (Array.isArray(d.urls) && d.urls.length) return `Found: ${(d.urls as string[]).join("  ")}`;
  if (kind === "possible_duplicate") return `Title ${Math.round(Number(d.title_similarity) * 100)}% and description ${Math.round(Number(d.description_similarity) * 100)}% similar`;
  if (kind === "new_account_volume") return `${d.listings_24h} listings in 24 hours`;
  if (kind === "multiple_reports") return `${d.distinct_reporters_7d} different reporters in 7 days`;
  if (kind === "bulk_messaging") return `Sent to ${d.conversations} conversations`;
  return "";
}
