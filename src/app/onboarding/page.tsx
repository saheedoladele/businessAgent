import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Set up your workspace" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await db.member.findFirst({ where: { userId: user.id } })) redirect("/");
  return (
    <AuthCard title={`Welcome, ${user.name.split(" ")[0]}`} lede="What's your business called? You'll add the details next.">
      <OnboardingForm />
    </AuthCard>
  );
}
