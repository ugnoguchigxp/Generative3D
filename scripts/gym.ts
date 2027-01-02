/**
 * Shows the halls for sports that are made from values (../src/algorithms/gym, docs/gyms.md).
 *   bun scripts/gym.ts                       what may be asked of one, and the examples with their size
 *   bun scripts/gym.ts courts                how many courts of each sport go into each example
 *   bun scripts/gym.ts page                  one HTML to try them out by hand: it opens without a server
 *   bun scripts/gym.ts glb <example> [--<value>=<...>]... [--seed=7] [--each] [--plain]   one as a GLB
 * A GLB is packed for the web: the reader needs meshopt, as three.js has it. `--plain`: for Blender and any other program,
 * many times larger. `--each`: seat by seat, with all that is otherwise seen only from near by.
 * All go to verification-reports/gyms (not kept by git).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
	courtsIn,
	examples,
	type Gym,
	gym,
	type GymExample,
	type GymValues,
	gymValues,
	kinds,
} from "../src/algorithms/gym";
import { choiceOf } from "../src/algorithms/values";
import { gymHall } from "../src/stages/gym";
import { gymPage } from "./gyms/build";
import { seatedGlb } from "./stadiums/glb";

const out = join(import.meta.dir, "../verification-reports/gyms");
const args = process.argv.slice(2);
const flags = ["--each", "--plain"];
const [what, name = "junior-high"] = args.filter(
	(arg) => !arg.startsWith("--"),
);
const sizeOf = ({ people, plan: { laid, gymnastics, space }, values }: Gym) =>
	[
		people.seats ? `${people.seats} seats` : "no seats",
		laid && `${laid.courts.length} x ${values.use}`,
		gymnastics && `${gymnastics.parcels.length} places for gymnastics`,
		space && `${Math.round(space.area)} square metres of covered floor`,
	]
		.filter(Boolean)
		.join(", ");
const all = Object.entries(examples) as [GymExample, GymValues][];
if (!what) {
	for (const [value, own] of Object.entries(gymValues()))
		console.log(`--${value}=${own.usual} (${choiceOf(own)}): ${own.means}`);
	console.log(`\nWhat is not said goes by the kind: ${kinds.join(", ")}\n`);
	for (const [example, values] of all)
		console.log(`${example}: ${sizeOf(gym(values, 7))}`);
} else if (what === "courts")
	for (const [example, values] of all)
		console.log(
			`${example}: ${Object.entries(courtsIn(values))
				.filter(([, many]) => many)
				.map(([sport, many]) => `${sport} ${many}`)
				.join(", ")}`,
		);
else if (what === "page") {
	mkdirSync(out, { recursive: true });
	const file = join(out, "gyms.html");
	await Bun.write(file, await gymPage());
	console.log(file);
} else if (what === "glb") {
	mkdirSync(out, { recursive: true });
	if (!Object.hasOwn(examples, name))
		throw new Error(`no example is called ${name}: ${Object.keys(examples)}`);
	const { seed = "7", ...said } = Object.fromEntries(
		args
			.filter((arg) => arg.startsWith("--") && !flags.includes(arg))
			.map((arg) => arg.slice(2).split("=") as [string, string]),
	);
	const table = gymValues();
	const values = {
		...examples[name as GymExample],
		...Object.fromEntries(
			Object.entries(said).map(([value, text]) => [
				value,
				"of" in (table[value as keyof typeof table] ?? { of: 0 })
					? text
					: Number(text),
			]),
		),
	} as GymValues;
	const made = gymHall(values, Number(seed));
	const usual =
		made.values.use === gym(examples[name as GymExample]).values.use;
	const file = join(out, `${name}${usual ? "" : `-${made.values.use}`}.glb`);
	const glb = await seatedGlb("gym", made, {
		each: args.includes("--each"),
		plain: args.includes("--plain"),
	});
	await Bun.write(file, glb);
	console.log(
		`${file}\n  ${(glb.length / 1e6).toFixed(2)} MB, ${sizeOf(made)}`,
	);
	for (const { what: value, there, why } of made.told)
		console.log(`  ${value} is ${there}: ${why}`);
	for (const note of made.notes) console.log(`  to reckon with: ${note}`);
} else throw new Error(`courts, page or glb, not ${what}`);
