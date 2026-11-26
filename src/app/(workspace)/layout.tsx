import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { loadOwner } from "@/features/owner/session";
import { ProfileStorage } from "@/features/profile/storage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const owner = await loadOwner();
  // Never fall back to browser storage for a signed-in owner: private details would be left on the device.
  if (owner.state === "error") {
    return <p className="workspace-notice" role="status">Your account profile is unavailable. Try again later, or <Link href="/owner" prefetch={false}>manage sign-in</Link>.</p>;
  }
  return <ProfileStorage account={owner.state === "owner" ? { record: owner.record } : undefined}>{children}</ProfileStorage>;
}
