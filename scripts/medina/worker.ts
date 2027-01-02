import { courtyard, dwelling } from "../../src/algorithms/medina/courts";
import { district } from "../../src/algorithms/medina/district";
import type { Job } from "../../src/places/medina/scene";
// Only one job is posted at a time. Transfer the large arrays instead of cloning JS number lists.
self.onmessage = ({ data: { world, at, index } }: MessageEvent<Job>) => {
	const b = district(world, at);
	const y =
		index < 0
			? courtyard(world, b.courts[-index - 1]!)
			: dwelling(b, index, true);
	const shape = Object.fromEntries(
		Object.entries(y.shape).map(([k, v]) => [
			k,
			k === "index" ? new Uint32Array(v) : new Float32Array(v),
		]),
	);
	self.postMessage(
		{ ...y, shape },
		{ transfer: Object.values(shape).map((v) => v.buffer) },
	);
};
