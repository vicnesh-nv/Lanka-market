import { z } from "zod";

export const MAX_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// Used in the browser (instant feedback) AND on the server (the one that really counts).
export const listingSchema = z.object({
  title: z.string().trim().min(5, "Title needs at least 5 characters.").max(120, "Title is too long (120 max)."),
  description: z.string().trim().min(10, "Description needs at least 10 characters.").max(5000, "Description is too long (5000 max)."),
  price: z.number("Enter a price in LKR.").min(0, "Price can't be negative.").max(1_000_000_000, "Price is too high."),
  category_id: z.number("Choose a category.").int().positive("Choose a category."),
  subcategory_id: z.number().int().positive().nullable(),
  condition: z.enum(["brand_new", "used"], "Choose a condition."),
  district: z.string().min(1, "Choose a district."),
  city: z.string().trim().min(2, "Enter a city or town.").max(80, "City name is too long."),
  is_negotiable: z.boolean(),
  delivery_available: z.boolean(),
});

export type ListingInput = z.infer<typeof listingSchema>;
