import sharp from "sharp";
import { palette } from "../../../src/algorithms/solar/paint";
import { landPath } from "./atlas";

// The previous GLB used 8-bit linear vertex colours. Base-colour textures
// store sRGB, so convert the same palette before encoding.
const srgb = Uint8Array.from({ length: 256 }, (_, i) => {
	const x = i / 255;
	return Math.round(
		255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055),
	);
});

// Colour varies slowly. Sample land and ocean independently, keeping the
// much finer shoreline out of the interpolation of the two palettes.
export async function earthMap(seed: number) {
	const width = 3072,
		height = width / 2;
	const tint = palette("earth", seed);
	function layer(land: boolean) {
		const n = 256;
		const pixels = Buffer.alloc(((n * n) / 2) * 3);
		let i = 0;
		for (let y = 0; y < n / 2; y++)
			for (let x = 0; x < n; x++) {
				const rgb = tint(
					(360 * (x + 0.5)) / n - 180,
					(360 * (y + 0.5)) / n - 90,
					land,
				);
				for (const v of rgb) pixels[i++] = srgb[Math.round(v * 255)]!;
			}
		return sharp(pixels, { raw: { width: n, height: n / 2, channels: 3 } })
			.resize(width)
			.raw()
			.toBuffer();
	}
	// The atlas starts at the north pole. The mesh uses v=0 at the south pole.
	const mask = await sharp(landPath)
		.resize(width)
		.greyscale()
		.flip()
		.raw()
		.toBuffer();
	const rgb = await layer(false);
	const land = await layer(true);
	for (let j = 0; j < mask.length; j++)
		for (let c = 0; c < 3; c++) {
			const i = j * 3 + c;
			rgb[i] = Math.round(rgb[i]! + (mask[j]! / 255) * (land[i]! - rgb[i]!));
		}
	return sharp(rgb, { raw: { width, height, channels: 3 } })
		.webp({ quality: 60, effort: 6, smartSubsample: true })
		.toBuffer();
}
