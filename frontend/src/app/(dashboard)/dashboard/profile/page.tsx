import type { Metadata } from "next";

import { ProfilePlaceholder } from "@/features/dashboard/components/profile-placeholder";

export const metadata: Metadata = {
  title: "User profile",
  description: "Your personal details, password and account security.",
};

export default function ProfilePage() {
  return <ProfilePlaceholder />;
}
