"use client";

import { createAuthClient } from "better-auth/react";
import { organizationClient } from "better-auth/client/plugins";

/** Browser-side auth calls (sign in, Google, password reset, sign out). */
export const authClient = createAuthClient({
  plugins: [organizationClient()],
});
