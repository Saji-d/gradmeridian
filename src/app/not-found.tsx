import Link from "next/link";

export default function NotFound() {
  return <div className="empty">
    <h1>Page not found</h1>
    <p>This page or catalogue entry could not be found.</p>
    <Link href="/">Return to Study Abroad</Link>
  </div>;
}
