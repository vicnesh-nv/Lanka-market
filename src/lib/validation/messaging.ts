import { z } from "zod";

export const USER_REPORT_REASONS = {
  harassment: "Harassment or abuse",
  scam: "Scam or fraud attempt",
  spam: "Spam",
  inappropriate: "Inappropriate content",
  other: "Something else",
} as const;

export const reportUserSchema = z.object({
  reported_id: z.uuid(),
  conversation_id: z.uuid().nullable(),
  reason: z.enum(Object.keys(USER_REPORT_REASONS) as [keyof typeof USER_REPORT_REASONS, ...(keyof typeof USER_REPORT_REASONS)[]], "Choose a reason."),
  details: z.string().trim().max(1000, "Keep details under 1000 characters."),
});
