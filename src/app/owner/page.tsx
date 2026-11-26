import Link from "next/link";
import { Heading } from "@/components/editorial";
import { Account, SignInForm } from "@/features/owner/forms";
import { loadOwner } from "@/features/owner/session";
import { supabaseEndpoint } from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner sign-in", robots: { index: false, follow: false } };

function configured() {
  try {
    return supabaseEndpoint("/") !== null;
  } catch {
    return false;
  }
}

export default async function OwnerPage() {
  const owner = configured() ? await loadOwner() : null;
  return <div className="workspace-narrow">
    <Heading title="Owner sign-in" description="For the site owner only. Browsing scholarships, universities, programmes and IELTS needs no account." />
    {!owner ? <p className="workspace-notice" role="status">Owner sign-in is unavailable.</p>
      : owner.state === "guest" ? <SignInForm />
      : <Account />}
    <p className="workspace-links"><Link href="/profile" prefetch={false}>Profile</Link></p>
  </div>;
}
