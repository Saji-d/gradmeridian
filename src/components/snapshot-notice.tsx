import { getAcademics, getScholarships } from "@/lib/scholarship-data";

export async function SnapshotNotice() {
  const [scholarships, academics] = await Promise.all([getScholarships(), getAcademics()]);
  return (scholarships.usingSnapshot || academics.usingSnapshot) && <p className="workspace-notice" role="status">
    The online catalogue is unavailable. You’re viewing the reviewed snapshot.
  </p>;
}
