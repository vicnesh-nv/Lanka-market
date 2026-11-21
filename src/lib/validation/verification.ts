import { z } from "zod";

export const DOC_TYPES = {
  nic: "National Identity Card (NIC)",
  passport: "Passport",
  driving_license: "Driving licence",
} as const;

export const docTypeSchema = z.enum(Object.keys(DOC_TYPES) as [keyof typeof DOC_TYPES, ...(keyof typeof DOC_TYPES)[]], "Choose a document type.");
export const LEVEL_NAMES = ["Not verified yet", "Basic account", "Verified seller", "Trusted seller"];
