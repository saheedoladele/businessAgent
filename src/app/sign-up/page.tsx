import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";

export const metadata = { title: "Create your account" };

export default async function SignUpPage() {
  if (await getSession()) redirect("/");
  return (
    <AuthCard
      title="Create your account"
      lede="It takes a minute. You'll fill in the details of your business once you're in."
      panelTitle="Describe your business once. The agent does the prospecting."
      footer={
        <>
          Already have an account? <Link href="/sign-in">Sign in</Link>
        </>
      }
    >
      <SignUpForm google={googleEnabled} />
    </AuthCard>
  );
}
