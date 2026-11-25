import { Heading } from "@/components/editorial";
import { ProfileEditor } from "@/features/profile/editor";
import { ProfilePrivacy } from "@/features/profile/storage";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return <>
    <Heading title="Profile" description="Edit your academic and professional details. Leave unknown fields blank." />
    <ProfilePrivacy />
    <ProfileEditor />
  </>;
}
