"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format-date";
import { outreachFields, outreachStatuses, type ApplicationsRecord, type OutreachContact } from "./record";

export function Outreach({ contacts, save }: {
  contacts: OutreachContact[];
  save: (update: (previous: ApplicationsRecord) => ApplicationsRecord) => boolean;
}) {
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  const selected = contacts.find(({ id }) => id === editing);
  return <section id="supervisor-outreach" className="workspace-panel workspace-form">
    <h2>Supervisor outreach</h2>
    <p>Record research fit and follow-up dates. Follow-ups appear in Reminders based on the Dhaka date.</p>
    <ul className="workspace-event-list">{contacts.map(({ id, name, institution, status, followUp }) => <li key={id}>
      <Button type="button" variant="outline" onClick={() => { setEditing(id); setError(""); }}>{name} · {institution}</Button>
      <small>{status}{followUp && ` · ${formatDate(followUp)}`}</small>
    </li>)}</ul>
    <form key={selected?.id ?? "new"} className="workspace-form" aria-label={selected ? "Edit supervisor" : "Add supervisor"} onSubmit={(event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const parsed = outreachFields.safeParse(Object.fromEntries(new FormData(form)));
      if (!parsed.success) { setError("Check the name, institution and follow-up date."); return; }
      const entry = { ...parsed.data, id: selected?.id ?? crypto.randomUUID() };
      const saved = save((previous) => {
        const outreach = previous.outreach ?? [];
        return { ...previous, outreach: selected
          ? outreach.map((contact) => contact.id === entry.id ? entry : contact)
          : [...outreach, entry] };
      });
      if (!saved) { setError("Could not save. The tracker holds up to 50 contacts."); return; }
      setError("");
      setEditing("");
      form.reset();
    }}>
      <label>Supervisor name<input name="name" defaultValue={selected?.name} maxLength={180} required /></label>
      <label>Institution<input name="institution" defaultValue={selected?.institution} maxLength={180} required /></label>
      <label>Outreach status<select name="status" defaultValue={selected?.status ?? "To contact"}>
        {outreachStatuses.map((status) => <option key={status}>{status}</option>)}
      </select></label>
      <label>Follow-up date<input name="followUp" type="date" defaultValue={selected?.followUp} /></label>
      <label>Research fit and notes<textarea name="notes" defaultValue={selected?.notes} maxLength={1000} /></label>
      {error && <p role="alert">{error}</p>}
      <div className="workspace-links">
        <Button>{selected ? "Save supervisor" : "Add supervisor"}</Button>
        {selected && <Button type="button" variant="outline" onClick={() => { setEditing(""); setError(""); }}>Cancel edit</Button>}
      </div>
    </form>
    <details>
      <summary>Email templates</summary>
      <h3>First inquiry</h3>
      <p>Subject — [Programme and intake] research supervision inquiry</p>
      <p>Dear Professor [Surname], I’m preparing an application for [research degree and intake]. Your work on [specific paper or project] connects with my experience in [relevant project or method]. I’d like to explore [one research question]. Are you considering master’s students for that intake, and is there a preferred application or funding process? Thank you, [Name].</p>
      <h3>Follow-up</h3>
      <p>Dear Professor [Surname], I’m following up on my [date] inquiry about [research topic and intake]. If you’re considering master’s applicants, could you point me to the appropriate next step? Thank you for your time, [Name].</p>
      <p>Use the institution’s application portal when it specifies one. Copy and adapt the text before sending it yourself.</p>
    </details>
  </section>;
}
