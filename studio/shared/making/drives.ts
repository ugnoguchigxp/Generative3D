import { join } from "node:path";
import { drive, example } from "../../../scripts/physics/car";
import { vehicleGlb } from "../../../scripts/physics/glb";
import records from "../../../src/explain/models/drive-records.json";
import { repositoryRoot } from "../root";

// Only the baked poses go to the browser. Use the same input pairs as the chat lesson.
export async function buildDrives(outdir: string, inputs?: Set<string>) {
	for (const source of ["car", "glb"])
		inputs?.add(join(repositoryRoot(), "scripts/physics", source + ".ts"));
	for (const [i, { steer, friction }] of records.entries()) {
		const run = await drive(example(steer, friction));
		await Bun.write(
			join(outdir, "assets/simulations", "drive-" + i + ".glb"),
			await vehicleGlb(run),
		);
	}
}
