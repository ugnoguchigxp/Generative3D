/**
 * Measures the shapes that props are put together from (../../src/props/pieces.ts): `bun scripts/things/piece-sizes.ts
 * [names]` writes the least and the greatest corner of those that are in src/props/piece-sizes.json, and of any others that
 * are named, in metres. They are numbers of the files: nobody writes them by hand.
 */
import { join } from "node:path";
import { withoutPage } from "../play/clashes/unseen";

const path = join(import.meta.dir, "../../src/props/piece-sizes.json");
/** The same as what is in the file, for any names. */
export async function measured(names: readonly string[]) {
	const { shapesOf } = await import("../../src/props/pieces-drawn");
	const all: Record<string, [number[], number[]]> = {};
	for (const name of names) {
		const [low, high] = [
			[Infinity, Infinity, Infinity],
			[-Infinity, -Infinity, -Infinity],
		];
		for (const { shape } of await shapesOf(name))
			for (const i of shape.index)
				for (let k = 0; k < 3; k++) {
					const v = shape.position[i * 3 + k]!;
					low[k] = Math.min(low[k]!, v);
					high[k] = Math.max(high[k]!, v);
				}
		const round = (v: number) => Math.round(v * 1e4) / 1e4 + 0;
		all[name] = [low.map(round), high.map(round)];
	}
	return all;
}
if (import.meta.main) {
	withoutPage();
	const known = Object.keys(await Bun.file(path).json());
	const names = [...new Set([...known, ...process.argv.slice(2)])].toSorted();
	await Bun.write(path, `${JSON.stringify(await measured(names))}\n`);
	process.exit(0);
}
