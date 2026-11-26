"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Scholarship } from "@/lib/scholarship-schema";
import { ProfileForm } from "./editor";
import { evaluate, personalStatus } from "./matching";
import type { Profile } from "./profile";
import { useProfileStorage } from "./storage";

const CheckProfile = createContext<Profile | null>(null);

export function hasProfile(profile?: Profile) {
  return profile != null && Object.values(profile).some((value) => value != null &&
    (!Array.isArray(value) || value.length > 0));
}

export function CatalogueCheck({ children }: { children: ReactNode }) {
  const storage = useProfileStorage();
  const [temporary, setTemporary] = useState<Profile | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const saved = storage?.record.profile;
  const profile = hasProfile(saved) ? saved! : temporary;
  return <CheckProfile.Provider value={profile}>
    {storage && !storage.account && !hasProfile(saved) && <details className="workspace-panel workspace-narrow">
      <summary>Temporary eligibility check</summary>
      <p>Results appear on scholarship rows. Your answers stay on this page until you clear them or leave.</p>
      <ProfileForm key={formVersion} profile={temporary ?? {}} defaults={{}} temporary onSave={async (input) => {
        setTemporary(hasProfile(input) ? input : null);
        return hasProfile(input) ? "Eligibility checks updated below." : "Enter a profile detail to run the check.";
      }} />
      <button type="button" onClick={() => {
        setTemporary(null);
        setFormVersion((version) => version + 1);
      }}>Clear temporary check</button>
    </details>}
    {children}
  </CheckProfile.Provider>;
}

export function AwardPersonalStatus({ award, today }: { award: Scholarship; today: string }) {
  const profile = useContext(CheckProfile);
  if (!profile) return null;
  const result = evaluate(award, profile, today);
  return <details>
    <summary>Personal eligibility · {personalStatus(result)}</summary>
    <ul>{result.requirements.map(({ label, state, reason, evidence }) => <li key={label}>
      <strong>{label} · {state}.</strong> {reason} {evidence && <a href={evidence.url}>
        Official source ({evidence.cycle}, checked {evidence.reviewedOn})
      </a>}
    </li>)}</ul>
    <p><a href={award.officialUrl}>Full award requirements</a></p>
  </details>;
}
