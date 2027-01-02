/**
 * Shows the venues that are made from values (../src/algorithms/venue, docs/venues.md).
 *   bun scripts/venue.ts                       what may be asked of one, and the examples with their size
 *   bun scripts/venue.ts page                  one HTML to try them out by hand: it opens without a server
 *   bun scripts/venue.ts glb <example> [--<value>=<...>]... [--seed=7]   one as a GLB, the seats in it
 * All go to verification-reports/venues (not kept by git).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
	examples,
	kinds,
	type VenueExample,
	type VenueValues,
	venue,
	venueValues,
} from "../src/algorithms/venue";
import { choiceOf } from "../src/algorithms/values";
import { venueGlb } from "./venues/glb";
import { venuePage } from "./venues/build";

const out = join(import.meta.dir, "../verification-reports/venues");
const args = process.argv.slice(2);
const [what, name = "basement-club"] = args.filter(
	(arg) => !arg.startsWith("--"),
);
if (!what) {
	for (const [value, own] of Object.entries(venueValues()))
		console.log(`--${value}=${own.usual} (${choiceOf(own)}): ${own.means}`);
	console.log(`\nWhat is not said goes by the kind: ${kinds.join(", ")}\n`);
	for (const [example, values] of Object.entries(examples)) {
		const { seats, standing } = venue(values, 7);
		console.log(
			`${example}: ${[seats && `${seats} seats`, standing && `about ${standing} standing`].filter(Boolean).join(", ")}`,
		);
	}
	process.exit();
}
mkdirSync(out, { recursive: true });
if (what === "page") {
	const file = join(out, "venues.html");
	await Bun.write(file, await venuePage());
	console.log(file);
} else if (what === "glb") {
	if (!Object.hasOwn(examples, name))
		throw new Error(`no example is called ${name}: ${Object.keys(examples)}`);
	const { seed = "7", ...said } = Object.fromEntries(
		args
			.filter((arg) => arg.startsWith("--"))
			.map((arg) => arg.slice(2).split("=") as [string, string]),
	);
	const table = venueValues();
	const values = {
		...examples[name as VenueExample],
		...Object.fromEntries(
			Object.entries(said).map(([value, text]) => [
				value,
				"of" in (table[value as keyof typeof table] ?? { of: 0 })
					? text
					: Number(text),
			]),
		),
	} as VenueValues;
	const made = venue(values, Number(seed));
	const file = join(out, `${name}.glb`);
	await Bun.write(file, await venueGlb(made));
	console.log(file);
	for (const { what: value, there, why } of made.told)
		console.log(`  ${value} is ${there}: ${why}`);
} else throw new Error(`page or glb, not ${what}`);
