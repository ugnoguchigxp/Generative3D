/**
 * The household's things: builds them in Blender (./build.py), makes their files (./pack.ts) and checks them (./specs.ts).
 *   bun scripts/household/make.ts [name...] [--packed]
 * With names only those are built anew; with `--packed` what Blender wrote the last time is packed again.
 * The originals (.blend) stay beside this, the files go to src/parts/household/assets; one with a fault goes to the
 * work folder instead, and the part keeps what it had. Turned vessels need only their originals.
 * ./look.ts takes their pictures.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { vesselOf } from "../../src/parts/household/vessels";
import { blender, workOf } from "../workshop";
import { packed, ready, type Raw } from "./pack";
import { checked, turned } from "./read";
import { MOST, names, sections, specs, type Name, type Spec } from "./specs";

const raw = join(workOf("household"), "raw");
const aside = join(workOf("household"), "aside");
const assets = join(import.meta.dir, "../../src/parts/household/assets");
const asked = process.argv.slice(2).filter((name) => !name.startsWith("--"));
for (const name of asked)
	if (!names.includes(name as Name)) throw new Error(`no such thing: ${name}`);
const wanted = asked.length ? (asked as Name[]) : names;
if (!process.argv.includes("--packed")) {
	const profiles = join(raw, `sections-${process.pid}.json`);
	writeFileSync(profiles, JSON.stringify(sections));
	const run = await blender(
		"household",
		join(import.meta.dir, "build.py"),
		[raw, import.meta.dir, profiles, ...wanted],
		{ gigabytes: 8, seconds: 540 },
	).finally(() => rmSync(profiles, { force: true }));
	console.log(run.said);
	if (run.code) process.exit(1);
}
await ready;
mkdirSync(aside, { recursive: true });
let bad = 0;
function packedFile(name: Name) {
	const spec: Spec = specs[name];
	const from: Raw = JSON.parse(readFileSync(join(raw, `${name}.json`), "utf8"));
	return packed(from, spec.step ?? 0.1, spec.fine);
}
for (const name of wanted) {
	const section = sections[name];
	const model = section ? vesselOf(section) : packedFile(name);
	const { size, triangles, drawn, faults } = await checked(name, model);
	const bytes = model instanceof Uint8Array ? model.length : 0;
	console.log(
		`${name}: ${bytes} bytes${bytes > MOST ? ` (over ${MOST})` : ""}, ${triangles} triangles (${drawn} drawn), ${size.map((v) => v.toFixed(1)).join(" x ")} mm`,
	);
	faults.push(...(await turned(name, model)));
	if (model instanceof Uint8Array) {
		const file = `${name}.glb`;
		writeFileSync(join(faults.length ? aside : assets, file), model);
		if (!faults.length) rmSync(join(aside, file), { force: true });
	}
	if (faults.length) bad++;
	for (const fault of faults) console.error(`${name}: ${fault}`);
}
if (bad) process.exit(1);
