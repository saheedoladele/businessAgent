"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, MailCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Field } from "./fields";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (sentTo) {
    return (
      <div className="auth-done">
        <span className="icon-chip">
          <MailCheck size={18} aria-hidden />
        </span>
        <p>
          If an account exists for <strong>{sentTo}</strong>, a reset link is on its way. It expires in an hour.
        </p>
        <p className="hint">
          <Link href="/sign-in">Back to sign in</Link>
        </p>
      </div>
    );
  }
  return (
    <form
      className="auth-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email")).trim().toLowerCase();
        setBusy(true);
        await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
        setBusy(false);
        setSentTo(email); // same message whether or not the account exists
      }}
    >
      <Field label="Email" name="email" type="email" icon="mail" autoComplete="email" placeholder="you@yourbusiness.com" />
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy && <LoaderCircle size={16} className="spin" aria-hidden />}
        Send reset link
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="auth-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const password = String(f.get("password"));
        if (password.length < 8) return setError("Use at least 8 characters.");
        if (password !== String(f.get("confirm"))) return setError("The two passwords don't match.");
        setBusy(true);
        const { error } = await authClient.resetPassword({ newPassword: password, token });
        setBusy(false);
        if (error) return setError(error.message ?? "This reset link has expired. Ask for a new one.");
        router.push(`/sign-in?notice=${encodeURIComponent("Password changed. Sign in with your new password.")}`);
      }}
    >
      <Field label="New password" name="password" type="password" icon="lock" autoComplete="new-password" placeholder="At least 8 characters" />
      <Field label="Type it again" name="confirm" type="password" icon="lock" autoComplete="new-password" placeholder="Same password" />
      {error && <p className="field-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy && <LoaderCircle size={16} className="spin" aria-hidden />}
        Change password
      </button>
    </form>
  );
}
