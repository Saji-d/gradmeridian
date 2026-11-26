"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formText } from "./fields";
import { isCountryCode, preferencesSchema } from "./profile";
import { useProfileStorage } from "./storage";

const destinations = {
  includedCountries: "Include only these countries",
  excludedCountries: "Exclude these countries",
  prioritizedCountries: "Prioritize these countries",
} as const;

export function ProfileSettings() {
  const storage = useProfileStorage();
  const [message, setMessage] = useState("");
  if (!storage) return <p>Loading browser settings…</p>;

  return <>
    <section className="workspace-panel">
      <h2>Destinations</h2>
      <form key={storage.revision} action={() => {}} onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const result = preferencesSchema.safeParse(Object.fromEntries(Object.keys(destinations).map((key) =>
          [key, formText(form, key).split(/[\s,]+/).filter(Boolean)])));
        if (!result.success) {
          setMessage("Use two-letter country codes separated by commas or spaces.");
          return;
        }
        const unknown = Object.values(result.data).flat().filter((code) => !isCountryCode(code));
        if (unknown.length) {
          setMessage(`Unknown country code: ${[...new Set(unknown)].join(", ")}. Use codes such as DE, SE or FI.`);
          return;
        }
        setMessage(storage.save({ preferences: result.data })
          ? "Destination preferences saved." : "Could not save. Browser storage is blocked or full.");
      }} className="workspace-form workspace-inset" autoComplete="off" spellCheck={false}>
        <p>India, Pakistan, Sri Lanka, Bhutan, Nepal and Afghanistan are excluded by default; edit or clear that list as you wish. An empty inclusion list allows all destinations. Exclusions take priority. Use two-letter country codes separated by commas.</p>
        {(Object.keys(destinations) as (keyof typeof destinations)[]).map((key) =>
          <label key={key}>{destinations[key]} <input name={key} defaultValue={storage.record.preferences[key].join(", ")} /></label>)}
        <Button type="submit">Save destinations</Button>
        {message && <p className="workspace-notice" role="status">{message}</p>}
      </form>
    </section>
    <section className="workspace-panel">
      <h2>Browser data</h2>
      <div className="workspace-links">
        <Button type="button" variant="outline" onClick={() => {
          const blob = new Blob([storage.backup()], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = "gradmeridian-profile.json";
          link.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }}>Download JSON</Button>
        <Button type="button" variant="outline" onClick={() => {
          if (!window.confirm("Clear all GradMeridian profile details and destination preferences in this browser?")) return;
          setMessage(storage.clear() ? "Profile and destination preferences cleared." : "Could not clear. Browser storage is blocked.");
        }}>Clear profile data</Button>
      </div>
    </section>
  </>;
}
