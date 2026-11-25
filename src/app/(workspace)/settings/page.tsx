import { Heading } from "@/components/editorial";
import { ProfileSettings } from "@/features/profile/settings";
import { ProfilePrivacy } from "@/features/profile/storage";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return <div className="workspace-narrow">
    <Heading title="Settings" />
    <ProfilePrivacy />
    <ProfileSettings />
  </div>;
}
