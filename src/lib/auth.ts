import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { db } from "./db";
import { sendSystemEmail } from "./system-email";

/**
 * Authentication (Better Auth).
 * - Email + password, with email verification and password reset
 * - Google sign-in when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are set
 * - Workspaces via the organization plugin ("organization" in the database,
 *   "workspace" in the UI); a workspace owns businesses and can have teammates
 */

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
    : {};

export const googleEnabled = Object.keys(google).length > 0;

export const auth = betterAuth({
  appName: "LeadHunter",
  baseURL: process.env.APP_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendSystemEmail({
        to: user.email,
        subject: "Reset your LeadHunter password",
        text: `Hi ${user.name.split(" ")[0]},\n\nSomeone asked to reset your LeadHunter password. If it was you, choose a new one here:\n\n${url}\n\nThe link expires in an hour. If you didn't ask for this, you can ignore this email.`,
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendSystemEmail({
        to: user.email,
        subject: "Confirm your email for LeadHunter",
        text: `Hi ${user.name.split(" ")[0]},\n\nConfirm your email to finish setting up LeadHunter:\n\n${url}\n\nIf you didn't sign up, you can ignore this email.`,
      });
    },
  },

  socialProviders: google,

  // Remember which workspace a new session is working in (their first one).
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const membership = await db.member.findFirst({
            where: { userId: session.userId },
            orderBy: { createdAt: "asc" },
          });
          return { data: { ...session, activeOrganizationId: membership?.organizationId ?? null } };
        },
      },
    },
  },

  plugins: [
    organization({ allowUserToCreateOrganization: true }),
    nextCookies(), // lets server actions set auth cookies
  ],
});

export type Session = typeof auth.$Infer.Session;
