import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import sources from "./sources.json";
import { readPart } from "../json/source";
import type { Details, Images } from "./parts";

const { details } = await readPart<Details>(
	"works/gallery-stories/details.json",
);
const { images } = await readPart<Images>("works/gallery-stories/images.json");

const work = join(import.meta.dir, "../../../works/gallery-stories");
const raw = join(work, "../../downloads/gallery-stories");

export function platePath(n: number) {
	return fileURLToPath(images[n - 1]!);
}

async function scan(id: string, url: string) {
	const file = join(raw, id + ".img");
	if (!(await Bun.file(file).exists())) {
		const response = await fetch(url);
		if (
			!response.ok ||
			!response.headers.get("content-type")?.startsWith("image/")
		)
			throw Error(id + " " + response.status);
		await Bun.write(file, await response.bytes());
		await Bun.sleep(5000);
	}
	return file;
}

// Consecutive tiles of one continuous scan. Keep the painting and its inscriptions,
// omitting the outer mounting and the separate trailing scroll of commentaries.
async function scroll(files: string[]) {
	const panels = [];
	let width = 0;
	for (const file of files) {
		const info = await sharp(file).metadata();
		if ((info.width !== 627 && info.width !== 628) || info.height !== 700)
			throw Error(file);
		panels.push({ input: file, left: width, top: 0 });
		width += info.width;
	}
	const source = await sharp({
		create: { width, height: 700, channels: 3, background: "white" },
	})
		.composite(panels)
		.raw()
		.toBuffer({ resolveWithObject: true });
	return sharp(source.data, { raw: source.info }).extract({
		left: 410,
		top: 9,
		width: 13094,
		height: 679,
	});
}
async function printDetail(n: number, photo: ReturnType<typeof sharp>) {
	const detail = details.find((d) => d.n === n);
	if (!detail) return;
	const { width, height } = await photo.metadata();
	if (n !== 16 && (width !== detail.width || height !== detail.height))
		throw Error("図版の寸法が変わりました " + n);
	const { left, top, w, h, url } = detail;
	// The scroll pipeline already trims the backing paper.
	const original =
		n === 16 ? sharp(await photo.clone().png().toBuffer()) : photo.clone();
	await original
		.extract({ left, top, width: w, height: h })
		.webp({ quality: 98 })
		.toFile(fileURLToPath(url));
}
if (import.meta.main) {
	await mkdir(join(work, "art"), { recursive: true });
	for (const [i, source] of sources.entries()) {
		const n = i + 1;
		// Removed exhibits share a safe placeholder; never overwrite it when
		// preparing historical local-study images.
		if ([6, 19, 21, 32].includes(n)) continue;
		if (
			process.argv.includes("--details") &&
			!details.some((d) => d.n === n) &&
			n !== 19 &&
			n !== 33
		)
			continue;
		if (source.local && !process.argv.includes("--local-study")) continue;
		const files = [];
		for (const [tile, url] of source.urls.entries())
			files.push(await scan(n === 16 ? "strip" + (11 + tile) : source.id, url));
		const photo =
			n === 16
				? await scroll(files)
				: sharp(files[0]!, {
						limitInputPixels: n === 20 ? 20000 * 13313 : undefined,
					});
		// The Met's open-access image includes a black surround, not part of the painting.
		if (n === 10) photo.trim({ background: "#000000", threshold: 10 });
		// Sailko's photograph includes the physical frame around Rousseau's painting.
		if (n === 18)
			photo.extract({ left: 410, top: 465, width: 3070, height: 2445 });
		await printDetail(n, photo);
		// The comparison only uses the angel in the upper right.
		if (n === 33)
			photo.extract({ left: 2266, top: 0, width: 1830, height: 1200 });
		const edge =
			source.id === "woodbury"
				? 4000
				: n === 16 || n === 31
					? 7800
					: n === 19
						? 5120
						: n === 20
							? 3600
							: 3000;
		await photo
			.resize(edge, edge, { fit: "inside", withoutEnlargement: true })
			.webp({ quality: 94 })
			.toFile(platePath(n));
	}
}
