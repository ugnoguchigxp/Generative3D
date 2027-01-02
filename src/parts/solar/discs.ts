import { rad } from "../../algorithms/solar/bodies";
import { palette } from "../../algorithms/solar/paint";

/** Orthographic albedo for distant skies. The sky supplies phase, haze and light colour.
 * The Sun and Moon occupy adjacent squares, in linear RGB with the viewing cosine in A. */
export function skyDiscs(side: number) {
	const pixels = new Float32Array(side * side * 2 * 4);
	const sun = palette("sun", 7),
		moon = palette("moon", 7);
	for (let y = 0; y < side; y++)
		for (let x = 0; x < side; x++) {
			const east = (2 * x + 1) / side - 1,
				north = (2 * y + 1) / side - 1;
			const front = Math.sqrt(Math.max(0, 1 - east * east - north * north));
			const lon = Math.atan2(east, front) / rad,
				lat = Math.asin(north) / rad;
			const i = (y * 2 * side + x) * 4;
			pixels.set(sun(lon, lat), i);
			pixels.set(moon(lon, lat), i + side * 4);
			pixels[i + 3] = pixels[i + side * 4 + 3] = front;
		}
	return pixels;
}
