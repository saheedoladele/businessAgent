"use server";

import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { fieldErrors, SignUpInput, type FieldErrors } from "@/lib/signup-input";
import { createWorkspaceFor } from "@/lib/workspace";

export type SignUpState = { errors?: FieldErrors; values?: Record<string, string>; sentTo?: string };

/**
 * Create the account, its workspace and a draft business, then send the
 * verification email. The user signs in by clicking the link.
 */
export async function signUpAction(_prev: SignUpState, form: FormData): Promise<SignUpState> {
  const values = Object.fromEntries(
    ["name", "email", "businessName", "website"].map((k) => [k, String(form.get(k) ?? "")]),
  );
  const parsed = SignUpInput.safeParse({ ...values, password: String(form.get("password") ?? "") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error.issues), values };
  const { name, email, password, businessName, website } = parsed.data;

  let user;
  try {
    const res = await auth.api.signUpEmail({ body: { name, email, password, callbackURL: "/" } });
    user = res.user;
  } catch (err) {
    if (err instanceof APIError) {
      const msg = /exist/i.test(err.message)
        ? "An account with this email already exists. Sign in instead, or reset your password."
        : err.message;
      return { errors: { email: msg }, values };
    }
    throw err;
  }

  await createWorkspaceFor(user, businessName, website);
  return { sentTo: email };
}
