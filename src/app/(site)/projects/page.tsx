import type { Metadata } from "next";
import { ProjectShowcase } from "@/components/Projects";
import { projects } from "@/content/site";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return (
    <>
      <h1 className="sr-only">Projects</h1>
      <ProjectShowcase projects={projects} />
    </>
  );
}
