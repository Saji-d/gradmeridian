"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playSound, setSoundEnabled, soundEnabled, watchSound } from "@/lib/sound";

const switches = 'nav a, [role="tab"], .chip, .view-switch a, .tab-bar button';
const taps = 'button, summary, .shortcut-grid a, input[type="checkbox"], input[type="radio"]';

/** One listener for every tab and button, plus the mute switch. */
export function SoundToggle() {
  const on = useSyncExternalStore(watchSound, soundEnabled, () => true);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest("[data-silent]")) return;
      if (target.closest(switches)) playSound("tab");
      else if (target.closest(taps)) playSound("tap");
    };
    // Capture phase, so the sound still plays when a handler stops the event.
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  return <button type="button" className="theme sound" data-silent aria-label="Interface sounds" aria-pressed={on}
    onClick={() => { setSoundEnabled(!on); if (!on) playSound("tab"); }}>
    {on ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
  </button>;
}
