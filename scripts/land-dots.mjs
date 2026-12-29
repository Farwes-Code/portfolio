// Generates src/content/land-dots.json: [lon, lat] points on land, for the dotted globe.
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";
const topo = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/land-110m.json", import.meta.url)));
const land = feature(topo, topo.objects.land);
const pts = [];
const step = 1.05;
for (let lat = -84; lat <= 84; lat += step) {
  const r = Math.cos((lat * Math.PI) / 180);
  const n = Math.max(1, Math.round((360 / step) * r));
  for (let i = 0; i < n; i++) {
    const lon = -180 + (i * 360) / n;
    if (geoContains(land, [lon, lat])) pts.push([+lon.toFixed(2), +lat.toFixed(2)]);
  }
}
writeFileSync(new URL("../src/content/land-dots.json", import.meta.url), JSON.stringify(pts));
console.log("dots:", pts.length);
