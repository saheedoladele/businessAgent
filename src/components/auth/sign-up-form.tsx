"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { signUpAction, type SignUpState } from "@/app/sign-up/actions";
import { SubmitButton } from "../submit-button";
import { Field } from "./fields";
import { GoogleButton } from "./google-button";

export function SignUpForm({ google }: { google: boolean }) {
  const [state, action] = useActionState<SignUpState, FormData>(signUpAction, {});
  const e = state.errors ?? {};
  const v = state.values ?? {};

  if (state.sentTo) {
    return (
      <div className="auth-done">
        <span className="icon-chip">
          <MailCheck size={18} aria-hidden />
        </span>
        <p>
          We sent a confirmation link to <strong>{state.sentTo}</strong>. Click it to sign in and set up your business profile.
        </p>
        <p className="hint">Can&apos;t find it? Check spam, or <Link href="/sign-in">sign in</Link> to send a new link.</p>
      </div>
    );
  }

  return (
    <>
      <form action={action} className="auth-form" noValidate>
        <Field label="Your name" name="name" icon="user" autoComplete="name" placeholder="Ada Okafor" defaultValue={v.name} error={e.name} />
        <Field label="Work email" name="email" type="email" icon="mail" autoComplete="email" placeholder="you@yourbusiness.com" defaultValue={v.email} error={e.email} />
        <Field label="Password" name="password" type="password" icon="lock" autoComplete="new-password" placeholder="At least 8 characters" error={e.password} />
        <div className="auth-row">
          <Field label="Business name" name="businessName" icon="building" autoComplete="organization" placeholder="Your business" defaultValue={v.businessName} error={e.businessName} />
          <Field label="Website" name="website" icon="globe" required={false} placeholder="yourbusiness.com" defaultValue={v.website} error={e.website} hint="Optional" />
        </div>
        <p className="hint">If you add your website, Claude reads it and drafts your business profile for you to check.</p>
        {e.form && <p className="field-error">{e.form}</p>}
        <SubmitButton className="btn btn-primary btn-block" pendingText="Creating your account…">
          Create account
        </SubmitButton>
      </form>
      {google && (
        <>
          <div className="divider">or</div>
          <GoogleButton />
        </>
      )}
    </>
  );
}
