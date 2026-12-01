"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

/** Who's signed in, which workspace, and sign out. */
export function UserMenu({ name, email, workspace }: { name: string; email: string; workspace: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <details className="user-menu">
      <summary>
        <span className="avatar" aria-hidden>
          {initials}
        </span>
        <span className="who">
          <span className="name">{name}</span>
          <span className="ws">{workspace}</span>
        </span>
      </summary>
      <div className="user-menu-items">
        <div className="hint">{email}</div>
        <button
          type="button"
          className="menu-item"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await authClient.signOut();
            router.push("/sign-in");
            router.refresh();
          }}
        >
          <LogOut size={14} aria-hidden /> {busy ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </details>
  );
}
