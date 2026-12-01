"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { fieldErrors, OnboardingInput, type FieldErrors } from "@/lib/signup-input";
import { createWorkspaceFor } from "@/lib/workspace";

export type OnboardingState = { errors?: FieldErrors; values?: Record<string, string> };

/** For people who signed up with Google: name their business to create the workspace. */
export async function createWorkspaceAction(_prev: OnboardingState, form: FormData): Promise<OnboardingState> {
  const user = await requireUser();
  if (await db.member.findFirst({ where: { userId: user.id } })) redirect("/");

  const values = { businessName: String(form.get("businessName") ?? ""), website: String(form.get("website") ?? "") };
  const parsed = OnboardingInput.safeParse(values);
  if (!parsed.success) return { errors: fieldErrors(parsed.error.issues), values };

  await createWorkspaceFor(user, parsed.data.businessName, parsed.data.website);
  redirect("/");
}
