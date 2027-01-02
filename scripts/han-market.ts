import { townPage } from "./han-market/bundle";
/** bun scripts/han-market.ts --seed=41 --street=10 --bays=8 --focus=wine */
import { join } from "node:path";
import {
	hanMarket,
	type MarketOptions,
} from "../src/algorithms/grounds/han-market";

const directory = join(import.meta.dir, "han-market");
const destination = join(
	import.meta.dir,
	"../verification-reports/han-market-2026-12-29",
);
const args = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const match = /^--(\w+)=(.+)$/.exec(arg);
		if (!match) throw new Error("use --name=value");
		const [, name, v] = match;
		return [name!, Number.isFinite(Number(v)) ? Number(v) : v];
	}),
);
const { seed = 41, ...values } = args;
const t = hanMarket(values as MarketOptions, Number(seed));
const html = await townPage(directory, t);
await Bun.write(join(destination, "market.json"), JSON.stringify(t, null, 2));
await Bun.write(join(destination, "index.html"), html);
console.log(join(destination, "index.html"));
