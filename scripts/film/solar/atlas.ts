/** Offline build from the Natural Earth 1:10m land and lake polygons. */
import sharp from "sharp";
export const landPath = "src/parts/solar/assets/land.webp";
const width = 8192,
	height = width / 2;
type Polygon = [number, number][][];
type Feature = {
	properties: { featurecla: string | null };
	geometry:
		| { type: "Polygon"; coordinates: Polygon }
		| { type: "MultiPolygon"; coordinates: Polygon[] };
};
const input = {
	land: "1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416",
	lakes: "2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9",
};
export async function atlas() {
	const values = Buffer.alloc(width * height);
	for (const layer of ["land", "lakes"] as const) {
		const file = Bun.file(`downloads/natural-earth/ne_10m_${layer}.geojson`);
		const bytes = await file.bytes();
		if (
			new Bun.CryptoHasher("sha256").update(bytes).digest("hex") !==
			input[layer]
		)
			throw Error("Unexpected data: " + file.name);
		const { features }: { features: Feature[] } = JSON.parse(
			new TextDecoder().decode(bytes),
		);
		for (const { geometry: g, properties } of features) {
			if (properties.featurecla === "Null island") continue;
			// Fill each polygon independently, counting holes by parity. Natural Earth
			// already cuts the rings at the antimeridian. Null classifications include islands.
			for (const polygon of g.type === "Polygon"
				? [g.coordinates]
				: g.coordinates) {
				const rows = new Map<number, number[]>();
				for (const points of polygon) {
					let [x, y] = points.at(-1)!;
					for (const [u, v] of points) {
						const a = ((90 - y) * height) / 180 - 0.5,
							b = ((90 - v) * height) / 180 - 0.5;
						for (
							let row = Math.max(0, Math.ceil(Math.min(a, b)));
							row < Math.min(height, Math.max(a, b));
							row++
						) {
							const hits = rows.get(row) ?? [];
							hits.push(
								Math.ceil(
									((x + ((u - x) * (row - a)) / (b - a) + 180) * width) / 360 -
										0.5,
								),
							);
							rows.set(row, hits);
						}
						x = u;
						y = v;
					}
				}
				for (const [row, hits] of rows) {
					hits.sort((a, b) => a - b);
					if (hits.length % 2) throw Error("open ring");
					for (let j = 0; j < hits.length; j += 2)
						values.fill(
							layer === "land" ? 255 : 0,
							row * width + hits[j]!,
							row * width + hits[j + 1]!,
						);
				}
			}
		}
	}
	await sharp(values, { raw: { width, height, channels: 1 } })
		.webp({ lossless: true, effort: 6 })
		.toFile(landPath);
}
export async function coast() {
	const { data, info } = await sharp(landPath)
		.greyscale()
		.raw()
		.toBuffer({ resolveWithObject: true });
	return { width: info.width, pixels: new Uint8Array(data) };
}
