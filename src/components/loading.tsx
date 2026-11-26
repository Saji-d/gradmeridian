export function Loading({ label = "Loading GradMeridian…" }: { label?: string }) {
  return <div className="loading" role="status">
    <p>{label}</p>
    <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
  </div>;
}
