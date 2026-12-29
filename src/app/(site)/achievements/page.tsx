import type { Metadata } from "next";
import { AchievementWall } from "@/components/Achievements";
import { achievementGroups } from "@/content/site";

export const metadata: Metadata = { title: "Achievements" };

export default function AchievementsPage() {
  return (
    <>
      <h1 className="sr-only">Achievements</h1>
      <AchievementWall groups={achievementGroups} />
    </>
  );
}
