import type { Metadata } from "next";
import { Accent, Clock, FadeIn, Icon, Label, Letters, Lines, Marquee, Scramble } from "@/components/ui";
import { CareerTimeline, Globe, HalftonePortrait, Waves } from "@/components/Visuals";
import { TLink } from "@/components/Transition";
import { Curtain } from "@/components/Curtain";
import { Skills } from "@/components/Skills";
import { Swarm } from "@/components/Swarm";
import { career, contactChips, education, profile, skills } from "@/content/site";

export const metadata: Metadata = { title: "About" };

export default function About() {
  const [user, domain] = profile.email.split("@");
  return (
    <>
      {/* ---------- Hero: halftone portrait ---------- */}
      <Curtain>
        <div className="absolute left-1/2 top-[20%] h-[48%] w-[min(100vw,44rem)] -translate-x-1/2 md:top-[5.5%] md:h-[88%]">
          <HalftonePortrait src={profile.portrait} />
        </div>

        <div data-curtain-fade className="absolute right-5 top-[10%] text-right md:right-10 md:top-[45.5%]">
          <p className="font-mono text-xs tracking-[0.25em] text-zinc-300">
            <Clock />
          </p>
          <p className="micro mt-3 tracking-[0.25em] text-zinc-500">
            {profile.city}, {profile.countryCode} · {profile.timezoneLabel}
          </p>
          {profile.openToWork && (
            <p className="micro mt-3 flex items-center justify-end gap-2 tracking-[0.25em] text-zinc-400">
              <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Open to work
            </p>
          )}
        </div>

        <div data-curtain-fade className="absolute bottom-28 left-5 md:bottom-[13%] md:left-10">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-blue-400">
            <Scramble text={`/ ${profile.role}`} delay={0.3} />
          </p>
          <h1 className="mt-4 font-display text-[3.25rem] uppercase leading-[0.92] tracking-[0.03em] md:text-[4.5rem]">
            <Lines onView={false} lines={[profile.firstName, profile.lastName]} />
          </h1>
        </div>

        <div data-curtain-fade className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3">
          <span className="micro tracking-[0.3em] text-zinc-500">Scroll</span>
          <span className="relative h-12 w-px overflow-hidden">
            <span className="scroll-cue absolute inset-0 bg-blue-500" />
          </span>
        </div>

        <div data-curtain-fade className="micro absolute bottom-10 right-5 text-right md:right-10">
          <p className="text-zinc-300">{profile.codingSince}</p>
          <p className="mt-1 text-zinc-600">Coding since</p>
        </div>
      </Curtain>

      {/* ---------- Intro + globe ---------- */}
      <section className="mx-auto grid max-w-[66rem] items-center gap-16 px-6 py-32 md:grid-cols-[32rem_30rem] md:justify-between md:px-0 md:pb-40 md:pt-28">
        <div>
          <h2 className="font-display text-[2.6rem] uppercase leading-[1] tracking-[0.03em] md:text-6xl">
            <Accent text={profile.aboutHeading} />
          </h2>
          <FadeIn>
            <p className="mt-12 max-w-md text-base leading-[1.625] text-zinc-400">{profile.bio}</p>
          </FadeIn>
        </div>
        <div className="mx-auto w-full max-w-[30rem]">
          <Globe lat={profile.coords.lat} lon={profile.coords.lon} />
          <p className="mt-6 text-center font-mono text-xs uppercase tracking-[0.3em] text-white/90">
            {profile.city}, {profile.country}
          </p>
          <p className="micro mt-2 text-center text-blue-400">{profile.coords.label}</p>
        </div>
      </section>

      {/* ---------- Education ---------- */}
      <section className="relative overflow-hidden border-t border-white/5 py-24">
        <div className="mx-auto max-w-[75rem] px-6">
          <Label>Education</Label>
          <h2 className="mt-12 font-display text-5xl uppercase leading-none tracking-[0.02em] md:text-[4.5rem]">
            <Letters text="Where it started" />
          </h2>
        </div>
        <div className="relative mt-12">
          <Waves className="absolute inset-x-0 top-1/2 h-60 w-full -translate-y-1/2" />
          <FadeIn className="relative mx-auto grid max-w-[75rem] gap-6 px-6 md:grid-cols-2">
            {education.map((e, i) => (
              <article key={e.title} style={{ animationDelay: `${i * 0.9}s` }} className="edu-float relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-md transition-[border-color,box-shadow] duration-300 hover:border-blue-400/40 hover:shadow-[0_24px_60px_-24px_rgba(59,130,246,0.55)]">
                <span aria-hidden className="absolute -top-3 right-3 font-mono text-8xl font-semibold text-white/5">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="micro flex items-center gap-2 tracking-[0.25em] text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                  {e.period}
                </p>
                <h3 className="mt-6 max-w-md text-2xl font-semibold leading-snug">{e.title}</h3>
                <p className="mt-2 text-sm font-medium text-blue-300">{e.place}</p>
                <div className="my-6 h-px bg-white/10" />
                <p className="font-mono text-[0.68rem] uppercase leading-[1.7] tracking-[0.2em] text-zinc-400">{e.text}</p>
              </article>
            ))}
          </FadeIn>
        </div>
      </section>

      {/* ---------- Career ---------- */}
      <section id="career" className="scroll-mt-20 border-t border-white/5 py-24">
        <div className="mx-auto max-w-[75rem] px-6">
          <Label>Career</Label>
          <h2 className="sr-only">The path so far</h2>
        </div>
        <div className="mx-auto mt-16 max-w-[64rem] px-6 md:px-0">
          <CareerTimeline items={career} />
        </div>
      </section>

      {/* ---------- Skills ---------- */}
      <section className="border-t border-white/5 py-24">
        <div className="mx-auto max-w-[75rem] px-6">
          <Label>Skills</Label>
          <Skills skills={skills} />
        </div>
      </section>

      {/* ---------- Contact ---------- */}
      <section id="contact" className="relative flex min-h-screen scroll-mt-20 flex-col justify-center overflow-hidden border-t border-white/5 py-24">
        <div className="pointer-events-none absolute inset-0 z-0 opacity-70">
          <Swarm />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-[75rem] px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Label>Get in touch</Label>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-blue-400">Now accepting inquiries</p>
          </div>
          <TLink
            href={`mailto:${profile.email}`}
            className="mt-14 block break-all text-[2rem] font-semibold leading-none tracking-[-0.04em] transition-opacity hover:opacity-80 sm:text-5xl md:text-[4.75rem]"
          >
            {user}
            <span className="text-blue-500">@</span>
            {domain}
          </TLink>
          <Marquee items={contactChips} className="mt-12 border-y border-white/10 py-4 font-mono text-xs uppercase tracking-[0.2em] text-zinc-500" />
          <FadeIn className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {profile.socials.map((s) => (
              <TLink
                key={s.label}
                href={s.href}
                className="group flex flex-col items-center justify-center gap-4 rounded-xl border border-white/15 h-[7.125rem] transition-colors duration-500 hover:border-blue-500/70 hover:bg-white/[0.02]"
              >
                <span className="text-zinc-200 transition-colors group-hover:text-blue-400">
                  <Icon name={s.icon} />
                </span>
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-300">{s.label}</span>
              </TLink>
            ))}
          </FadeIn>
        </div>
      </section>
    </>
  );
}
