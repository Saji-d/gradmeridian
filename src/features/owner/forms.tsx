"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { formText } from "@/features/profile/fields";
import { signedOutKey } from "@/features/profile/storage";
import { unsentChanges } from "@/features/sync/account";
import { backupBrowserData, removeBrowserData } from "@/features/workspace/browser-data";
import { changePassword, signIn, signOut } from "./actions";

// As elsewhere, there is no native submission path, so credentials never reach a URL.
function useSubmit(run: (form: FormData, element: HTMLFormElement) => Promise<string>) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    setBusy(true);
    setMessage("");
    setMessage(await run(new FormData(element), element).catch(() => "Could not reach the service. Try again."));
    setBusy(false);
  }
  return { message, busy, onSubmit };
}

export function SignInForm() {
  const { message, busy, onSubmit } = useSubmit(async (form) => {
    const error = await signIn(formText(form, "email"), String(form.get("password") ?? ""));
    // A full load drops every cached page from the previous session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (!error) window.location.assign("/profile");
    return error;
  });
  return <form action={() => {}} onSubmit={onSubmit} className="workspace-form workspace-panel">
    <label>Email <input name="email" type="email" autoComplete="username" required /></label>
    <label>Password <input name="password" type="password" autoComplete="current-password" required /></label>
    <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
    {message && <p className="workspace-notice" role="alert">{message}</p>}
  </form>;
}

export function Account() {
  const password = useSubmit(async (form, element) => {
    const error = await changePassword(String(form.get("current") ?? ""), String(form.get("next") ?? ""));
    if (!error) element.reset();
    return error || "Password changed. Other sessions were signed out.";
  });
  const leave = useSubmit(async (form) => {
    const unsent = await unsentChanges();
    if (unsent !== "none" && !window.confirm(unsent === "kept"
      ? "Some changes are not saved to your account yet. This device keeps them encrypted and sends them after you sign in here again. Sign out?"
      : "Another tab may hold changes that are not saved to your account and not kept on this device. Signing out would lose them. Sign out anyway?")) {
      return "You are still signed in. Wait for the changes to save, then sign out.";
    }
    const remove = form.get("remove") === "on";
    if (remove) {
      // Backups come first, and nothing is removed until the owner has seen them.
      let saved: string[];
      try {
        saved = backupBrowserData();
      } catch {
        return "Could not back up this browser’s data, so nothing was removed. You are still signed in.";
      }
      if (saved.length && !window.confirm(`Check your downloads for: ${saved.join(", ")}. Remove this data from this browser and sign out?`)) {
        return "Nothing was removed. You are still signed in.";
      }
    }
    await signOut();
    if (remove) removeBrowserData();
    try {
      if ("BroadcastChannel" in window) {
        const channel = new BroadcastChannel(signedOutKey);
        channel.postMessage("signed-out");
        channel.close();
      }
    } catch {
      // The storage event and focus fallback cover browsers without BroadcastChannel.
    }
    try {
      // Tells other open tabs to drop the profile from the page. It holds only a time.
      localStorage.setItem(signedOutKey, String(Date.now()));
    } catch {
      // Blocked storage: this tab still reloads signed out.
    }
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/owner");
    return "";
  });
  return <>
    <form action={() => {}} onSubmit={leave.onSubmit} className="workspace-form workspace-panel">
      <p>Signed in as the owner.</p>
      <p>Your applications, documents, bookmarks, IELTS progress and financial plans are saved to your account and hidden here when you sign out.
        Anything this browser saved before you signed in stays here unless you remove it.</p>
      <label className="workspace-check"><input name="remove" type="checkbox" />
        Download a backup, then remove this data from this browser</label>
      <Button type="submit" disabled={leave.busy}>{leave.busy ? "Signing out…" : "Sign out"}</Button>
      {leave.message && <p className="workspace-notice" role="alert">{leave.message}</p>}
    </form>
    <form action={() => {}} onSubmit={password.onSubmit} className="workspace-form workspace-panel">
      <h2>Change password</h2>
      <label>Current password <input name="current" type="password" autoComplete="current-password" required /></label>
      <label>New password <input name="next" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
      <Button type="submit" variant="outline" disabled={password.busy}>Change password</Button>
      {password.message && <p className="workspace-notice" role="status">{password.message}</p>}
    </form>
  </>;
}
