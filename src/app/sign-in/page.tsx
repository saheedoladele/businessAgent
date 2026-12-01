import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/sign-in-form";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";

export const metadata = { title: "Sign in" };

/** Only allow redirects back into this app (never to another site). */
const safeNext = (next?: string) => (next && next.startsWith("/") && !next.startsWith("//") ? next : "/");

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getSession()) redirect(safeNext(next));
  return (
    <AuthCard
      title="Welcome back"
      lede="Sign in to see who the agent found, approve emails and check your meetings."
      footer={
        <>
          New to LeadHunter? <Link href="/sign-up">Create an account</Link>
        </>
      }
    >
      <SignInForm google={googleEnabled} next={safeNext(next)} />
    </AuthCard>
  );
}
