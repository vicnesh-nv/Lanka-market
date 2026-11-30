import { z } from "zod";

// Messages are keys like "errors.pwMin". The screens translate them into the visitor's language.
const password = z
  .string()
  .min(8, "errors.pwMin")
  .max(72, "errors.pwMax")
  .regex(/[A-Za-z]/, "errors.pwLetter")
  .regex(/[0-9]/, "errors.pwNumber");

export const loginSchema = z.object({
  email: z.email("errors.emailInvalid"),
  password: z.string().min(1, "errors.passwordRequired"),
});

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "errors.nameRequired").max(80, "errors.nameTooLong"),
    email: z.email("errors.emailInvalid"),
    password,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "errors.pwMismatch" });

export const forgotSchema = z.object({ email: z.email("errors.emailInvalid") });

export const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "errors.pwMismatch" });
