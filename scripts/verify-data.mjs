import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoArea } from 'd3-geo';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const states = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/states.json'), 'utf8'));
const national = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/national.json'), 'utf8'));
const rawGeo = JSON.parse(fs.readFileSync(path.join(ROOT, 'in.json'), 'utf8'));
const simpGeoPath = path.join(ROOT, 'src/data/india-states.json');
const simpGeo = JSON.parse(fs.readFileSync(simpGeoPath, 'utf8'));

// 1. Verify GeoJSON size, feature count, 1-to-1 join, Lakshadweep, J&K/Ladakh, and clockwise winding
const geoBytes = fs.statSync(simpGeoPath).size;
assert.ok(geoBytes < 400 * 1024, `GeoJSON must be < 400 KB, got ${(geoBytes / 1024).toFixed(1)} KB`);
assert.equal(simpGeo.features.length, 36, 'Simplified GeoJSON must have 36 features');
assert.equal(Object.keys(states).length, 36, 'states.json must have 36 units');

const rawById = Object.fromEntries(rawGeo.features.map((f) => [f.properties.id, f]));
for (const feat of simpGeo.features) {
  const id = feat.properties.id;
  assert.ok(states[id], `Missing state data for GeoJSON id ${id}`);
  const area = geoArea(feat);
  assert.ok(area > 0 && area < 0.1, `Feature ${id} has suspicious spherical area ${area} (winding check)`);
}

const ld = simpGeo.features.find((f) => f.properties.id === 'INLD');
assert.ok(ld && ld.geometry.type === 'MultiPolygon' && ld.geometry.coordinates.length === 24, 'Lakshadweep must keep all 24 islands');

for (const id of ['INJK', 'INLA']) {
  const simpArea = geoArea(simpGeo.features.find((f) => f.properties.id === id));
  const rawArea = geoArea(rawById[id]);
  const pctDiff = (Math.abs(simpArea - rawArea) / rawArea) * 100;
  assert.ok(pctDiff < 0.1, `${id} boundary altered by ${pctDiff.toFixed(3)}%`);
}

// 2. Verify All-India published totals from Appendix A
assert.equal(national.facilities.sc.total05, 146026);
assert.equal(national.facilities.phc.total05, 23236);
assert.equal(national.facilities.chc.total05, 3346);
assert.equal(national.facilities.sc.total24, 167230);
assert.equal(national.facilities.phc.total24, 25785);
assert.equal(national.facilities.chc.total24, 5639);
assert.equal(national.facilities.sc.total25, 168364);
assert.equal(national.facilities.phc.total25, 25886);
assert.equal(national.facilities.chc.total25, 5663);

// Buildings published sums
assert.equal(national.buildings.sc.allIndia2005.govt, 63901);
assert.equal(national.buildings.sc.allIndia2005.rented, 50338);
assert.equal(national.buildings.sc.allIndia2005.free, 14295);
assert.equal(national.buildings.sc.allIndia2025.govt, 121162);
assert.equal(national.buildings.sc.allIndia2025.rented, 23363);
assert.equal(national.buildings.sc.allIndia2025.free, 23839);

assert.equal(national.buildings.phc.allIndia2005.govt, 16023);
assert.equal(national.buildings.phc.allIndia2025.govt, 24169);
assert.equal(national.buildings.chc.allIndia2005.govt, 2822);
assert.equal(national.buildings.chc.allIndia2025.govt, 5572);

// Specialists 2025 published totals
assert.equal(national.staff.specialists.allIndia2025.san, 14151);
assert.equal(national.staff.specialists.allIndia2025.pos, 5913);
assert.equal(national.staff.specialists.allIndia2025.vacIgnoringSurplus, 8238);

// 3. Verify all staff 2025 column sums against Appendix A totals
assert.equal(national.staff.doctors.allIndia2025.req, 25886);
assert.equal(national.staff.doctors.allIndia2025.san, 38495);
assert.equal(national.staff.doctors.allIndia2025.pos, 29092);
assert.equal(national.staff.doctors.allIndia2025.vacIgnoringSurplus, 9408);
assert.equal(national.staff.doctors.allIndia2025.shortIgnoringSurplus, 3378);

assert.equal(national.staff.radiographers.allIndia2025.req, 5663);
assert.equal(national.staff.radiographers.allIndia2025.san, 5088);
assert.equal(national.staff.radiographers.allIndia2025.pos, 3607);
assert.equal(national.staff.radiographers.allIndia2025.vacIgnoringSurplus, 1481);
assert.equal(national.staff.radiographers.allIndia2025.shortIgnoringSurplus, 2217);

