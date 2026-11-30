"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playSound, setSoundEnabled, soundEnabled, watchSound, type Sound } from "@/lib/sound";

const switches = 'nav a, [role="tab"], .view-switch a, .tab-bar button';
const controls = 'a[href], button:not(:disabled), summary, select, input[type="checkbox"], input[type="radio"], input[type="range"], input[type="file"]';
const actions = 'button[type="submit"], form button:not([type]), a[class*="min-h-11"], .mission-link, .milestone-next';

function position(tab: Element) {
  const row = tab.closest('nav, [role="tablist"], [role="group"], ul');
  return row ? [...row.querySelectorAll(switches)].indexOf(tab) : 0;
}

/** The country of a photo card or banner link, read from its picture. */
function country(control: Element) {
  return control.querySelector("img.country-art")?.getAttribute("src")?.match(/([a-z]{2})\.webp$/)?.[1];
}

/** Which voice a clicked control gets. Order matters: the most specific kind wins. */
function clickSound(target: Element): Sound | undefined {
  const control = target.closest(controls);
  if (!control) return;
  const code = country(control);
  if (code) return { country: code };
  const mark = control.closest(".bookmark-action") && control.getAttribute("aria-pressed");
  if (mark) return mark === "true" ? "unsave" : "save";
  if (control.matches(".theme:not(.sound)")) return "whoosh";
  const product = control.closest(".switch");
  if (product) return { module: [...product.querySelectorAll("a")].indexOf(control as HTMLAnchorElement) };
  if (control.matches(".chip") && !control.closest("nav.tabs, .tabs")) return "chip";
  if (control.matches(switches)) return { tab: position(control) };
  // The summary has not toggled yet at this point.
  if (control.matches("summary")) return control.closest("details")?.open ? "close" : "open";
  if (control.matches('input[type="checkbox"]')) return (control as HTMLInputElement).checked ? "open" : "close";
  if (control.matches(actions)) return "action";
  return control.matches("a") ? "link" : "tap";
}

/** Shared listeners for every control, plus the mute switch. */
export function SoundToggle() {
  const on = useSyncExternalStore(watchSound, soundEnabled, () => true);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest("[data-silent]")) return;
      const sound = clickSound(target);
      if (sound) playSound(sound);
    };
    // Mouse only: touch screens report a hover on every tap.
    const hover = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const control = (event.target as Element).closest(controls);
      // Moving between the children of one control is not a new hover.
      if (!control || control.contains(event.relatedTarget as Node | null)) return;
      const code = country(control);
      playSound(code ? { country: code, soft: true } : "hover");
    };
    const change = (event: Event) => {
      if ((event.target as Element).matches("select")) playSound("tap");
    };
    // Capture phase, so the sound still plays when a handler stops the event.
    document.addEventListener("click", click, true);
    document.addEventListener("change", change, true);
    document.addEventListener("pointerover", hover, true);
    return () => {
      document.removeEventListener("click", click, true);
      document.removeEventListener("change", change, true);
      document.removeEventListener("pointerover", hover, true);
    };
  }, []);
  return <button type="button" className="theme sound" data-silent aria-label="Interface sounds" aria-pressed={on}
    onClick={() => { setSoundEnabled(!on); if (!on) playSound({ tab: 4 }); }}>
    {on ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
  </button>;
}
