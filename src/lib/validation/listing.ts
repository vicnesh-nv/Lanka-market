import { z } from "zod";

export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Used in the browser (instant feedback) AND on the server (the one that really counts).
// Messages are keys like "errors.titleMin"; the screens translate them into the visitor's language.
export const listingSchema = z.object({
  title: z.string().trim().min(5, "errors.titleMin").max(120, "errors.titleMax"),
  description: z.string().trim().min(10, "errors.descMin").max(5000, "errors.descMax"),
  price: z.number("errors.priceRequired").min(0, "errors.priceNegative").max(1_000_000_000, "errors.priceHigh"),
  category_id: z.number("errors.chooseCategory").int().positive("errors.chooseCategory"),
  subcategory_id: z.number().int().positive().nullable(),
  condition: z.enum(["brand_new", "used"], "errors.chooseCondition"),
  district: z.string().min(1, "errors.chooseDistrict"),
  city: z.string().trim().min(2, "errors.cityRequired").max(80, "errors.cityTooLong"),
  is_negotiable: z.boolean(),
  delivery_available: z.boolean(),
});

export type ListingInput = z.infer<typeof listingSchema>;
