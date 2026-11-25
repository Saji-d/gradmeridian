"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fieldGroups, profileFromForm } from "./fields";
import { maxImportBytes, profileImportSchema, profileSchema, type Profile } from "./profile";
import { useProfileStorage } from "./storage";

export function ProfileEditor() {
  const storage = useProfileStorage();
  const [message, setMessage] = useState("");
  if (!storage) return <p>Loading browser profile…</p>;

  const { save } = storage;

  async function importFile(file: File) {
    let imported;
    try {
      if (file.size > maxImportBytes) throw new Error();
      imported = profileImportSchema.parse(JSON.parse(await file.text()));
    } catch {
      setMessage("Choose a valid version 1 profile JSON file up to 1 MiB.");
      return;
    }
    const saved = save({
      profile: imported.profile,
      ...(imported.preferences && { preferences: imported.preferences }),
    });
    setMessage(saved ? "Profile imported." : "Could not import. Browser storage is blocked or full.");
  }

  return <>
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
    {message && <p className="workspace-notice" role="status">{message}</p>}
    <ProfileForm key={storage.revision} profile={storage.record.profile} onSave={(profile) => {
      setMessage(save({ profile }) ? "Profile saved." : "Could not save. Browser storage is blocked or full.");
    }} />
  </>;
}

function ProfileForm({ profile, onSave }: { profile: Profile; onSave: (profile: Profile) => void }) {
  const [nationality, setNationality] = useState(profile.nationality ?? "");
  const [invalid, setInvalid] = useState(false);
  // A client action keeps native form submission disabled. onSubmit preserves invalid drafts.
  return <form action={() => {}} onSubmit={(event) => {
    event.preventDefault();
    const result = profileSchema.safeParse(profileFromForm(new FormData(event.currentTarget)));
    setInvalid(!result.success);
    if (result.success) onSave(result.data);
  }} className="workspace-form" autoComplete="off" spellCheck={false}>
    {invalid && <p className="workspace-notice" role="alert">Check the format and ranges of your profile fields.</p>}
    {fieldGroups.filter(({ country }) => !country || country === nationality).map(({ title, fields }) => <fieldset key={title} className="workspace-panel">
      <legend>{title}</legend>
      <div className="workspace-grid">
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
                type={kind === "number" || kind === "band" ? "number" : "text"}
                min={kind === "band" ? 0 : undefined} max={kind === "band" ? 9 : undefined}
                step={kind === "band" ? 0.5 : "any"} maxLength={kind === "country" ? 2 : 300} />}
          </label>;
        })}
        {title === "Research and activities" && <label>Research publications
          <textarea name="publications" rows={3} defaultValue={profile.publications?.map(({ title, status }) => `${status ?? ""} | ${title}`).join("\n")} />
          <small>One per line, using status | title. Statuses are planned, submitted, under-review, accepted and published. Leave status blank if unknown.</small>
        </label>}
        {title === "Study goals" && <>
          <label>Tuition budget amount <input name="budgetAmount" type="number" min={0} step="any" defaultValue={profile.tuitionBudget?.amount} /></label>
          <label>Tuition budget currency <input name="budgetCurrency" placeholder="Three-letter currency code" maxLength={3} defaultValue={profile.tuitionBudget?.currency} /></label>
        </>}
      </div>
    </fieldset>)}
    <Button type="submit">Save profile</Button>
  </form>;
}
