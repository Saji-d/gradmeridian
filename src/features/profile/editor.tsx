"use client";

import { useRef, useState } from "react";
import { BookOpen, BriefcaseBusiness, ChevronDown, FlaskConical, GraduationCap, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { feeAwards } from "./eligibility-rules";
import { fieldGroups, profileFromForm } from "./fields";
import { useUnsavedWarning } from "@/features/workspace/unsaved";
import { bangladeshProfile, maxImportBytes, ownerDefaults, profileImportSchema, profileSchema, type Profile } from "./profile";
import { useProfileStorage } from "./storage";

export function ProfileEditor() {
  const storage = useProfileStorage();
  const [message, setMessage] = useState("");
  if (!storage) return <p className="workspace-panel" role="status">Loading profile…</p>;

  const { save, failure, account, browserCopy } = storage;

  async function importFile(file: File) {
    let imported;
    try {
      if (file.size > maxImportBytes) throw new Error();
      imported = profileImportSchema.parse(JSON.parse(await file.text()));
    } catch {
      setMessage("Choose a valid version 1 or 2 profile JSON file up to 1 MiB.");
      return;
    }
    const saved = await save({
      profile: imported.profile,
      ...(imported.preferences && { preferences: imported.preferences }),
    }, true);
    setMessage(saved ? "Profile imported." : `Could not import. ${failure}`);
  }

  async function importBrowserCopy() {
    if (!browserCopy || !window.confirm("Replace your account profile with the profile saved in this browser, then remove the browser copy?")) return;
    setMessage(await browserCopy() ? "Browser profile imported and removed from this browser." : `Could not import. ${failure}`);
  }

  return <>
    {browserCopy && <div className="workspace-panel workspace-narrow">
      <p>This browser also holds a profile saved without signing in. It is not part of your account.</p>
      <Button type="button" variant="outline" onClick={importBrowserCopy}>Import this browser’s profile</Button>
    </div>}
    {message && <p className="workspace-notice" role="status">{message}</p>}
    <ProfileForm key={storage.revision} profile={storage.record.profile} defaults={account ? ownerDefaults : bangladeshProfile}
      onSave={async (profile) => await save({ profile }) ? "Profile saved." : `Could not save. ${failure}`} />
    <details className="workspace-panel workspace-narrow">
      <summary>Import profile JSON</summary>
      <div className="workspace-form workspace-inset">
        <p>Choosing a file replaces your saved profile. Destination preferences are replaced when included in the file.</p>
        <label>Profile JSON file <input type="file" accept=".json,application/json" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void importFile(file);
        }} /></label>
      </div>
    </details>
  </>;
}

const sectionIcons = {
  "Identity and education": GraduationCap,
  "Work and skills": BriefcaseBusiness,
  "Research and activities": FlaskConical,
  "English proficiency": BookOpen,
  "Study goals": MapPin,
  "Australia Awards Bangladesh": ShieldCheck,
} as const;

const temporaryFields = new Set<keyof Profile>([
  "nationality", "residenceCountry", "birthDate", "cgpa", "gradingScale", "plannedApplicationCountry",
  "allDegreesCompletedInBangladesh", "ugcRecognizedDegree", "englishProficiency",
  "relevantFullTimeExperienceMonths", "courseBuildsOnPriorStudy", "daadApplicationDate",
  "cheveningReturnCommitment", "ethMastersEnrolledOrCompleted", "onsiteMastersStudy", "cambridgeInternationalFeeStatus",
]);

