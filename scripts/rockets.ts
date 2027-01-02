import {
	closeModel,
	closeNames,
	closeups,
	type CloseName,
} from "./rockets/close";
/** bun scripts/rockets.ts [preset ...] */
import { rocket, rocketNames, type RocketName } from "../src/algorithms/rocket";
import { keep } from "./models/keep";
import { glb, issues } from "./rockets/file";
import { sheet } from "./rockets/view";

const folder = "verification-reports/parametric-rockets-2026-12-29";
const names = process.argv.slice(2) as (RocketName | CloseName)[];
if (process.argv[2] === "--view") await sheet(folder);
else if (process.argv[2] === "--custom") {
	const values = await Bun.file(process.argv[3]!).json();
	const model = rocket(
		{ preset: "custom", parts: values.parts ?? values, detail: values.detail },
		values.seed ?? 0,
	);
	const bytes = await glb(model);
	if (
		!keep("custom", bytes, await issues(model, bytes), {
			assets: folder,
			aside: folder + "/faulty",
		})
	)
		process.exitCode = 1;
} else
	for (const preset of names.length ? names : [...rocketNames, ...closeNames]) {
		const model = Object.hasOwn(closeups, preset)
			? closeModel(preset as CloseName)
			: rocket({ preset: preset as RocketName, detail: 1 }, 0);
		const bytes = await glb(model);
		const faults = await issues(model, bytes);
		if (
			!keep(preset, bytes, faults, {
				assets: "models/rockets",
				aside: folder + "/faulty",
			})
		)
			process.exitCode = 1;
	}
