import { cpSync } from "node:fs";
import { join } from "node:path";

const studio = join(import.meta.dir, "..");

/** A long-lived launcher would check freshly read tales against the first build's stage and prop definitions. */
export async function buildDev(build: string, inputs: Set<string>) {
	let files: string[] | undefined;
	const child = Bun.spawn(
		[process.execPath, "--no-orphans", import.meta.path, build],
		{
			cwd: studio,
			stdout: "inherit",
			stderr: "pipe",
			ipc(message) {
				files = message;
			},
		},
	);
	const [code, errors] = await Promise.all([
		child.exited,
		new Response(child.stderr).text(),
	]);
	if (code || !files)
		throw new Error(errors.trim() || `Development build failed (${code}).`);
	if (errors) process.stderr.write(errors);
	for (const path of files) inputs.add(path);
}

if (import.meta.main) {
	const build = process.argv[2];
	if (!build || !process.send)
		throw new Error("Run this build from the development launcher.");
	const { buildWeb } = await import("./build-web");
	const { buildApi } = await import("./build-api");
	cpSync(join(studio, "drizzle"), join(build, "drizzle"), { recursive: true });
	const inputs = new Set<string>();
	await buildWeb(join(build, "web"), true, inputs);
	const api = await buildApi(build);
	for (const path of Object.keys(api.metafile!.inputs)) inputs.add(path);
	process.send([...inputs]);
}