assert.equal(national.staff.pharmacists.allIndia2025.req, 31549);
assert.equal(national.staff.pharmacists.allIndia2025.san, 36680);
assert.equal(national.staff.pharmacists.allIndia2025.pos, 27498);
assert.equal(national.staff.pharmacists.allIndia2025.vacIgnoringSurplus, 9185);
// Note: 5762 treating Meghalaya -24 as surplus (0 gap), vs raw PDF total 5738
assert.equal(national.staff.pharmacists.allIndia2025.shortIgnoringSurplus, 5762);

assert.equal(national.staff.labTechs.allIndia2025.req, 37212);
assert.equal(national.staff.labTechs.allIndia2025.san, 34551);
assert.equal(national.staff.labTechs.allIndia2025.pos, 26709);
assert.equal(national.staff.labTechs.allIndia2025.vacIgnoringSurplus, 7842);
assert.equal(national.staff.labTechs.allIndia2025.shortIgnoringSurplus, 10745);

assert.equal(national.staff.nurses.allIndia2025.req, 108402);
assert.equal(national.staff.nurses.allIndia2025.san, 94354);
assert.equal(national.staff.nurses.allIndia2025.pos, 71417);
assert.equal(national.staff.nurses.allIndia2025.vacIgnoringSurplus, 22937);
assert.equal(national.staff.nurses.allIndia2025.shortIgnoringSurplus, 39371);

// 4. Verify every like-for-like benchmark figure from the prompt
const expectedStaff = [
  { key: 'doctors', units: 28, pos05: 20285, pos25: 24554, chg: '+21.0%', f05: '83.0%', f25: '79.0%' },
  { key: 'specialists', units: 25, pos05: 3544, pos25: 3314, chg: '-6.5%', f05: '50.1%', f25: '44.1%' },
  { key: 'radiographers', units: 25, pos05: 1334, pos25: 2609, chg: '+95.6%', f05: '80.1%', f25: '76.4%' },
  { key: 'pharmacists', units: 28, pos05: 17691, pos25: 21621, chg: '+22.2%', f05: '84.0%', f25: '77.0%' },
  { key: 'labTechs', units: 28, pos05: 12277, pos25: 21165, chg: '+72.4%', f05: '84.3%', f25: '80.1%' },
  { key: 'nurses', units: 28, pos05: 28913, pos25: 60430, chg: '+109.0%', f05: '84.9%', f25: '78.2%' },
];

for (const exp of expectedStaff) {
  const lfl = national.staff[exp.key].likeForLike;
  assert.equal(lfl.unitCount, exp.units, `${exp.key} unitCount`);
  assert.equal(lfl.pos05, exp.pos05, `${exp.key} pos05`);
  assert.equal(lfl.pos25, exp.pos25, `${exp.key} pos25`);
  const chgStr = `${lfl.posChangePct >= 0 ? '+' : ''}${lfl.posChangePct.toFixed(1)}%`;
  assert.equal(chgStr, exp.chg, `${exp.key} changePct`);
  assert.equal(`${lfl.fill05.toFixed(1)}%`, exp.f05, `${exp.key} fill05`);
  assert.equal(`${lfl.fill25.toFixed(1)}%`, exp.f25, `${exp.key} fill25`);
}

// Government building like-for-like benchmarks
assert.equal(`${national.buildings.sc.likeForLike.pct05.toFixed(1)}%`, '49.7%');
assert.equal(`${national.buildings.sc.likeForLike.pct25.toFixed(1)}%`, '74.2%');
assert.equal(`${national.buildings.phc.likeForLike.pct05.toFixed(1)}%`, '78.0%');
assert.equal(`${national.buildings.phc.likeForLike.pct25.toFixed(1)}%`, '95.4%');
assert.equal(`${national.buildings.chc.likeForLike.pct05.toFixed(1)}%`, '91.6%');
assert.equal(`${national.buildings.chc.likeForLike.pct25.toFixed(1)}%`, '98.4%');

// Name overrides
assert.equal(states.INOR.name, 'Odisha');
assert.equal(states.INUT.name, 'Uttarakhand');

console.log('ALL DATA & GEOJSON VERIFICATION CHECKS PASSED!');
