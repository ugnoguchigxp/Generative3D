/** bun scripts/tabletop.ts [book fork ...] */
import { join } from "node:path";
import { keep } from "./models/keep";
import { books } from "./tabletop/books";
import { desk } from "./tabletop/desk";
import { dining } from "./tabletop/dining";
import { paper } from "./tabletop/paper";
import { build, type Model } from "./tabletop/shape";
import { writing } from "./tabletop/writing";

export const tabletop: Readonly<Record<string, () => Model>> = {
	...dining,
	...books,
	...paper,
	...writing,
	...desk,
};

if (import.meta.main) {
	const args = process.argv.slice(2);
	const names = args.length ? args : Object.keys(tabletop);
	const assets = join(import.meta.dir, "../models/tabletop");
	const aside = join(
		import.meta.dir,
		"../verification-reports/models/tabletop/rejected",
	);
	for (const name of names) {
		if (!Object.hasOwn(tabletop, name))
			throw new Error(`Unknown model: ${name}`);
		const { bytes, faults } = await build(name, tabletop[name]!());
		if (!keep(name, bytes, faults, { assets, aside })) process.exitCode = 1;
		else console.log(`${name}.glb  ${bytes.length} bytes`);
	}
}
