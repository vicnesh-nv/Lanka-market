import { z } from "zod";

export const REVIEW_REPORT_REASONS = {
  abusive: "Abusive or offensive",
  fake: "Fake, or not a real transaction",
  irrelevant: "Not about the transaction",
  personal_info: "Contains personal information",
  other: "Something else",
} as const;

export const reviewSchema = z.object({
  transaction_id: z.uuid(),
  rating: z.coerce.number("Choose a rating from 1 to 5.").int("Choose a rating from 1 to 5.").min(1, "Choose a rating from 1 to 5.").max(5, "Choose a rating from 1 to 5."),
  body: z.string().trim().max(1000, "Keep your review under 1000 characters."),
});

export const reportReviewSchema = z.object({
  review_id: z.uuid(),
  reason: z.enum(Object.keys(REVIEW_REPORT_REASONS) as [keyof typeof REVIEW_REPORT_REASONS, ...(keyof typeof REVIEW_REPORT_REASONS)[]], "Choose a reason."),
  details: z.string().trim().max(1000, "Keep details under 1000 characters."),
});
