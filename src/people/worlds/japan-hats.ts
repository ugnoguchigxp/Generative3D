/** The lacquered caps, court crown and helmet. The gold and cloth share the standard hat palette. */
import { add, type P, type Skull } from "../hair-head";
import type { Solids } from "../hair-mesh";
import type { Shape } from "../hat-shapes";

function trim(all: Solids, skull: Skull, top: P) {
	return (path: P[], wide: number, thick: number, strip = 3) =>
		all.lock(
			path.map((p) => add(top, p, skull.big)),
			{ wide, thick, strip, root: 1, full: 16, line: 0.2 },
		);
}

const cap: Shape = {
	label: "立烏帽子",
	weave: "felt",
	sits: [64, 81, 97],
	ribbon: 0.018,
	even: true,
	lean: 0.053,
	crown: [
		[0.018, 1.02],
		[0.08, 1.01],
		[0.15, 0.89],
		[0.226, 0.73],
		[0.262, 0.52],
		[0.273, 0.21],
		[0.275, 0],
	],
	dent: 0.017,
};
function crown(all: Solids, skull: Skull, top: P) {
	const band = trim(all, skull, top);
	// The hair is bound inside the upright projection. A pin passes through it.
	band(
		[
			[0, -0.047, -0.058],
			[0, 0.006, -0.064],
			[0, 0.075, -0.05],
			[0, 0.121, -0.039],
			[0, 0.137, -0.033],
		],
		0.06,
		0.046,
	);
	band(
		[
			[-0.143, 0.02, -0.061],
			[0, 0.02, -0.061],
			[0.143, 0.02, -0.061],
		],
		0.006,
		0.006,
		0,
	);
	band(
		[
			[0, -0.036, -0.073],
			[0, -0.012, -0.126],
			[0, -0.021, -0.177],
			[0, -0.074, -0.205],
			[0, -0.181, -0.221],
			[0, -0.246, -0.23],
		],
		0.061,
		0.008,
	);
}

function helmet(all: Solids, skull: Skull, top: P) {
	const band = trim(all, skull, top);
	// Curved lames from temple to temple leave the face open.
	for (let i = 0; i < 5; i++) {
		const arc = Array.from({ length: 31 }, (_, j): P => {
			const a = 1.18 + j * 0.13;
			const r = 0.118 + i * 0.011;
			return [
				r * Math.sin(a),
				-0.117 - 0.021 * i + 0.015 * Math.cos(a),
				(r + 0.012) * Math.cos(a),
			];
		});
		band(arc, 0.031, 0.021, 3);
		band(
			arc.map(([x, y, z]) => [x * 1.07, y - 0.006, z * 1.07]),
			0.005,
			0.006,
			i === 4 ? 1 : 0,
		);
	}
	for (const s of [-1, 1]) {
		// Swept brass blades on the brow.
		band(
			[
				[0, -0.098, 0.134],
				[s * 0.063, -0.085, 0.132],
				[s * 0.109, -0.041, 0.122],
				[s * 0.15, 0.049, 0.105],
				[s * 0.17, 0.122, 0.086],
			],
			0.038,
			0.015,
			1,
		);
		band(
			[
				[s * 0.036, -0.085, 0.135],
				[s * 0.103, -0.023, 0.125],
				[s * 0.128, 0.042, 0.12],
			],
			0.023,
			0.01,
			1,
		);
		band(
			[
				[s * 0.102, -0.112, 0.038],
				[s * 0.144, -0.113, 0.068],
				[s * 0.166, -0.092, 0.052],
			],
			0.054,
			0.021,
			3,
		);
		band(
			[
				[s * 0.106, -0.112, 0.047],
				[s * 0.143, -0.113, 0.079],
				[s * 0.167, -0.088, 0.064],
			],
			0.011,
			0.009,
			1,
		);
	}
	band(
		[
			[0, -0.128, 0.141],
			[0, -0.091, 0.151],
			[0, -0.064, 0.138],
		],
		0.035,
		0.018,
		1,
	);
}

export const japanHats = {
	tateEboshi: cap,
	samuraiEboshi: {
		...cap,
		label: "侍烏帽子",
		lean: 0.061,
		rise: -0.038,
		dent: 0.014,
		crown: [
			[0.018, 1.04],
			[0.06, 1.12],
			[0.099, 1.04],
			[0.122, 0.73],
			[0.134, 0.32],
			[0.135, 0],
		],
		corners: [0.095, 0.009],
	},
	kanmuri: {
		...cap,
		label: "垂纓の冠",
		lean: 0,
		dent: 0,
		crown: [
			[0.018, 1.04],
			[0.045, 1.03],
			[0.068, 0.86],
			[0.082, 0.48],
			[0.085, 0],
		],
		finish: crown,
	},
	asukaCap: {
		...cap,
		label: "飛鳥の黒い冠",
		lean: 0.023,
		dent: 0.012,
		crown: [
			[0.018, 1.04],
			[0.057, 0.98],
			[0.087, 0.72],
			[0.116, 0.53],
			[0.125, 0],
		],
		finish(all, skull, top) {
			const band = trim(all, skull, top);
			for (const s of [-1, 1]) {
				band(
					[
						[0, -0.03, 0],
						[s * 0.016, 0.018, 0.014],
						[s * 0.044, 0.039, 0.012],
						[s * 0.065, 0.024, 0.02],
						[s * 0.057, 0.003, 0.026],
					],
					0.034,
					0.026,
				);
				band(
					[
						[s * 0.02, -0.021, -0.025],
						[s * 0.065, -0.059, -0.079],
						[s * 0.084, -0.117, -0.094],
						[s * 0.056, -0.121, -0.108],
						[s * 0.025, -0.077, -0.095],
					],
					0.024,
					0.012,
				);
			}
		},
	},
	kabuto: {
		label: "鍬形と錣の兜",
		weave: "bronze",
		sits: [66, 86, 101],
		even: true,
		ribbon: 0.016,
		crown: [
			[0.016, 1.13],
			[0.05, 1.12],
			[0.093, 0.94],
			[0.127, 0.61],
			[0.144, 0.24],
			[0.147, 0],
		],
		ribs: true,
		button: true,
		peak: { long: 0.054, half: 57, fall: 0.26 },
		finish: helmet,
	},
} satisfies Record<string, Shape>;
