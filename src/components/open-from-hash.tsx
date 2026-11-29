"use client";

import { useEffect } from "react";

/** Opens the collapsed section that a link points to. */
export function OpenFromHash() {
  useEffect(() => {
    const open = () => {
      const target = location.hash && document.getElementById(location.hash.slice(1));
      const section = target ? target.querySelector("details") : null;
      if (section) section.open = true;
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
