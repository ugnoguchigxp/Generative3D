/** People on file beside the pictures they were drawn after, to look at. */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { hairKinds } from "../../src/people/hair";
import { openStudio } from "../people/studio";
import { castOf } from "../../src/acting";
import { askFor, type OnFile } from "./form";

const pictures = join(import.meta.dir, "../../downloads/people");
export const out = join(
	import.meta.dir,
	"../../verification-reports/people/registry",
);
const HIGH = 236;
const WIDE = 200;
const across = 4 * WIDE;
const LABEL = 20;

const label = (text: string, width: number) =>
	Buffer.from(
		`<svg width="${width}" height="${LABEL}"><text x="4" y="15" font-size="14" font-family="sans-serif">${text}</text></svg>`,
	);
const paper = (width: number, height: number) =>
	sharp({ create: { width, height, channels: 3, background: "#ffffff" } });

async function picture(id: string, width = WIDE, height = HIGH) {
	for (const kind of ["jpg", "png"]) {
		const file = Bun.file(join(pictures, `${id}.${kind}`));
		if (await file.exists())
			return sharp(await file.bytes())
				.resize(width, height, { fit: "contain", background: "#dddddd" })
				.png()
				.toBuffer();
	}
}

/** Ten to a sheet: the picture, the face from before and from the side, and down to the waist. */
export async function sheets(all: readonly OnFile[], name: string) {
	const studio = await openStudio();
	const made: string[] = [];
	try {
		for (let first = 0; first < all.length; first += 10) {
			const some = all.slice(first, first + 10);
			const people = some.map((it) => castOf(askFor(it)));
			const to = join(out, `${name}-${first / 10 + 1}.webp`);
			const face = to + ".face.webp";
			const upper = to + ".upper.webp";
			const cell = { width: WIDE, height: HIGH };
			await studio.draw(
				{ people, turns: [0, 32], view: "face", columns: 2, ...cell },
				face,
			);
			await studio.draw(
				{ people, turns: [12], view: "upper", columns: 1, ...cell },
				upper,
			);
			const layers: OverlayOptions[] = [];
			for (const [i, it] of some.entries()) {
				const left = (i % 2) * across;
				const top = Math.floor(i / 2) * (HIGH + LABEL);
				const row = { left: 0, top: i * HIGH, height: HIGH };
				const own = await picture(it.id);
				if (own) layers.push({ input: own, left, top });
				layers.push(
					{
						input: await sharp(face)
							.extract({ ...row, width: 2 * WIDE })
							.toBuffer(),
						left: left + WIDE,
						top,
					},
					{
						input: await sharp(upper)
							.extract({ ...row, width: WIDE })
							.toBuffer(),
						left: left + 3 * WIDE,
						top,
					},
					{
						input: label(`${it.id}（${it.usual}歳・${it.face}）`, across),
						left,
						top: top + HIGH,
					},
				);
			}
			await paper(2 * across, Math.ceil(some.length / 2) * (HIGH + LABEL))
				.composite(layers)
				.webp({ quality: 82 })
				.toFile(to);
			await Promise.all([face, upper].map((file) => Bun.file(file).delete()));
			made.push(to);
		}
	} finally {
		await studio.close();
	}
	return made;
}

/** The pictures to draw after, ten to a sheet. */
export async function references(ids: readonly string[], name: string) {
	const wide = 300;
	const high = 340;
	const made: string[] = [];
	for (let first = 0; first < ids.length; first += 10) {
		const layers: OverlayOptions[] = [];
		for (const [i, id] of ids.slice(first, first + 10).entries()) {
			const left = (i % 5) * wide;
			const top = Math.floor(i / 5) * (high + LABEL);
			const own = await picture(id, wide, high);
			if (own) layers.push({ input: own, left, top });
			layers.push({ input: label(id, wide), left, top: top + high });
		}
		const to = join(out, `${name}-refs-${first / 10 + 1}.webp`);
		await mkdir(out, { recursive: true });
		await paper(5 * wide, 2 * (high + LABEL))
			.composite(layers)
			.webp({ quality: 80 })
			.toFile(to);
		made.push(to);
	}
	return made;
}

/** Every cut of hair by its name, on the same head. */
export async function cuts() {
	const studio = await openStudio();
	const to = join(out, "hair-names.webp");
	const drawn = to + ".all.webp";
	const wide = 150;
	const high = 176;
	const columns = 10;
	try {
		await studio.draw(
			{
				people: hairKinds.map(({ name }) => ({
					seed: 5,
					sex: 0.2,
					age: 32,
					variety: 0,
					mood: {},
					hair: { kind: name, hat: "none" },
					look: { hair: "darkBrown", beard: "none" },
					wear: { top: "tee", topColour: "#8d949c", glasses: "none" },
				})),
				turns: [25],
				view: "face",
				columns,
				width: wide,
				height: high,
			},
			drawn,
		);
	} finally {
		await studio.close();
	}
	const rows = Math.ceil(hairKinds.length / columns);
	const layers: OverlayOptions[] = [];
	for (let row = 0; row < rows; row++)
		layers.push({
			input: await sharp(drawn)
				.extract({
					left: 0,
					top: row * high,
					width: columns * wide,
					height: high,
				})
				.toBuffer(),
			left: 0,
			top: row * (high + LABEL),
		});
	for (const [i, { name }] of hairKinds.entries())
		layers.push({
			input: label(name, wide),
			left: (i % columns) * wide,
			top: Math.floor(i / columns) * (high + LABEL) + high,
		});
	await paper(columns * wide, rows * (high + LABEL))
		.composite(layers)
		.webp({ quality: 82 })
		.toFile(to);
	await Bun.file(drawn).delete();
	return to;
}
