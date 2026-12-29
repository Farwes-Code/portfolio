# Mohamed Farwes — Portfolio

Next.js 16 (App Router, React 19, Turbopack) · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger · Lenis · React Three Fiber.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Edit your content

Everything on the site (name, bio, projects, education, career, skills, achievements, links) is in
**`src/content/site.ts`**. Change it, save, done. In `aboutHeading`, words wrapped in `[ ]` turn blue.

- Photo: `public/images/farwes.jpg`. The halftone portrait uses `public/images/farwes-portrait.png`, a background-removed crop.
- Résumé: `public/Mohamed_Farwes_CV.pdf`
- Each project's `github` link points to your GitHub profile for now. Replace it with the repo URL.
- Globe dots: `node scripts/land-dots.mjs` regenerates `src/content/land-dots.json`.

## Structure

```
src/app/(site)/        / (hero) · /about (#career, #contact) · /projects · /projects/[slug] · /achievements
src/components/        Navbar · SmoothScroll (Lenis + GSAP ticker) · Transition (pixel route change)
                       Scene (halftone 3D) · Visuals (halftone portrait, dotted globe, waves, career line, project art)
                       Projects (pinned showcase) · Achievements · ui
src/lib/motion.ts      animation helpers (all respect prefers-reduced-motion)
```

## Deploy (Vercel)

Push to GitHub → import the repo on vercel.com → Deploy. No environment variables needed.
Optionally set `NEXT_PUBLIC_SITE_URL` to your final domain for social-share previews.
