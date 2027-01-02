/** bun scripts/hades.ts --seed=41 --lamps=0.5 --fire=1.2: the town of Hades as one page to walk about in. */
import { join } from "node:path";
import { hadesValues, type HadesValues } from "../src/algorithms/hades";
import { understood } from "../src/algorithms/values";
import { carried } from "./play/worker";

const directory = join(import.meta.dir, "hades");
const destination = join(
	import.meta.dir,
	"../verification-reports/hades-2026-12-29",
);
const { seed = 41, ...values } = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const [, name, value] = /^--(\w+)=(.+)$/.exec(arg) ?? [];
		if (!name || !Number.isFinite(Number(value)))
			throw new Error("use --name=number");
		return [name, Number(value)];
	}),
) as Partial<HadesValues> & { seed?: number };
if (!Number.isSafeInteger(seed) || seed < 0)
	throw new RangeError("seed: a whole number from 0");
const settings = { seed, values: understood(hadesValues, values) };
const bundle = await Bun.build({
	entrypoints: [join(directory, "page.ts")],
	target: "browser",
	minify: true,
});
if (!bundle.success) throw new AggregateError(bundle.logs);
const code = await bundle.outputs[0]!.text();
const own = await carried(join(import.meta.dir, ".."), code);
const html = (await Bun.file(join(directory, "page.html")).text())
	.replace("/*settings*/", () => JSON.stringify(settings))
	.replace("/*carried*/", () => own)
	.replace("/*code*/", () => code.replaceAll("</script", "<\\/script"));
const path = join(destination, "index.html");
await Bun.write(path, html);
console.log(path, `${(html.length / 1e6).toFixed(1)} MB`);
