import { crossings, drainEnd } from "./city";
import { sides } from "./index";
import { beam, cedar, dye, stone, wood, type Kit } from "./kit";

export function gutter(k: Kit, start: number, z: number) {
	const mid = (start + drainEnd) / 2,
		len = drainEnd - start;
	k.block(dye(0x4a4c39, "water"), mid, -0.096, z, len, 0.034, 0.319);
	for (const i of sides) {
		const n = Math.ceil(len / 0.743);
		for (let j = 0; j < n; j++) {
			const x = start + (len / n) * (j + 0.5);
			k.block(stone, x, -0.067, z + i * 0.191, len / n - 0.009, 0.157, 0.112);
		}
		k.block(stone, mid + (i * len) / 2, -0.08, z, 0.19, 0.16, 0.47);
	}
	for (const [x, half] of crossings) {
		const n = Math.ceil((half * 2) / 0.256),
			width = (half * 2) / n;
		for (let j = 0; j < n; j++)
			k.block(
				j % 4 === 0 ? wood : j % 3 ? beam : cedar,
				x - half + width * (j + 0.5),
				0.033,
				z,
				width - 0.009,
				0.046,
				0.464,
			);
	}
}
