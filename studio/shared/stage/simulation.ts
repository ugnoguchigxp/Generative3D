import records from "../../../src/explain/models/drive-records.json";
import { recordedDrive, type Drive } from "../../../src/explain/models/drive";
import track from "./forklift-track.json";

export const forklift = new URL(
	"../../../models/logistics/forklift.glb",
	import.meta.url,
);
export const pallet = new URL(
	"../../../models/logistics/pallet.glb",
	import.meta.url,
);
export const rack = new URL(
	"../../../models/logistics/rack.glb",
	import.meta.url,
);

export type Vehicle = "forklift" | "rc-car";
export type Options = Pick<Drive, "direction" | "friction"> & {
	time: number;
	camera: "orbit" | "driver" | "onboard" | "above" | "side" | "front" | "rear";
	height: number;
	loaded: boolean;
};
export const initial: Options = {
	time: 0,
	camera: "orbit",
	height: 0.15,
	loaded: true,
	direction: "left",
	friction: "0.8",
};

const runs = recordedDrive(records);
export function carTrial(options: Options) {
	const model: Drive = { ...options, topic: "drive" };
	const points = runs.track(model);
	return {
		index: records.findIndex((r) => r.track === points),
		points,
		...runs.sample(model),
	};
}

// Kakudo 56ba35f, roadPose(createSite(DEFAULT_SITE), 7.51 + t), translated by (4.6, 1.5).
// Each row is x, z (metres), heading and rear steer (radians) every 100 ms.
export function truckPose(seconds: number) {
	const n = seconds * 10,
		i = Math.floor(n);
	const a = track[i]!,
		b = track[i + 1] ?? a;
	const at = (k: number) => a[k]! + (b[k]! - a[k]!) * (n - i);
	return { x: at(0), z: at(1), heading: at(2), steer: at(3) };
}
export const frontPath = track.map(
	([x, z, heading]) =>
		[
			x! + 0.5875 * Math.sin(heading!),
			z! + 0.5875 * Math.cos(heading!),
		] as const,
);
export { physicsClip } from "../../../film/physics";
export const trials = records.map(({ track }, i) => ({
	url: "/assets/simulations/drive-" + i + ".glb",
	path: track.map(
		([forward, left]) => [forward! / 1000, -left! / 1000] as const,
	),
}));
