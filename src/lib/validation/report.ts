import { z } from "zod";

export const REPORT_REASONS = {
  scam: "Looks like a scam or fraud",
  spam: "Spam or duplicate listing",
  prohibited_item: "Prohibited or illegal item",
  wrong_category: "Wrong category or misleading details",
  offensive: "Offensive or inappropriate content",
  other: "Something else",
} as const;

export const reportSchema = z.object({
  listing_id: z.uuid(),
  reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS, ...(keyof typeof REPORT_REASONS)[]], "Choose a reason."),
  details: z.string().trim().max(1000, "Keep details under 1000 characters.").transform((v) => v || null),
});
