import { z } from "zod";

const optional = (max: number, msg: string) =>
  z.string().trim().max(max, msg).transform((v) => v || null);

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "errors.nameRequired").max(80, "errors.nameTooLong"),
  bio: optional(500, "errors.bioTooLong"),
  district: optional(40, "errors.chooseDistrict"),
  city: optional(80, "errors.cityTooLong"),
});
