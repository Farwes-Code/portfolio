import { Clock, Lines, Scramble, TouchButton } from "@/components/ui";
import { Stars } from "@/components/Stars";
import { Scene3D } from "@/components/Visuals";
import { profile } from "@/content/site";

export default function Home() {
  return (
    <section className="relative h-[100svh] min-h-[600px] overflow-hidden">
      <Stars />

      {/* centerpiece */}
      <div className="robot-glow absolute left-1/2 top-[8%] h-[62%] w-[min(92vw,44rem)] -translate-x-1/2 md:top-[9%] md:h-[86%]">
        <Scene3D shape="robot" href="/about" />
      </div>

      {/* left status line */}
      <p className="micro absolute left-5 top-[48%] hidden text-zinc-500 md:left-10 md:block">
        <Clock /> <span className="ml-3">{profile.city} / {profile.timezoneLabel}</span>
        <span className="ml-3 text-zinc-300">/ {profile.status}</span>
      </p>

      {/* right tagline */}
      <div className="micro absolute right-5 top-[50%] hidden text-right md:right-10 md:block">
        <p className="text-zinc-300">{profile.tagline}</p>
        <p className="mt-1 text-zinc-500">
          from {profile.city}, {profile.countryCode}
        </p>
      </div>

      {/* name */}
      <div className="absolute bottom-24 left-5 md:bottom-12 md:left-10">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-blue-400">
          <Scramble text={`/ ${profile.role}`} delay={0.4} />
        </p>
        <h1 className="mt-4 font-display text-[3.25rem] uppercase leading-[0.92] tracking-[0.03em] md:text-[4.5rem]">
          <Lines onView={false} delay={0.15} lines={[profile.firstName, profile.lastName]} />
        </h1>
      </div>

      <p className="micro absolute bottom-6 left-5 text-zinc-500 md:hidden">
        <Clock /> · {profile.city} / {profile.timezoneLabel}
      </p>

      <div className="absolute bottom-12 right-5 hidden md:right-10 md:block">
        <TouchButton />
      </div>
    </section>
  );
}
