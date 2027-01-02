/** The paintings that ./portrait.py puts into frames: a lady, and a fool (./fool.svg). */
import { join } from "node:path";
import sharp from "sharp";
import type { Asked } from "../../src/people/asked";
import { openStudio } from "../people/studio";
import { goodRing, potPictures } from "./athens-pictures";
import { lineSlip } from "./line-slip";
import { telephoneFaces } from "./phone-faces";
import { lines } from "./writing";

/** As wide and as high as the picture in the frame is, in points: 0.5 mm each. */
const [WIDE, HIGH] = [352, 472];

/** An old painting: strokes instead of points, darker to its corners, a warm varnish over all. */
async function painted(from: Buffer, to: string, strokes: number) {
	const dark = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${HIGH}"><defs><radialGradient id="g" cx=".5" cy=".42" r=".72"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#94836e"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
	const varnish = { r: 252, g: 244, b: 228, alpha: 1 };
	await sharp(from)
		.resize(WIDE, HIGH, { fit: "cover" })
		.median(strokes)
		.composite([
			{
				input: {
					create: {
						width: WIDE,
						height: HIGH,
						channels: 4,
						background: varnish,
					},
				},
				blend: "multiply",
			},
			{ input: Buffer.from(dark), blend: "multiply" },
		])
		.png()
		.toFile(to);
}

/** Who sat for the lady: a young noblewoman, in a gown and pearls. */
const LADY: Asked = {
	seed: 1010,
	sex: -1,
	age: 26,
	costume: "medieval.noblewoman",
	blend: "southEuropean",
	body: { height: 0.2, weight: -0.2 },
	kinds: { contour: "oval", eyes: "almond", nose: "straight", mouth: "bow" },
	hair: { kind: "longWaves", hat: "none" },
	look: { hair: "honey", beard: "none" },
	mood: { smile: 0.45 },
	wear: {
		top: "gown",
		over: "none",
		bottom: "none",
		shoes: "flats",
		pattern: "paisley",
		blocks: "sleeves",
		necklace: "pearls",
		topColour: "#7a444a",
		blocksColour: "#9e7c5a",
		trimColour: "#d4c39e",
		shoeColour: "#5e4637",
		glasses: "none",
		earrings: "none",
		watch: "none",
		belt: "none",
		tights: "none",
		gloves: "none",
		waist: "none",
		shoulders: "none",
	},
};

async function lady(work: string) {
	const studio = await openStudio();
	const raw = join(work, "lady-raw.webp");
	try {
		await studio.draw(
			{
				people: [LADY],
				turns: [-22],
				view: "face",
				width: WIDE * 2,
				height: HIGH * 2,
				columns: 1,
			},
			raw,
		);
	} finally {
		await studio.close();
	}
	// What lies behind her is all of one colour: a dark green one takes its place.
	const { data, info } = await sharp(raw)
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	const ground = [data[0]!, data[1]!, data[2]!];
	const put = [122, 134, 108];
	for (let i = 0; i < data.length; i += 4) {
		const far = -14 + Math.hypot(...ground.map((c, k) => data[i + k]! - c));
		const much = Math.min(1, Math.max(0, far) / 20);
		for (const [k, c] of put.entries())
			data[i + k] = c + (data[i + k]! - c) * much;
	}
	const { width, height, channels } = info;
	const own = await sharp(data, { raw: { width, height, channels } })
		.png()
		.toBuffer();
	await painted(own, join(work, "lady.png"), 5);
}
async function fool(work: string) {
	const drawn = await Bun.file(join(import.meta.dir, "fool.svg")).bytes();
	const own = await sharp(drawn, { density: 144 }).png().toBuffer();
	await painted(own, join(work, "fool.png"), 3);
}
export const pictures: Record<string, (work: string) => Promise<void>> = {
	...telephoneFaces,
	"portrait-lady": lady,
	"portrait-fool": fool,
	lineslip: lineSlip,
	goodring: goodRing,
	...potPictures,
	rosetta: lines,
	stonecopy: lines,
};
