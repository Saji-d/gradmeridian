import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ProfileStorage } from "@/features/profile/storage";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <ProfileStorage>{children}</ProfileStorage>;
}