export function ProfileForm({ profile: saved, defaults, onSave, temporary = false }: {
  profile: Profile; defaults: Profile; temporary?: boolean; onSave: (profile: Profile) => Promise<string>;
}) {
  const prefilled = !Object.keys(saved).length;
  const profile: Profile = prefilled ? defaults : saved;
  const [nationality, setNationality] = useState(profile.nationality ?? "");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const edits = useRef(0);
  const sections = fieldGroups.filter(({ title, country }) =>
    (!country || country === nationality) && (!temporary || title !== "Research and activities"),
  ).map(({ title, fields }) => {
    const visible = fields.filter(({ name }) => !temporary || temporaryFields.has(name));
    let filled = visible.filter(({ name }) => {
      const value = saved[name];
      return Array.isArray(value) ? value.length > 0 : value != null && value !== "";
    }).length;
    let total = visible.length;
    if (title === "Work and skills") {
      total += 1;
      if (saved.relevantWorkPeriods?.length) filled += 1;
    }
    if (title === "Research and activities") {
      total += 1;
      if (saved.publications?.length) filled += 1;
    }
    if (title === "Study goals") {
      total += Object.keys(feeAwards).length + Number(!temporary);
      filled += Object.keys(feeAwards).filter((slug) =>
        Boolean(saved.feePayingAwards?.includes(slug)) !== Boolean(saved.feeExemptAwards?.includes(slug))).length;
      if (!temporary && saved.tuitionBudget?.amount != null) filled += 1;
    }
    return { title, fields: visible, filled, total };
  });
  const savedCount = sections.reduce((sum, section) => sum + section.filled, 0);
  const totalCount = sections.reduce((sum, section) => sum + section.total, 0);
  useUnsavedWarning(dirty && !temporary);
  // A client action keeps native form submission disabled. onSubmit preserves invalid drafts.
  return <form action={() => {}} noValidate onChange={() => { edits.current += 1; setDirty(true); setStatus(""); }} onSubmit={async (event) => {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    form.querySelectorAll("[aria-invalid]").forEach((field) => field.removeAttribute("aria-invalid"));
    const result = profileSchema.safeParse(profileFromForm(new FormData(form)));
    if (!result.success) {
      const names = result.error.issues.map(({ path }) => path[0] === "tuitionBudget"
        ? path[1] === "currency" ? "budgetCurrency" : "budgetAmount" : String(path[0]));
      const fields = names.flatMap((name) => form.elements.namedItem(name) as HTMLInputElement | null ?? []);
      fields.forEach((field) => {
        field.setAttribute("aria-invalid", "true");
        // A closed section is opened so the field can be seen and focused.
        const section = field.closest("details");
        if (section) section.open = true;
      });
      const labels = [...new Set(fields.map((field) => field.closest("label")?.firstChild?.textContent?.trim()))];
      setError(`Check the format and ranges of your profile fields${labels.length ? `: ${labels.join(", ")}` : ""}.`);
      setStatus("");
      fields[0]?.focus();
      return;
    }
    setError("");
    const submitted = edits.current;
    setSaving(true);
    try {
      const message = await onSave(result.data);
      const editedDuringSave = edits.current !== submitted;
      setStatus(editedDuringSave && message === "Profile saved." ? "" : message);
      setDirty(!temporary && (editedDuringSave || message !== "Profile saved."));
    } finally {
      setSaving(false);
    }
  }} className="workspace-form" autoComplete="off" spellCheck={false}>
    {!temporary && <section className="workspace-panel profile-overview" aria-labelledby="profile-completeness">
      <div>
        <h2 id="profile-completeness">Profile completeness</h2>
        <p>{savedCount} of {totalCount} details saved. Fill in the fields that apply to you.</p>
      </div>
      <progress aria-labelledby="profile-completeness" max={totalCount} value={savedCount} />
    </section>}
    {sections.map(({ title, fields, filled, total }, index) => {
      const Icon = sectionIcons[title as keyof typeof sectionIcons];
      return <details key={title} className="workspace-panel profile-section" open={index === 0 || undefined}>
      <summary>
        <h2 id={`section-${index}`}>{Icon && <Icon className="profile-group-icon" size={18} aria-hidden="true" />}{title}</h2>
        {!temporary && <span>{filled} of {total} saved</span>}
        <ChevronDown className="profile-chevron" size={18} aria-hidden="true" />
      </summary>
      {index === 0 && prefilled && !temporary && <p className="profile-defaults muted">Bangladesh defaults are editable and saved when you submit.</p>}
      <div className="workspace-grid" role="group" aria-labelledby={`section-${index}`}>
        {fields.map(({ name, label, kind }) => {
          const value = profile[name];
          return <label key={name}>{label}
            {kind === "list" ? <textarea name={name} rows={2} placeholder="One entry per line" defaultValue={Array.isArray(value) ? value.join("\n") : ""} />
              : kind === "choice" || kind === "progress" ? <select name={name} defaultValue={value ?? ""}>
                <option value="">Unknown</option>
                {kind === "choice" ? <><option value="yes">Yes</option><option value="no">No</option></>
                  : <option value="completed">Completed</option>}
                <option value="pending">Pending</option>
              </select> : <input name={name} defaultValue={value ?? ""} onChange={name === "nationality" ? (event) => setNationality(event.target.value.trim().toUpperCase()) : undefined} placeholder={kind === "country" ? "Two-letter country code" : "Unknown"}
                type={kind === "number" || kind === "band" ? "number" : kind === "date" ? "date" : "text"}
                min={kind === "band" ? 0 : undefined} max={kind === "band" ? 9 : undefined}
                step={kind === "band" ? 0.5 : "any"} maxLength={kind === "country" ? 2 : 300} />}
          </label>;
        })}
        {title === "Work and skills" && <label>DAAD EPOS related professional work after your first degree
          <textarea name="relevantWorkPeriods" rows={3} defaultValue={profile.relevantWorkPeriods?.map(({ start, end }) => `${start} ${end}`).join("\n")} />
          <small>One period per line. Enter the first full month and the first month to exclude as YYYY-MM YYYY-MM. Overlapping months count once.</small>
        </label>}
        {title === "Study goals" && Object.entries(feeAwards).map(([slug, university]) => {
          const paying = profile.feePayingAwards?.includes(slug);
          const exempt = profile.feeExemptAwards?.includes(slug);
          return <label key={slug}>{university} tuition fee status for your chosen programme
            <select name={slug} defaultValue={paying && !exempt ? "paying" : exempt && !paying ? "exempt" : ""}>
              <option value="">Unknown</option><option value="paying">Fee-paying</option><option value="exempt">Exempt</option>
            </select>
          </label>;
        })}
        {title === "Research and activities" && <label>Research publications
          <textarea name="publications" rows={3} defaultValue={profile.publications?.map(({ title, status }) => `${status ?? ""} | ${title}`).join("\n")} />
          <small>One per line, using status | title. Statuses are planned, submitted, under-review, accepted and published. Leave status blank if unknown.</small>
        </label>}
        {title === "Study goals" && !temporary && <>
          <label>Tuition budget amount <input name="budgetAmount" type="number" min={0} step="any" defaultValue={profile.tuitionBudget?.amount} /></label>
          <label>Tuition budget currency <input name="budgetCurrency" placeholder="Three-letter currency code" maxLength={3} defaultValue={profile.tuitionBudget?.currency} /></label>
        </>}
      </div>
    </details>;
    })}
    <div className="profile-save">
      <Button type="submit" disabled={saving}>{saving ? "Saving…" : temporary ? "Check eligibility" : "Save profile"}</Button>
      {!temporary && dirty && !saving && !status && <span className="muted">Unsaved changes</span>}
      {error && <p className="workspace-notice field-error" role="alert">{error}</p>}
      {status && <p className="workspace-notice" role="status">{status}</p>}
    </div>
  </form>;
}
