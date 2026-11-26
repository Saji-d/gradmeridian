"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";

type Removed = { message: string; restore: () => boolean };

/** Offers to put back the last removed item, until another is removed or the page is left. */
export function useUndo() {
  const [removed, setRemoved] = useState<Removed | null>(null);
  const id = useId();
  const notice = removed && <div className="workspace-notice undo">
    <p id={id} role="status">{removed.message}</p>
    {/* The remove button has gone, so keyboard focus moves to the way back. */}
    <Button key={removed.message} type="button" variant="outline" autoFocus aria-describedby={id}
      onClick={() => { if (removed.restore()) setRemoved(null); }}>Undo</Button>
  </div>;
  return { notice, offer: setRemoved };
}
