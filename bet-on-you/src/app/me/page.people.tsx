import type { Metadata } from "next";
import { MyProfile } from "@/components/people/my-profile";
import { PeopleTabs } from "@/components/shell/tabs";

export const metadata: Metadata = { title: "Your profile" };

export default function MePage() {
  return (
    <>
      <PeopleTabs />
      <MyProfile />
    </>
  );
}
