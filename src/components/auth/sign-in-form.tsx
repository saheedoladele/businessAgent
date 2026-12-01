"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Field } from "./fields";
import { GoogleButton } from "./google-button";

export function SignInForm({ google, next = "/" }: { google: boolean; next?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim().toLowerCase();
    setBusy(true);
    setError(null);
    setUnverified(null);
    const { error } = await authClient.signIn.email({ email, password: String(form.get("password")), callbackURL: next });
    setBusy(false);
    if (!error) return router.push(next);
    if (error.status === 403) return setUnverified(email);
    setError(error.status === 401 ? "That email and password don't match." : (error.message ?? "Couldn't sign in. Try again."));
  }

  return (
    <>
      <form onSubmit={onSubmit} className="auth-form">
        <Field label="Email" name="email" type="email" icon="mail" autoComplete="email" placeholder="you@yourbusiness.com" />
        <Field label="Password" name="password" type="password" icon="lock" autoComplete="current-password" placeholder="Your password" />
        <p className="auth-aside">
          <Link href="/forgot-password">Forgot your password?</Link>
        </p>
        {error && <p className="field-error" role="alert">{error}</p>}
        {unverified && (
          <div className="auth-note" role="alert">
            Confirm your email first. We sent a link to {unverified}.{" "}
            {resent ? (
              <strong>New link sent.</strong>
            ) : (
              <button
                type="button"
                className="link-button"
                onClick={async () => {
                  await authClient.sendVerificationEmail({ email: unverified, callbackURL: next });
                  setResent(true);
                }}
              >
                Send a new link
              </button>
            )}
          </div>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy && <LoaderCircle size={16} className="spin" aria-hidden />}
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      {google && (
        <>
          <div className="divider">or</div>
          <GoogleButton next={next} />
        </>
      )}
    </>
  );
}
