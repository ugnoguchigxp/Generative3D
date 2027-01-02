import { readFileSync, writeFileSync } from "node:fs";
import {
	capture,
	DrawingError,
	type Request,
} from "../scripts/film/regression/capture";
import { collect } from "../scripts/film/regression/selection";
import type { Work } from "../scripts/film/regression/cases";
const [, , input, output] = process.argv;
const req: Request | { root: string; dir: string; works: Work[] } = JSON.parse(
	readFileSync(input!, "utf8"),
);
try {
	const result =
		"works" in req
			? await collect(req.root, req.dir, req.works)
			: await capture(req);
	writeFileSync(output!, JSON.stringify({ result }));
} catch (e) {
	writeFileSync(
		output!,
		JSON.stringify({ error: String(e), drawing: e instanceof DrawingError }),
	);
}
