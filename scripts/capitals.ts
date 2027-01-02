import { join } from "node:path";
import { capital, type Options } from "../src/algorithms/grounds/capitals";
import { townPage } from "./han-market/bundle";
const args = Object.fromEntries(
	process.argv.slice(2).map((arg) => {
		const match = /^--(city|street|seed)=(.+)$/.exec(arg);
		if (!match) throw new Error("use --city=… --street=… --seed=…");
		return [match[1]!, match[1] === "city" ? match[2] : Number(match[2])];
	}),
);
const { seed = 41, ...options } = args;
const plan = capital(options as Options, Number(seed));
const page = await townPage(join(import.meta.dir, "capitals"), plan);
const path = join(
	import.meta.dir,
	"../verification-reports/capitals-2026-12-29/index.html",
);
await Bun.write(path, page);
console.log(path);
