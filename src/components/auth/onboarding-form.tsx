"use client";

import { useActionState } from "react";
import { createWorkspaceAction, type OnboardingState } from "@/app/onboarding/actions";
import { SubmitButton } from "../submit-button";
import { Field } from "./fields";

export function OnboardingForm() {
  const [state, action] = useActionState<OnboardingState, FormData>(createWorkspaceAction, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="auth-form" noValidate>
      <Field label="Business name" name="businessName" icon="building" autoComplete="organization" placeholder="Your business" defaultValue={state.values?.businessName} error={e.businessName} />
      <Field
        label="Website" name="website" icon="globe" required={false} placeholder="yourbusiness.com" defaultValue={state.values?.website} error={e.website}
        hint="Optional. Claude reads it to fill in your profile."
      />
      <SubmitButton className="btn btn-primary btn-block" pendingText="Setting up…">
        Continue
      </SubmitButton>
    </form>
  );
}
