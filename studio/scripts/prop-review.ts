import {
	existsSync,
	readFileSync,
	renameSync,
	mkdirSync,
	writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { partsPreview } from "../shared/making/parts-browser";
import { reviewFile } from "../shared/making/prop-review";
import type { auditProps } from "../shared/making/unused-props";
import { reviewItem } from "../shared/schemas/prop-review";

type Note = {
	id: string;
	about?: string;
	terms?: string;
	files: { src: string; bytes: number }[];
};
type Pictures = { data: Note[]; thumbs: Record<string, string> };
type Report = Awaited<ReturnType<typeof auditProps>>;

/** Snapshot only the unreferenced GLBs. Updating the list never writes the user's choices. */
export function publishReview(
	root: string,
	report: Pick<Report, "unused" | "partial">,
) {
	const path = join(root, dirname(partsPreview), "data.json");
	const pictures: Pictures = existsSync(path)
		? JSON.parse(readFileSync(path, "utf8"))
		: { data: [], thumbs: {} };
	const notes = new Map(pictures.data.map((note) => [note.id, note]));
	const items = [...report.unused, ...report.partial].flatMap((row) => {
		const note = notes.get("props/" + row.name);
		const episodes = row.usedBy.flatMap((source) => {
			if (!/^scripts\/play\/tales\/[\w-]+\.json$/.test(source)) return [];
			const { title } = JSON.parse(readFileSync(join(root, source), "utf8"));
			return typeof title === "string" ? [title] : [];
		});
		return row.assets
			.filter((asset) => !asset.usedBy.length)
			.map((asset) => {
				const bytes = readFileSync(join(root, asset.path));
				const file = basename(asset.path);
				const kind = basename(file, ".glb").slice(row.name.length + 1);
				const variant =
					kind && note?.terms?.split("|").map((cell) => cell.trim());
				const index = variant
					? variant.findIndex((cell) => cell.split("（")[0] === kind)
					: -1;
				const current = note?.files.some(
					(f) => f.src === asset.path && f.bytes === bytes.length,
				);
				return reviewItem.parse({
					prop: row.name,
					label: row.label,
					partial: row.usedBy.length > 0,
					episodes: episodes.length ? episodes : undefined,
					description:
						(variant && index >= 0 && variant[index + 1]) || note?.about || "",
					file,
					hash: Bun.SHA256.hash(bytes, "hex"),
					triangles: asset.triangles,
					image: current ? pictures.thumbs[asset.path] : undefined,
					replacement: row.stock
						? { file: row.stock, image: pictures.thumbs[row.stock] }
						: undefined,
				});
			});
	});
	const out = reviewFile(root);
	mkdirSync(dirname(out), { recursive: true });
	const temp = out + "." + crypto.randomUUID() + ".tmp";
	writeFileSync(temp, JSON.stringify(items));
	renameSync(temp, out);
	return items.length;
}
