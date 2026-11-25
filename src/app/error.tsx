"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="empty" role="alert">
    <h1>Page unavailable</h1>
    <p>The page could not be loaded. Try again.</p>
    <Button onClick={reset}>Try again</Button>
  </div>;
}
