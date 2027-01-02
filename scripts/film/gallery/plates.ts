/** Source scans are kept in downloads. The two local study reproductions are not distributed in git. */
import { join } from "node:path";
import sharp from "sharp";
import sources from "./sources.json";
const work = join(import.meta.dir, "../../../works/gallery");
const raw = join(work, "../../downloads/gallery");
export function platePath(no: number | "bridge") {
	return join(
		typeof no === "number" && no > 24 ? raw : join(work, "art"),
		no + ".webp",
	);
}
if (import.meta.main) {
	const prepare = process.argv.includes("--local-study");
	for (const [i, { id, edge, url }] of sources.entries()) {
		const no = i + 1;
		const file = join(raw, id + ".img");
		const out = platePath(no);
		if (!prepare && no > 24) continue;
		if (!(await Bun.file(file).exists())) {
			const response = await fetch(url);
			if (!response.ok) throw Error(no + ": " + response.status);
			await Bun.write(file, await response.bytes());
			await Bun.sleep(5000);
		}
		const source = sharp(file);
		const { width, height } = await source.metadata();
		if (!width || !height || width * height > 195000000) throw Error(file);
		if (no === 3) {
			// The whole silk at a distance, and the actual pixels of the bridge for the closer look.
			await source
				.clone()
				.extract({ left: 17560, top: 0, width: 4000, height: 1800 })
				.webp({ quality: 93 })
				.toFile(platePath("bridge"));
		}
		if (no === 20 || no === 26) await Bun.write(out, Bun.file(file));
		else
			await source
				.resize(edge, edge, { fit: "inside", withoutEnlargement: true })
				.webp({ quality: 90 })
				.toFile(out);
	}
}
