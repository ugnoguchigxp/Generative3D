import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "./root";

const [task, file, ...other] = Bun.argv.slice(2);
const usage = "bun run physics car [指令.json] | bake [場面.json] | trials";
if (!task || task === "--help") {
	console.log(usage);
} else {
	if (
		!["car", "bake", "trials"].includes(task) ||
		other.length ||
		(task === "trials" && file)
	)
		throw Error(usage);
	const base = join(
		repositoryRoot(),
		"verification-reports/physics-choice-2027-01-02",
	);
	mkdirSync(base, { recursive: true });
	const folder = mkdtempSync(join(base, task + "-"));
	const save = (name: string, x: unknown) =>
		Bun.write(join(folder, name), JSON.stringify(x, null, "\t") + "\n");
	if (task === "trials") {
		const { trials } = await import("./physics/trials");
		await save("drive-records.json", await trials());
	} else if (task === "car") {
		const { bodies, drive, example } = await import("./physics/car");
		const { vehicleGlb } = await import("./physics/glb");
		const run = await drive(file ? await Bun.file(file).json() : example());
		await save("commands.json", run.config);
		const { frames, ...details } = run;
		await save("run.json", {
			...details,
			samples: frames.length,
			final: frames.at(-1),
		});
		await save("poses.json", {
			axes: ["forward", "up", "right"],
			bodies: [...bodies, "onboard"],
			pose: ["x_m", "y_m", "z_m", "qx", "qy", "qz", "qw"],
			angles: ["frontLeft_rad", "frontRight_rad", "pan_rad"],
			timeUnit: "s",
			frames,
		});
		await Bun.write(join(folder, "motion.glb"), await vehicleGlb(run));
	} else {
		const { bake } = await import("./physics/bake");
		const source = file ?? join(import.meta.dir, "physics/boxes.json");
		await bake(await Bun.file(source).json(), folder);
	}
	console.log(
		join(folder, task === "trials" ? "drive-records.json" : "motion.glb"),
	);
}
