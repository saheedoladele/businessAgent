import { z } from "zod";
import { normalizeDomain } from "./domain";

/** Validation for the sign-up and onboarding forms (pure, testable). */

const website = z
  .string()
  .trim()
  .transform((v) => v || null)
  .refine((v) => v === null || normalizeDomain(v) !== null, "That doesn't look like a website address");

export const OnboardingInput = z.object({
  businessName: z.string().trim().min(2, "Enter your business name"),
  website,
});

export const SignUpInput = OnboardingInput.extend({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.email("Enter a valid email address").trim().toLowerCase(),
  password: z.string().min(8, "Use at least 8 characters").max(128, "That password is too long"),
});

export type FieldErrors = Partial<Record<"name" | "email" | "password" | "businessName" | "website" | "form", string>>;

/** Zod issues → one message per field, for showing under each input. */
export function fieldErrors(issues: z.core.$ZodIssue[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) {
    const key = (i.path[0] as keyof FieldErrors) ?? "form";
    out[key] ??= i.message;
  }
  return out;
}
