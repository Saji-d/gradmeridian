"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";

type Removed = { message: string; restore: () => boolean };

export const replacedEvent = "gradmeridian-records-replaced";

/** Offers to put back the last removed item, until another is removed or the page is left. */
export function useUndo() {
  const [removed, setRemoved] = useState<Removed | null>(null);
  const id = useId();
  // After a clear or a restored backup, putting an old item back would bring deleted private data with it.
  useEffect(() => {
    const drop = () => setRemoved(null);
    window.addEventListener(replacedEvent, drop);
    return () => window.removeEventListener(replacedEvent, drop);
  }, []);
  const notice = removed && <div className="workspace-notice undo">
    <p id={id} role="status">{removed.message}</p>
    {/* The remove button has gone, so keyboard focus moves to the way back. */}
    <Button key={removed.message} type="button" variant="outline" autoFocus aria-describedby={id}
      onClick={() => { if (removed.restore()) setRemoved(null); }}>Undo</Button>
  </div>;
  return { notice, offer: setRemoved };
}
