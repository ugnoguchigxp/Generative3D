/** One distant riding horse. Use the common horse's proportions, joints and
 * hoof placement without building its close-up skin, hair or tack. */
import { Color, Vector3 } from "three";
import {
	bones,
	skeletonOf,
	spotOf,
	type Bone,
} from "../algorithms/horse/skeleton";
import type { V } from "../algorithms/vector";
import type { Ring } from "./shape";
import type { Tools } from "./equipment";
import { measures } from "./riding";

const skeleton = skeletonOf(measures);
export const steed = { measures, skeleton };
const H = measures.high;
export const seat: V = [0, H * 0.999, -0.035 * H];
export const seatWidth = 0.188 * H;
export const horseBones = bones.filter(
	({ name }) => !/^(mane|forelock|jaw|lid|eye)/.test(name),
);
const indices = new Map<string, number>(
	horseBones.map(({ name }, i) => [name, i]),
);
export const horseIndex = (name: string) => indices.get(name)!;
export const horseRest = (name: Bone) => new Vector3(...spotOf(skeleton, name));
const coats = [
	"#87543c",
	"#66433a",
	"#a66b4c",
	"#514747",
	"#b8afa2",
	"#754534",
].map((c) => new Color(c));
const dark = new Color("#332c2c"),
	leather = new Color("#553726"),
	brass = new Color("#c3a065"),
	horn = new Color("#423b3b");
const point = (x: number, y: number, z: number) =>
	new Vector3(x * H, y * H, z * H);
const along = new Vector3(0, 0, 1);

