import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { si } from "./si";
import { ta } from "./ta";

export const MESSAGES: Record<Locale, Messages> = { en, si, ta };
