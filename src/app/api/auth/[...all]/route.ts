import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

/** All Better Auth endpoints: sign up/in/out, verify email, reset password, Google callback, workspaces. */
export const { GET, POST } = toNextJsHandler(auth);