export function horseSkin(seed: number, colour: Color, loft: Tools["loft"]) {
	const coat = coats[Math.abs(Math.trunc(seed)) % coats.length]!;
	const shade = coat.clone().multiplyScalar(0.6);
	const row = (
		joint: Bone,
		y: number,
		z: number,
		w: number,
		d: number,
		x = 0,
	): Ring => [point(x, y, z), H * w, H * d, joint];
	// Barrel, croup, withers and breast, in sections from tail to chest.
	loft(
		coat,
		10,
		[
			row("pelvis", 0.795, -0.508, 0.067, 0.094),
			row("pelvis", 0.788, -0.453, 0.166, 0.186),
			row("pelvis", 0.782, -0.32, 0.199, 0.211),
			row("loin", 0.763, -0.16, 0.174, 0.19),
			row("ribs", 0.739, 0.04, 0.185, 0.207),
			row("ribs", 0.758, 0.198, 0.186, 0.218),
			row("chest", 0.792, 0.316, 0.176, 0.208),
			row("chest", 0.761, 0.419, 0.132, 0.153),
			row("chest", 0.762, 0.467, 0.065, 0.073),
		],
		along,
	);
	loft(coat, 8, [
		row("chest", 0.776, 0.355, 0.151, 0.117),
		row("neck1", 0.907, 0.392, 0.149, 0.192),
		row("neck2", 1.009, 0.496, 0.121, 0.166),
		row("neck3", 1.116, 0.586, 0.097, 0.138),
		row("neck4", 1.206, 0.688, 0.078, 0.107),
		row("head", 1.261, 0.765, 0.064, 0.053),
	]);
	loft(dark, 5, [
		row("neck1", 0.975, 0.273, 0.038, 0.047),
		row("neck2", 1.047, 0.361, 0.044, 0.066),
		row("neck3", 1.145, 0.467, 0.041, 0.062),
		row("neck4", 1.227, 0.571, 0.036, 0.055),
		row("head", 1.283, 0.733, 0.027, 0.062),
	]);
	const tail = (name: Bone, w: number): Ring => [
		horseRest(name),
		w * H,
		w * H,
		name,
	];
	loft(dark, 6, [
		tail("tail6", 0.026),
		tail("tail5", 0.054),
		tail("tail4", 0.061),
		tail("tail3", 0.058),
		tail("tail2", 0.043),
		tail("tail1", 0.029),
	]);
	const { head } = skeleton;
	const axis = new Vector3(0, ...head.along);
	const face = (x: number, s: number, v: number) =>
		new Vector3(...head.at)
			.addScaledVector(axis, head.long * s)
			.addScaledVector(new Vector3(0, ...head.out), v * head.long)
			.setX(x * H);
	const nose = (s: number, v: number, w: number, d: number): Ring => [
		face(0, s, v),
		w * H,
		d * H,
		"head",
	];
	loft(
		coat,
		8,
		[
			nose(-0.047, 0, 0.063, 0.049),
			nose(0.193, -0.039, 0.094, 0.111),
			nose(0.401, -0.038, 0.084, 0.112),
			nose(0.724, 0, 0.061, 0.073),
			nose(0.93, -0.01, 0.062, 0.054),
		],
		axis,
	);
	loft(
		shade,
		7,
		[
			nose(0.843, 0, 0.064, 0.064),
			nose(0.98, -0.005, 0.065, 0.056),
			nose(1.046, -0.015, 0.04, 0.037),
		],
		axis,
	);
	loft(
		leather,
		8,
		[nose(0.74, 0, 0.065, 0.075), nose(0.78, 0, 0.066, 0.073)],
		axis,
	);
	loft(
		leather,
		8,
		[nose(0.13, -0.025, 0.096, 0.112), nose(0.166, -0.025, 0.099, 0.119)],
		axis,
	);
	for (const side of ["L", "R"] as const) {
		const g = side === "L" ? 1 : -1;
		const ear = horseRest(`ear${side}`);
		loft(coat, 5, [
			[ear, 0.036, 0.056, `ear${side}`],
			[
				ear.clone().add(point(g * 0.013, 0.066, 0.012)),
				0.035,
				0.039,
				`ear${side}`,
			],
			[
				ear.clone().add(point(g * 0.031, 0.111, 0.033)),
				0.007,
				0.009,
				`ear${side}`,
			],
		]);
		const eye = face(g * 0.079, 0.329, 0.049);
		const out = new Vector3(g, 0, 0);
		loft(
			dark,
			6,
			[
				[eye, 0.027, 0.031, "head"],
				[eye.clone().addScaledVector(out, 0.021), 0.019, 0.02, "head"],
			],
			out,
		);
		const bit = face(g * 0.071, 0.772, -0.05);
		loft(
			brass,
			6,
			[
				[bit, 0.027, 0.027, "head"],
				[bit.clone().addScaledVector(out, 0.012), 0.023, 0.023, "head"],
			],
			out,
		);
		// The reins lie along the neck, leaving both hands for equipment.
		const tie = (p: Vector3, b: Bone): Ring => [p, 0.011, 0.011, b];
		loft(
			leather,
			4,
			[
				tie(face(g * 0.094, 0.137, -0.038), "head"),
				tie(face(g * 0.086, 0.457, -0.056), "head"),
				tie(bit, "head"),
			],
			axis,
		);
		loft(
			dark,
			4,
			[
				tie(point(g * 0.081, 1.012, 0.136), "ribs"),
				tie(point(g * 0.14, 0.998, 0.449), "neck2"),
				tie(bit, "head"),
			],
			along,
		);

		const limb = (name: Bone, w: number, d = w, y = 0, z = 0): Ring => [
			horseRest(name).add(point(0, y, z)),
			w * H,
			d * H,
			name,
		];
		const joint = (name: Bone, up: Bone, w: number, d = w): Ring => [
			horseRest(name),
			w * H,
			d * H,
			[name, up, 0.5],
		];
		for (const fore of [true, false]) {
			const top: Bone = fore ? `humerus${side}` : `femur${side}`;
			const knee: Bone = fore ? `forearm${side}` : `tibia${side}`;
			const lower: Bone = fore ? `cannon${side}` : `shank${side}`;
			const ankle: Bone = fore ? `pastern${side}` : `ankle${side}`;
			const foot: Bone = fore ? `hoof${side}` : `heel${side}`;
			loft(
				coat,
				6,
				[
					joint(lower, knee, 0.033, 0.042),
					limb(knee, 0.05, 0.061, -0.108, fore ? 0.01 : -0.102),
					joint(knee, top, fore ? 0.065 : 0.071, fore ? 0.078 : 0.096),
					limb(
						top,
						fore ? 0.083 : 0.108,
						fore ? 0.122 : 0.149,
						fore ? 0.071 : -0.068,
						fore ? -0.088 : 0.002,
					),
					limb(top, 0.045, 0.068, fore ? 0.179 : 0.072, fore ? -0.102 : 0),
				],
				undefined,
				undefined,
				"none",
			);
			loft(
				shade,
				6,
				[
					joint(foot, ankle, 0.027),
					joint(ankle, lower, 0.032, 0.039),
					limb(lower, 0.022, 0.026, -0.069),
					joint(lower, knee, 0.033, 0.042),
				],
				undefined,
				undefined,
				"none",
			);
			const hoof = horseRest(foot);
			loft(horn, 6, [
				[
					hoof
						.clone()
						.setY(0)
						.add(point(0, 0, 0.027)),
					0.047 * H,
					0.052 * H,
					foot,
				],
				[hoof.clone().add(point(0, 0.005, 0.006)), 0.034 * H, 0.037 * H, foot],
			]);
		}
	}
	// A coloured saddle blanket, girth and a dished leather seat.
	loft(
		leather,
		10,
		[
			row("ribs", 0.742, 0.085, 0.191, 0.22),
			row("ribs", 0.742, 0.13, 0.191, 0.22),
		],
		along,
		undefined,
		"none",
	);
	loft(
		colour,
		8,
		[
			row("ribs", 0.856, -0.256, 0.127, 0.106),
			row("ribs", 0.85, -0.172, 0.187, 0.116),
			row("ribs", 0.85, 0.117, 0.189, 0.12),
			row("ribs", 0.858, 0.166, 0.134, 0.112),
		],
		along,
	);
	loft(
		leather,
		8,
		[
			row("ribs", 0.974, -0.19, 0.149, 0.052),
			row("ribs", 0.946, -0.109, 0.15, 0.053),
			row("ribs", 0.946, 0.045, 0.139, 0.053),
			row("ribs", 0.975, 0.126, 0.124, 0.052),
		],
		along,
	);
}
