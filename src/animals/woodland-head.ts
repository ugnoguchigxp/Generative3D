import type { SettledAnimal } from "./asked";
import { smooth } from "./paint-math";

// Cross sections from the back of the head to the end of the whisker
// pads. Measurements are relative to the nose, in shoulder heights.
// Separate the rise of the forehead from the fall of the jaw. The two
// curves are independent of the transverse taper seen in plan view.
type Section = [behind: number, crown: number, jaw: number, halfWidth: number];
type Point = [number, number, number];
const stations = [0.82, 0.86, 0.88, 0.9, 0.92, 0.94, 0.96, 0.976, 0.989];
type Profile = {
	sections: Section[];
	eye: [halfSpacing: number, rise: number, setback: number, radius: number];
};
const heads: Record<string, Profile> = {
	tanuki: {
		sections: [
			[0.577, 0.314, -0.295, 0.32],
			[0.49, 0.355, -0.255, 0.301],
			[0.428, 0.359, -0.238, 0.293],
			[0.365, 0.347, -0.203, 0.264],
			[0.295, 0.269, -0.166, 0.183],
			[0.223, 0.182, -0.131, 0.132],
			[0.133, 0.102, -0.115, 0.105],
			[0.066, 0.068, -0.113, 0.086],
			[0.028, 0.045, -0.101, 0.066],
		],
		eye: [0.094, 0.131, 0.237, 0.04],
	},
	boar: {
		sections: [
			[0.642, 0.531, -0.096, 0.31],
			[0.565, 0.505, -0.091, 0.291],
			[0.496, 0.478, -0.096, 0.27],
			[0.415, 0.41, -0.116, 0.251],
			[0.331, 0.296, -0.138, 0.221],
			[0.245, 0.193, -0.139, 0.19],
			[0.157, 0.129, -0.126, 0.154],
			[0.092, 0.09, -0.102, 0.113],
			[0.034, 0.073, -0.079, 0.09],
		],
		eye: [0.183, 0.257, 0.39, 0.028],
	},
	rabbit: {
		// Tuck the jaw into the throat, then widen at the whisker pads.
		sections: [
			[0.583, 0.286, -0.204, 0.25],
			[0.491, 0.341, -0.166, 0.225],
			[0.426, 0.367, -0.173, 0.222],
			[0.353, 0.377, -0.199, 0.228],
			[0.282, 0.347, -0.205, 0.213],
			[0.197, 0.267, -0.187, 0.188],
			[0.108, 0.158, -0.161, 0.158],
			[0.049, 0.089, -0.137, 0.147],
			[0.019, 0.054, -0.112, 0.119],
		],
		eye: [0.189, 0.156, 0.237, 0.059],
	},
	squirrel: {
		sections: [
			[0.606, 0.382, -0.211, 0.268],
			[0.524, 0.414, -0.186, 0.24],
			[0.452, 0.432, -0.182, 0.234],
			[0.389, 0.421, -0.187, 0.227],
			[0.306, 0.39, -0.19, 0.218],
			[0.222, 0.326, -0.179, 0.197],
			[0.131, 0.202, -0.145, 0.153],
			[0.057, 0.113, -0.133, 0.112],
			[0.029, 0.062, -0.087, 0.085],
		],
		eye: [0.192, 0.17, 0.262, 0.056],
	},
	mouse: {
		sections: [
			[0.806, 0.508, -0.227, 0.381],
			[0.725, 0.512, -0.181, 0.359],
			[0.642, 0.511, -0.156, 0.341],
			[0.543, 0.485, -0.152, 0.32],
			[0.43, 0.419, -0.152, 0.286],
			[0.321, 0.322, -0.151, 0.246],
			[0.194, 0.19, -0.142, 0.187],
			[0.088, 0.127, -0.124, 0.136],
			[0.04, 0.074, -0.098, 0.096],
		],
		eye: [0.205, 0.193, 0.332, 0.067],
	},
};

