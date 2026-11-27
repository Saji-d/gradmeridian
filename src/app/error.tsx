"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return <div className="empty state-page" role="alert">
    <CircleAlert size={24} aria-hidden="true" />
    <h1>Page unavailable</h1>
    <p>The page could not be loaded. Try again.</p>
    <Button onClick={retry}>Try again</Button>
  </div>;
}
