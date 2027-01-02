import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import sharp from "sharp";
import { bodies, point, wrap } from "../../src/algorithms/solar/bodies";
import { palette } from "../../src/algorithms/solar/paint";

/** The measuring prop has a 20 KB budget for its stand, lines and all the globes.
 * Sample the model room's ellipsoid and surface in the order of kit.ball's rings. */
export async function moonreach(work: string) {
	const doc = await new NodeIO()
		.registerExtensions([EXTTextureWebP])
		.read(join(import.meta.dir, "../../models/solar/earth.glb"));
	const land = doc.getRoot().listTextures()[0]!.getImage()!;
	const {
		data,
		info: { width, height },
	} = await sharp(land).raw().toBuffer({ resolveWithObject: true });
	const moon = palette("moon", 7);
	const globe = (name: "earth" | "moon", n: number) => {
		const m = n / 2,
			points: number[][] = [],
			colours: number[][] = [];
		function corner(a: number, b: number) {
			const [x, y, z] = point(a, b, bodies[name].polar);
			points.push([x, -z, y]); // Blender's front is -Y.
			const lon = wrap(a + 22.5);
			const i =
				3 *
				(Math.floor((width * (lon + 180)) / 360) +
					width * Math.min(height - 1, Math.floor((height * (b + 90)) / 180)));
			const colour =
				name === "earth"
					? [0, 1, 2].map((k) => (data[i + k]! / 255) ** 2.2)
					: moon(lon, b);
			// The insert is self-lit so its two measurement points stay readable.
			const light = 0.66 + 0.7 * Math.max(0, 0.78 * z + 0.48 * y - 0.39 * x);
			colours.push(colour.map((c) => Math.min(1, light * c + 0.025)));
		}
		for (let j = 1; j < m; j++)
			for (let i = 0; i < n; i++) corner((360 * i) / n, (180 * j) / m - 90);
		corner(0, -90);
		corner(0, 90);
		return { n, points, colours };
	};
	await Bun.write(
		join(work, "moonreach.json"),
		JSON.stringify({
			earth: globe("earth", 24),
			moon: globe("moon", 12),
			"globe-0": globe("earth", 12),
			ratio: bodies.moon.km / bodies.earth.km,
		}),
	);
}
