import { archipelago, reefGrid, type Palm } from "../../algorithms/archipelago";
import { keeping } from "../keeping";
import { serve } from "../making";
import { mapsOf } from "../mountains/maps";
import type { ReefMaps, ReefOrder } from "./stock";

const kept = keeping("reefs");
const count = reefGrid.cells ** 2;
// One height and two masks per cell, followed by a count and seven floats per palm.
const end = count * 6;
const bytes = (palms: number) => end + 4 + palms * 28;
function pack({ values, seed }: ReefOrder) {
	const { bed, palms, reef, shelter } = archipelago(values, seed);
	const data = new Uint8Array(bytes(palms.length));
	new Float32Array(data.buffer, 0, count).set(bed.height);
	for (let k = 0; k < count; k++) {
		data[4 * count + 2 * k] = reef[k]!;
		data[4 * count + 2 * k + 1] = shelter[k]!;
	}
	new Uint32Array(data.buffer, end, 1)[0] = palms.length;
	const trees = new Float32Array(data.buffer, end + 4);
	palms.forEach(({ x, y, z, size, yaw, lean, crown }, i) =>
		trees.set([x, y, z, size, yaw, lean, crown], i * 7),
	);
	return data;
}

serve<ReefOrder, ReefMaps>(async (order) => {
	const data = await kept(
		JSON.stringify(order),
		(a) =>
			a.byteLength >= end + 4 &&
			a.byteLength === bytes(new Uint32Array(a, end, 1)[0]!),
		() => pack(order),
	);
	const { height, levels } = mapsOf({
		...reefGrid,
		height: new Float32Array(data, 0, count),
	});
	const masks = new Uint8Array(data, count * 4, count * 2);
	const trees = new Float32Array(data, end + 4);
	const palms: Palm[] = [];
	for (let i = 0; i < trees.length; i += 7)
		palms.push({
			x: trees[i]!,
			y: trees[i + 1]!,
			z: trees[i + 2]!,
			size: trees[i + 3]!,
			yaw: trees[i + 4]!,
			lean: trees[i + 5]!,
			crown: trees[i + 6]!,
		});
	return {
		made: { height, levels, palms, masks },
		memory: [...new Set([height, masks, ...levels].map((a) => a.buffer))],
	};
});
