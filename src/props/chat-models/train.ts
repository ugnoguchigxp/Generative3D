import { Group } from "three";
import { trainKinds } from "../../algorithms/train/kinds";
import { smooth } from "../../algorithms/vector";
import { shape } from "./mesh";

const white = 0xbfc4c4;
const roof = 0x797c7d;
const belt = 0x88965b;
const glass = 0x536d76;
const steel = 0x4b5155;

const { long, wide, high, floor, doors } = trainKinds.zairai;
const half = wide / 2;
const end = long / 2;
const centres = Array.from(
	{ length: doors },
	(_, i) => 0.77 + (i - (doors - 1) / 2) * 4.0,
);
const opening = 1.32;

export function commuterTrain(mode: string) {
	const root = new Group();
	const car = new Group();
	root.add(car);
	const shell = shape();
	shell.box([long - 0.25, 0.22, wide - 0.05], [0, floor - 0.1, 0], steel);
	shell.box([long - 0.16, 0.2, wide - 0.37], [0, high - 0.1, 0], roof);
	for (const side of [-1, 1]) {
		const z = side * half;
		shell.box(
			[long - 0.27, 0.215, 0.1],
			[0, high - 0.27, z - side * 0.05],
			roof,
		);
		const sections = [
			-end + 0.22,
			...centres.flatMap((x) => [x - opening / 2, x + opening / 2]),
			end - 0.22,
		];
		for (let i = 0; i < sections.length; i += 2) {
			const left = sections[i]!,
				right = sections[i + 1]!;
			const mid = (left + right) / 2;
			shell.box(
				[right - left, 2.31, 0.11],
				[mid, floor + 1.155, z - side * 0.055],
				white,
			);
			shell.box(
				[right - left, 0.2, 0.018],
				[mid, 1.71, z + side * 0.006],
				belt,
			);
			const count = Math.max(1, Math.round((right - left) / 1.55));
			for (let k = 0; k < count; k++) {
				const x = left + ((right - left) * (k + 0.5)) / count;
				shell.box(
					[Math.min(1.32, (right - left) / count - 0.18), 0.68, 0.019],
					[x, 2.49, z + side * 0.009],
					glass,
				);
			}
			shell.box(
				[right - left - 0.05, 0.12, 0.37],
				[mid, floor + 0.46, side * (half - 0.37)],
				0x657f72,
			);
			shell.box(
				[right - left - 0.05, 0.36, 0.06],
				[mid, floor + 0.66, side * (half - 0.19)],
				0x657f72,
			);
		}
		for (const x of [-7.23, -5.45, 5.45, 7.23]) {
			shell.rod([x, 0.427, z * 0.325], [x, 0.427, z * 0.416], 0.427, steel, 20);
		}
		shell.box([long - 0.26, 0.25, 0.08], [0, 3.32, z - side * 0.075], white);
	}
	for (const x of [-end + 0.11, end - 0.11]) {
		shell.box([0.22, 2.3, wide - 0.06], [x, 2.3, 0], white);
		shell.box(
			[0.016, 0.82, 2.2],
			[x * 1.011 + Math.sign(x) * 0.006, 2.74, 0],
			glass,
		);
		for (const side of [-1, 1]) {
			shell.box(
				[0.019, 0.17, 0.29],
				[Math.sign(x) * (end + 0.009), 1.78, side * 0.91],
				x > 0 ? 0xe0d8b3 : 0xb75c55,
			);
		}
	}
	shell.box([7.8, 0.32, 1.95], [0, 0.74, 0], steel);
	for (const x of [-5.2, 4.7]) shell.box([1.7, 0.13, 1.32], [x, 3.72, 0], roof);
	shell.rod([-1, 3.67, 0], [-0.78, 4.08, 0], 0.028, steel);
	shell.rod([-0.78, 4.08, 0], [0.1, 4.22, 0], 0.028, steel);
	shell.rod([0.1, 4.22, -0.48], [0.1, 4.22, 0.48], 0.027, steel);
	shell.attach(car);

	// Four rigid batches (left and right leaves on each flank).
	const leaves = [-1, 1].flatMap((side) =>
		[-1, 1].map((sign) => {
			const batch = new Group();
			const doors = shape();
			for (const x of centres) {
				const mid = x + (sign * opening) / 4;
				doors.box(
					[opening / 2 - 0.018, 2.13, 0.05],
					[mid, floor + 1.065, side * (half + 0.026)],
					white,
				);
				doors.box(
					[opening / 2 - 0.018, 0.216, 0.012],
					[mid, 1.71, side * (half + 0.055)],
					belt,
				);
				doors.box(
					[0.43, 0.57, 0.016],
					[mid, 2.51, side * (half + 0.055)],
					glass,
				);
			}
			doors.attach(batch);
			car.add(batch);
			return { batch, sign };
		}),
	);
	const runs = (
		_sinceOpen: number,
		second = 0,
		_ground?: (left: number, before: number) => number,
		time = second,
	) => {
		const approach = mode === "arrive" ? -11 * (1 - smooth(0, 3, time)) : 0;
		const leave = mode === "depart" ? 16 * smooth(3, 8, time) : 0;
		car.position.x = approach + leave;
		const open =
			mode === "arrive"
				? smooth(3.3, 4.5, time)
				: mode === "depart"
					? 1 - smooth(1, 2.4, time)
					: mode === "open"
						? 1
						: 0;
		for (const { batch, sign } of leaves)
			batch.position.x = sign * opening * open * 0.49;
	};
	runs(0, 0);
	return { root, runs };
}