// A shared tangent at each ring avoids a corner across the bridge.
function section(rows: Section[], u: number): Section {
	let k = 0;
	while (k < stations.length - 2 && u > stations[k + 1]!) k++;
	const p = Math.max(0, k - 1),
		n = Math.min(stations.length - 1, k + 2);
	const ds = stations[k + 1]! - stations[k]!;
	const t = Math.max(0, Math.min(1, (u - stations[k]!) / ds));
	const tangent = (i: number, j: number, q: number) =>
		(ds * (rows[j]![q]! - rows[i]![q]!)) / (stations[j]! - stations[i]!);
	const value = (q: number) =>
		rows[k]![q]! * (1 - t) ** 2 * (1 + 2 * t) +
		rows[k + 1]![q]! * t * t * (3 - 2 * t) +
		t * (1 - t) * ((1 - t) * tangent(p, k + 1, q) - t * tangent(k, n, q));
	return [value(0), value(1), value(2), value(3)];
}

export function woodlandHead(
	name: string,
	s: SettledAnimal,
	noseY: number,
	noseZ: number,
	juvenile: number,
) {
	const head = heads[name];
	if (!head) return;
	const d = s.dials;
	const breadth = 1 + 0.104 * juvenile + 0.129 * (d.skull_wide ?? 0);
	const length = 1 - 0.09 * juvenile;
	const snout = 1 + 0.174 * (d.muzzle_len ?? 0);
	const [ex, ey, ez, er] = head.eye;
	const retract = (distance: number) =>
		distance * length + (snout - 1) * Math.min(distance, ez);
	const eye: Point = [
		ex * breadth * (1 + 0.105 * (d.eye_apart ?? 0)),
		noseY + ey,
		noseZ - retract(ez),
	];
	const bump = (x: number) => Math.exp(-x * x);
	return {
		eye,
		radius: er,
		point: (u: number, angle: number, base: Point): Point => {
			const [behind, high, low, span] = section(head.sections, u);
			const up = Math.cos(angle);
			const cheek = bump((u - 0.901) / 0.041);
			const muzzle = smooth(0.915, 0.978, u);
			const wide =
				breadth *
				(1 +
					0.161 * muzzle * (d.muzzle_wide ?? 0) +
					0.119 * (d.jaw_wide ?? 0) * Math.max(0, -up));
			const brow = bump((u - 0.929) / 0.024) * Math.max(0, up);
			const pad = bump((u - 0.967) / 0.028) * bump((up + 0.105) / 0.47);
			const lateral = span * Math.sin(angle);
			const socket = bump((behind - ez) / 0.074) * bump((up - 0.47) / 0.248);
			const flare =
				1 +
				cheek * (0.041 - 0.167 * up) +
				(name === "rabbit" ? 0.156 : 0.089) * pad -
				0.079 * socket;
			const y =
				noseY +
				(0.5 * (high + low) + up * 0.5 * (high - low)) *
					(1 + 0.067 * juvenile) +
				brow * (d.stop_angle ?? 0) * 0.034;
			// Round the lower incisors back under the nose. The small closing
			// patch uses the original radial coordinates; its UV angle collapses
			// at the pole and cannot be used for a circular cross section.
			const chin =
				name === "rabbit" ? 0.003 : name === "squirrel" ? 0.014 : 0.023;
			const z =
				noseZ -
				retract(behind) -
				0.042 * up * smooth(0.926, 0.821, u) -
				chin * muzzle * Math.max(0, -up);
			const cap = smooth(0.983, 0.998, u);
			// Paired rounded pads meet on the cleft of a rabbit's upper lip.
			const lip =
				name === "rabbit"
					? 0.012 * bump((u - 0.983) / 0.009) * bump((up + 0.214) / 0.467)
					: 0;
			const x = Math.sign(base[0]) * lateral * wide * flare;
			return [
				x + (base[0] - x) * cap,
				y + (base[1] - y) * cap,
				z + (base[2] - z) * cap + lip,
			];
		},
	};
}
