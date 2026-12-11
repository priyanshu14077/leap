import type { Metadata } from "next";
import { getProfileState } from "@/lib/data";
import { currentUser } from "@/lib/session";
import { ProfileView } from "./view";

export const metadata: Metadata = { title: "Profile & targets" };

export default async function ProfilePage() {
  const user = await currentUser();
  const state = await getProfileState(user.id);
  return <ProfileView state={state} />;
}
