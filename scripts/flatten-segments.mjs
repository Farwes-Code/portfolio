// Static export writes segment prefetch files as nested folders, e.g.
//   out/about/__next.<id>/about/__PAGE__.txt
// but the client router requests them with dots instead of slashes:
//   /about/__next.<id>.about.__PAGE__.txt
// A static host has no Next.js server to translate, so copy each file to the
// dotted name next to its folder. Run after `next build`.
import { copyFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../out/", import.meta.url));
let made = 0;

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (!statSync(p).isDirectory()) continue;
    if (name.startsWith("__next.")) {
      for (const f of files(p)) {
        const dotted = join(dir, `${name}.${relative(p, f).split(sep).join(".")}`);
        if (!existsSync(dotted)) {
          copyFileSync(f, dotted);
          made++;
        }
      }
    } else {
      walk(p);
    }
  }
}

if (!existsSync(out)) {
  console.error("flatten-segments: no out/ folder, run `next build` first");
  process.exit(1);
}
walk(out);
console.log(`flatten-segments: wrote ${made} prefetch file(s)`);
