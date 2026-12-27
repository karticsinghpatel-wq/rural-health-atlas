import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mapshaper from 'mapshaper';
import { geoArea } from 'd3-geo';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INPUT_PATH = path.join(ROOT, 'in.json');
const OUTPUT_PATH = path.join(ROOT, 'src', 'data', 'india-states.json');

const raw = JSON.parse(fs.readFileSync(INPUT_PATH, 'utf8'));
const rawById = Object.fromEntries(raw.features.map((f) => [f.properties.id, f]));

// Simplify topologically using mapshaper:
// -explode + -simplify weighted 40% keep-shapes + -dissolve2 preserves small islands (e.g. Lakshadweep 24 islands)
// -o gj2008 preserves clockwise exterior rings expected by d3-geo
const cmd = [
  `-i "${INPUT_PATH}"`,
  '-explode',
  '-simplify weighted 40% keep-shapes',
  '-dissolve2 id copy-fields=name,source',
  '-o format=geojson gj2008 precision=0.0001 out.json',
].join(' ');

const result = await mapshaper.applyCommands(cmd);
const buf = result['out.json'];
const geo = JSON.parse(buf.toString('utf8'));

if (geo.features.length !== 36) {
  throw new Error(`Expected 36 features, got ${geo.features.length}`);
}

for (const feat of geo.features) {
  const id = feat.properties?.id;
  if (!id || !rawById[id]) {
    throw new Error(`Unknown or missing feature id: ${id}`);
  }
  const area = geoArea(feat);
  if (!(area > 0 && area < 0.5)) {
    throw new Error(`Invalid spherical area for ${id}: ${area} (possible winding error)`);
  }
}

const compactJson = JSON.stringify(geo);
fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.writeFileSync(OUTPUT_PATH, compactJson);

const sizeKB = fs.statSync(OUTPUT_PATH).size / 1024;
console.log(`Wrote ${OUTPUT_PATH} (${sizeKB.toFixed(1)} KB, ${geo.features.length} features)`);
if (sizeKB >= 400) {
  throw new Error(`Simplified GeoJSON exceeds 400 KB limit: ${sizeKB.toFixed(1)} KB`);
}
