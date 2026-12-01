import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/password-forms";

export const metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  if (!token || error) {
    return (
      <AuthCard title="This link has expired" lede="Reset links work once and expire after an hour." footer={<Link href="/sign-in">Back to sign in</Link>}>
        <Link href="/forgot-password" className="btn btn-primary btn-block">
          Send a new link
        </Link>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" lede="You'll be signed out on your other devices.">
      <ResetPasswordForm token={token} />
    </AuthCard>
  );
}
