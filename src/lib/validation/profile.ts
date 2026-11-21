import { z } from "zod";

const optional = (max: number, msg: string) =>
  z.string().trim().max(max, msg).transform((v) => v || null);

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your name.").max(80, "Name is too long."),
  bio: optional(500, "Keep your description under 500 characters."),
  district: optional(40, "Choose a district."),
  city: optional(80, "City name is too long."),
});
