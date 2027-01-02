/**
 * Writes src/acting/takes-told.ts out of the recordings: bun scripts/play/takes/tell.ts <folder of the BVH files>
 * With names of moves after it, only says what those come to.
 */
import { join } from "node:path";
import { recorded } from "./bvh";
import { RECIPES } from "./recipes";
import { EVERY } from "./clip";
import { told } from "./told";

const [folder, ...only] = process.argv.slice(2) as [string, ...string[]];
const read = new Map<string, ReturnType<typeof recorded>>();
const from = (file: string) => {
	let own = read.get(file);
	if (!own) {
		const text = require("node:fs").readFileSync(
			join(folder, `${file}.bvh`),
			"utf8",
		);
		read.set(file, (own = recorded(text)));
	}
	return own;
};
const at = join(import.meta.dirname, "../../../src/acting/takes-told.ts");
const before = only.length
	? ((await import(at)).takes as Record<string, unknown>)
	: {};
const takes: Record<string, unknown> = { ...before };
for (const [name, recipe] of Object.entries(RECIPES)) {
	if (only.length && !only.includes(name)) continue;
	const { clip, met, ...more } = recipe(from);
	const { off, ...take } = told(clip, { met, ...more });
	takes[name] = take;
	console.log(
		name.padEnd(13),
		`strikes ${met.toFixed(2)} long ${((clip.length - 1) * EVERY).toFixed(2)}`,
		`${take.moments.length} moments, ${take.told.length} letters, off by ${off.toFixed(3)}`,
	);
}
const out = Object.entries(takes).map(([name, it]) => {
	const { moments, told } = it as { moments: number[]; told: string };
	return `\t"${name}": {\n\t\tmoments: ${JSON.stringify(moments)},\n\t\ttold: "${told}",\n\t},`;
});
await Bun.write(
	at,
	`/**
 * Motions of people who were recorded at it, by scripts/play/takes/tell.ts. The data used in this project was obtained from
 * mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. It may be copied, changed and passed on, but
 * not sold by itself, in this form or another. docs/players.md tells which is which.
 */
import type { Take } from "./takes";

export const takes = {
${out.join("\n")}
} satisfies Record<string, Take>;
`,
);
