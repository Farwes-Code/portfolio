import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FadeIn, Icon, Label, Lines, Scramble } from "@/components/ui";
import { ProjectArt } from "@/components/Visuals";
import { TLink } from "@/components/Transition";
import { projects } from "@/content/site";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = projects.find((x) => x.slug === slug);
  return { title: p?.title ?? "Project", description: p?.summary };
}

export default async function ProjectPage(props: PageProps<"/projects/[slug]">) {
  const { slug } = await props.params;
  const i = projects.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];

  return (
    <article className="mx-auto max-w-6xl px-6 pb-32 pt-32 md:pt-40">
      <TLink href="/projects" className="micro text-zinc-500 transition-colors hover:text-blue-400">
        ← All projects
      </TLink>

      <p className="mt-12 font-mono text-xs uppercase tracking-[0.3em] text-blue-400">
        <Scramble text={`/ ${String(i + 1).padStart(2, "0")} — ${p.tag}`} />
      </p>
      <h1 className="mt-5 text-6xl font-semibold leading-[0.95] tracking-[-0.04em] md:text-8xl">
        <Lines onView={false} lines={[p.title]} />
      </h1>
      <p className="mt-6 max-w-2xl text-xl text-zinc-400">{p.short}</p>

      <div className="mt-14 aspect-[385/161] overflow-hidden rounded-2xl border border-white/10">
        <ProjectArt project={p} />
      </div>

      <div className="mt-16 grid gap-12 md:grid-cols-3">
        <dl className="space-y-8">
          {[
            ["Role", p.role],
            ["Context", p.tag],
            ["Stack", p.stack.join(" · ")],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="micro text-zinc-500">{k}</dt>
              <dd className="mt-2 text-zinc-200">{v}</dd>
            </div>
          ))}
          <TLink
            href={p.github}
            className="inline-flex items-center gap-3 rounded-xl border border-white/15 px-5 py-3 font-mono text-xs uppercase tracking-[0.2em] transition-colors hover:border-blue-500 hover:text-blue-400"
          >
            <Icon name="github" className="h-5 w-5" /> GitHub
          </TLink>
        </dl>
        <div className="md:col-span-2">
          <Label>Overview</Label>
          <p className="mt-6 text-2xl leading-relaxed text-zinc-200">{p.summary}</p>
          <Label className="mt-16">What I did</Label>
          <FadeIn className="mt-6">
            {p.points.map((pt, k) => (
              <p key={k} className="flex gap-5 border-t border-white/10 py-5 text-zinc-300 last:border-b">
                <span className="font-mono text-xs text-blue-400">{String(k + 1).padStart(2, "0")}</span>
                {pt}
              </p>
            ))}
          </FadeIn>
        </div>
      </div>

      <TLink href={`/projects/${next.slug}`} className="group mt-32 block border-t border-white/10 pt-10">
        <p className="micro text-zinc-500">Next project</p>
        <p className="mt-4 text-5xl font-semibold tracking-[-0.04em] transition-colors group-hover:text-blue-400 md:text-7xl">
          {next.title} <span className="inline-block transition-transform duration-500 group-hover:translate-x-3">→</span>
        </p>
      </TLink>
    </article>
  );
}
