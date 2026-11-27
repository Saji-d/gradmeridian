"use client";

import { ExplorerFilters } from "@/components/explorer-filters";
import Link from "next/link";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import type { Scholarship } from "@/lib/scholarship-schema";
import { ProfileForm } from "./editor";
import { evaluate, personalStatus } from "./matching";
import { hasProfile, type Profile } from "./profile";
import { useProfileStorage } from "./storage";

const CheckProfile = createContext<Profile | null>(null);

export function CatalogueCheck({ children, filters, query }: { children: ReactNode; filters: ReactNode; query: Record<string, string> }) {
  const storage = useProfileStorage();
  const [temporary, setTemporary] = useState<Profile | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const eligibility = useRef<HTMLDetailsElement>(null);
  const saved = storage?.record.profile;
  const profile = hasProfile(saved) ? saved : temporary;
  return <CheckProfile.Provider value={profile}>
    <div className="search-workbench">
      <ExplorerFilters path="/scholarships" query={query} sortable>
        {filters}
    {!storage ? <p role="status" className="workspace-panel eligibility-stage">Loading eligibility options…</p>
      : !storage.account && !hasProfile(saved) ? <details className="workspace-panel eligibility-stage" ref={eligibility}>
      <summary>Temporary eligibility check</summary>
      <p>Results appear on scholarship rows. Your answers stay on this page until you clear them or leave.</p>
      <ProfileForm key={formVersion} profile={temporary ?? {}} defaults={{}} temporary onSave={async (input) => {
        setTemporary(hasProfile(input) ? input : null);
        if (hasProfile(input)) eligibility.current?.closest<HTMLElement>(".explorer-sheet:popover-open")?.hidePopover();
        return hasProfile(input) ? "Eligibility checks updated below." : "Enter a profile detail to run the check.";
      }} />
      <button type="button" onClick={() => {
        setTemporary(null);
        setFormVersion((version) => version + 1);
      }}>Clear temporary check</button>
    </details> : <p className="workspace-panel eligibility-stage">
      {hasProfile(saved) ? "Using your saved profile." : "Add profile details to check eligibility."}
      <Link href="/profile" prefetch={false}>Edit profile</Link>
    </p>}
      </ExplorerFilters>
      {children}
    </div>
  </CheckProfile.Provider>;
}

export function AwardPersonalStatus({ award, today }: { award: Scholarship; today: string }) {
  const profile = useContext(CheckProfile);
  if (!profile) return null;
  const result = evaluate(award, profile, today);
  return <details className="award-personal">
    <summary>Personal eligibility · {personalStatus(result)}</summary>
    <ul>{result.requirements.map(({ label, state, reason, evidence }) => <li key={label}>
      <strong>{label} · {state}.</strong> {reason} {evidence && <a href={evidence.url}>
        Official source ({evidence.cycle}, checked {evidence.reviewedOn})
      </a>}
    </li>)}</ul>
    <p><a href={award.officialUrl}>Full award requirements</a></p>
  </details>;
}
