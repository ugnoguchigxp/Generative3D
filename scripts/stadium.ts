/**
 * Shows the grounds for baseball and football that are made from values (../src/algorithms/stadium, docs/stadiums.md).
 *   bun scripts/stadium.ts                       what may be asked of one, and the examples with their size
 *   bun scripts/stadium.ts page                  one HTML to try them out by hand: it opens without a server
 *   bun scripts/stadium.ts glb <example> [--<value>=<...>]... [--seed=7] [--each] [--plain]   one as a GLB
 * A GLB is packed for the web: the reader needs meshopt, as three.js has it. `--plain`: for Blender and any other program,
 * many times larger. `--each`: seat by seat, with all that is otherwise seen only from near by.
 * All go to verification-reports/stadiums (not kept by git).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
	examples,
	kinds,
	type Stadium,
	stadium,
	type StadiumExample,
	type StadiumValues,
	stadiumValues,
} from "../src/algorithms/stadium";
import { choiceOf } from "../src/algorithms/values";
import { stadiumPage } from "./stadiums/build";
import { stadiumGlb } from "./stadiums/glb";

const out = join(import.meta.dir, "../verification-reports/stadiums");
const args = process.argv.slice(2);
const flags = ["--each", "--plain"];
const [what, name = "koshien"] = args.filter((arg) => !arg.startsWith("--"));
const sizeOf = ({ people, plan: { event } }: Stadium) =>
	[
		people.seats && `${people.seats} seats`,
		people.standing && `${people.standing} standing`,
		people.floor && `${people.floor} on the field`,
		event?.use === "exhibition" &&
			`${Math.round(event.area)} square metres of covered floor`,
	]
		.filter(Boolean)
		.join(", ") || "no stands";
if (!what) {
	for (const [value, own] of Object.entries(stadiumValues()))
		console.log(`--${value}=${own.usual} (${choiceOf(own)}): ${own.means}`);
	console.log(`\nWhat is not said goes by the kind: ${kinds.join(", ")}\n`);
	for (const [example, values] of Object.entries(examples))
		console.log(`${example}: ${sizeOf(stadium(values, 7))}`);
	process.exit();
}
mkdirSync(out, { recursive: true });
if (what === "page") {
	const file = join(out, "stadiums.html");
	await Bun.write(file, await stadiumPage());
	console.log(file);
} else if (what === "glb") {
	if (!Object.hasOwn(examples, name))
		throw new Error(`no example is called ${name}: ${Object.keys(examples)}`);
	const { seed = "7", ...said } = Object.fromEntries(
		args
			.filter((arg) => arg.startsWith("--") && !flags.includes(arg))
			.map((arg) => arg.slice(2).split("=") as [string, string]),
	);
	const table = stadiumValues();
	const values = {
		...examples[name as StadiumExample],
		...Object.fromEntries(
			Object.entries(said).map(([value, text]) => [
				value,
				"of" in (table[value as keyof typeof table] ?? { of: 0 })
					? text
					: Number(text),
			]),
		),
	} as StadiumValues;
	const made = stadium(values, Number(seed));
	const use = made.values.use === "match" ? "" : `-${made.values.use}`;
	const file = join(out, `${name}${use}.glb`);
	const glb = await stadiumGlb(made, {
		each: args.includes("--each"),
		plain: args.includes("--plain"),
	});
	await Bun.write(file, glb);
	console.log(
		`${file}\n  ${(glb.length / 1e6).toFixed(1)} MB, ${sizeOf(made)}`,
	);
	for (const { what: value, there, why } of made.told)
		console.log(`  ${value} is ${there}: ${why}`);
	for (const note of made.notes) console.log(`  to reckon with: ${note}`);
} else throw new Error(`page or glb, not ${what}`);
