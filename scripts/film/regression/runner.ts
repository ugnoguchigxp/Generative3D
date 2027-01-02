import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { mkdirSync, writeFileSync, readFileSync, renameSync } from "node:fs";
import { repositoryRoot } from "../../root";
import type { Request, Capture } from "./capture";
import { ids } from "./cases";

export function save(path: string, value: unknown) {
	writeFileSync(path + ".part", JSON.stringify(value, null, 2) + "\n");
	renameSync(path + ".part", path);
}
type Graph = { root: string; dir: string; works: import("./cases").Work[] };
export class CaptureError extends Error {
	constructor(
		message: string,
		readonly drawing: boolean,
	) {
		super(message);
	}
}
export function checkCapture(
	req: Pick<Request, "work" | "only">,
	data: Capture,
) {
	const expected = req.only ? [req.only] : ids(req.work);
	const actual = data.shots.map((s) => req.work.clock + "." + s.id);
	if (!isDeepStrictEqual(actual, expected))
		throw new CaptureError("撮影対象の不足・重複 " + req.work.clock, false);
	const samples = data.shots.reduce((sum, s) => sum + s.points.length, 0);
	if (data.directCount !== samples || data.rewindCount !== samples)
		throw new CaptureError("再撮影の件数不一致 " + req.work.clock, false);
}
export function run(req: Graph, timeout?: number): import("./selection").Inputs;
export function run(req: Request, timeout?: number): Capture;
export function run(
	req: Request | Graph,
	timeout = 580000,
): Capture | import("./selection").Inputs {
	mkdirSync(req.dir, { recursive: true });
	const input = join(req.dir, "request.json"),
		output = join(req.dir, "result.json");
	save(input, req);
	execFileSync(
		"bun",
		[join(repositoryRoot(), "browser/film-regression-page.ts"), input, output],
		{
			cwd: req.root,
			timeout,
			stdio: ["ignore", "ignore", "pipe"],
			env: { ...process.env, BUN_CONFIG_NO_INSTALL: "1" },
		},
	);
	const data = JSON.parse(readFileSync(output, "utf8"));
	if (data.error) throw new CaptureError(data.error, data.drawing);
	if ("work" in req) checkCapture(req, data.result);
	return data.result;
}
