/** Freeze the local GNM figures in distinct poses, add drapery and cast attributes, then simplify for distance.
 * The figures use src/people/assets/people.bin, derived from Google GNM (see ../../src/people/assets/GNM-LICENSE.txt). */
import { MeshoptSimplifier } from "meshoptimizer";
import { post, type V } from "../../src/algorithms/solid";
import { corner } from "../../src/algorithms/solid/pieces";
import { add } from "../../src/algorithms/vector";
import { readModel } from "../../src/people/model";
import { maker } from "../../src/people/person";
import { settled } from "../../src/people/asked";
import { poses, stood } from "../../src/people/pose";
import { rigOf, moved, bent } from "../../src/people/rig";
import { facing } from "../../src/people/piece";
import type { Plain } from "../megacity/glb";

import {
	age,
	bronze,
	light,
	edge,
	relief,
	oval,
	skin,
	tau,
	type Paint,
	type Surface,
} from "./casting";
import { attributes, type Figure } from "./attributes";
import { athena, peplos } from "./athena";
import { finishCast } from "./patina";
import { Vector3 } from "three";
function clothing(paint: Paint, name: Figure) {
	if (name === "athena" || name === "athenaUnarmed") return peplos(paint);
	const female = name === "nike";
	const short = name === "ares" || name === "heracles";

	const wrapped = name === "zeus" || name === "poseidon" || name === "heracles";
	const h = female ? 1 : 1.104;
	// The hem flares over the forward foot. Folds turn at the knee and pinch into the girdle.
	const robe: Surface = (a, t) => {
		const b = a + 0.23 * t + 0.065 * Math.sin(3.4 * t + a);
		const crease = Math.sin(19 * b + Math.sin(5 * b)) + 0.36 * Math.cos(38 * b);
		const centre = 0.031 * t - 0.022 * (1 - t);
		const folded =
			0.0185 * crease * (1 - 0.58 * t) + 0.007 * Math.cos(7 * b + 3 * t);
		const hem = short
			? 0.478
			: female
				? 0.24
				: name === "poseidon"
					? 0.309
					: 0.151;
		const drop =
			(1 - t) *
			((female ? 0.164 * Math.cos(a) : 0) +
				0.016 * Math.cos(b * 4) +
				0.009 * crease);
		return [
			centre +
				(0.249 - 0.088 * t + 0.021 * Math.sin(t * t * Math.PI) + folded) *
					Math.sin(a) *
					h,
			h * (hem + (1.044 - hem) * t + drop),
			-0.018 +
				(0.203 - 0.073 * t + folded) * h * Math.cos(a) +
				0.064 * (1 - t) * Math.max(0, -Math.sin(a)) -
				(female ? (0.095 - 0.074 * Math.cos(a)) * (1 - t) ** 3 : 0),
		];
	};
	paint(short ? age : bronze, (s) => skin(s, 140, 33, robe));
	// Seen from below the pedestal, the inside of the flaring hem is in shadow.
	paint(age, (s) =>
		skin(s, 140, 10, (a, t) =>
			add(robe(-a, t * 0.5), [
				0.009 * Math.sin(a) * Math.min(1, t * 8),
				0,
				-0.009 * Math.cos(a) * Math.min(1, t * 8),
			]),
		),
	);
	paint(relief, (s) =>
		skin(s, 140, 3, (a, t) =>
			add(robe(a, 0.018 + t * 0.022), [
				0.003 * Math.sin(a),
				0,
				0.003 * Math.cos(a),
			]),
		),
	);
	if (wrapped) {
		paint(bronze, (s) =>
			skin(s, 112, 15, (a, t) => {
				const u = Math.sin(a),
					v = Math.cos(a);
				const drape = name === "heracles" ? 0.043 : 0.214;
				const h =
					(name === "heracles" ? 1.106 : 1.046) +
					drape * (0.91 + u) -
					0.077 * v * v;
				const b = 0.012 * Math.sin(t * 20 + u * 3) - 0.02 * (2 * t - 1) ** 8;
				return [
					0.026 + (0.239 + b) * u,
					h + (t - 0.5) * 0.221,
					-0.022 + (0.214 + b) * v,
				];
			}),
		);
		return;
	}
	const mantle: Surface = (a, t) => {
		const u = Math.sin(a),
			v = Math.cos(a);
		const wrap = female ? 0.044 * Math.sin(3 * a) : 0.081 * u - 0.05 * v;
		const y =
			0.901 +
			0.431 * t +
			wrap * (1 - t) +
			0.031 * Math.cos(2 * a) * (1 - t) -
			0.044 * v ** 2 * t;
		const folds =
			0.011 * Math.cos(16 * a + 6 * t + 1.3 * v) +
			0.018 * Math.sin(4 * a - 3 * t);
		return [
			0.032 + u * (0.219 - 0.054 * Math.sin(Math.PI * t) + folds) * h,
			h * y,
			-0.012 + v * (0.204 - 0.012 * t + 0.018 * Math.cos(t * 8) + folds) * h,
		];
	};
	paint(age, (s) => skin(s, 112, 19, mantle));
	paint(bronze, (s) =>
		skin(s, 112, 5, (a, t) => {
			const [x, y, z] = mantle(a, 1);
			return [
				x + (0.033 - x) * t * 0.76,
				y + 0.026 * Math.sin(t * 2.3) + 0.061 * t,
				z * (1 - 0.66 * t),
			];
		}),
	);
	paint(edge, (s) => {
		for (const side of [-1, 1])
			oval(
				s,
				[0.031 + side * h * 0.142, 1.319 * h, 0.125 * h],
				0.032,
				0.032,
				0.027,
			);
		skin(s, 112, 2, (a, t) =>
			add(mantle(a, 0.013 + 0.037 * t), [
				0.003 * Math.sin(a),
				0,
				0.003 * Math.cos(a),
			]),
		);
	});
	// A heavy diagonal fold over the left shoulder of the speaker.
	if (name === "orator")
		paint(light, (s) =>
			skin(s, 86, 14, (a, t) => {
				const u = Math.sin(a),
					v = Math.cos(a);
				const bulge =
					0.009 * Math.cos(19 * t + 2 * u) - 0.041 * Math.pow(2 * t - 1, 8);
				return [
					0.03 + (0.236 + bulge) * u,
					1.129 + u * 0.176 + 0.165 * t - 0.058 * v * v,
					-0.012 + (0.257 + bulge - 0.011 * t) * v,
				];
			}),
		);
}

function hair(paint: Paint, name: Figure) {
	const y =
		name === "athena" || name === "athenaUnarmed" || name === "nike"
			? 1.54
			: 1.69;
	const sea = name === "poseidon";
	const curls = sea || name === "zeus";
	paint(age, (s) => {
		oval(s, [0.029, y + 0.042, -0.016], 0.101, 0.092, 0.105, 22);
		for (let j = 0; j < (name === "athena" || name === "ares" ? 2 : 4); j++)
			for (let i = 0; i < 24; i++) {
				const a = ((i + 0.43 * j) * tau) / 24;
				const radius = 0.09 - 0.003 * j * j;
				oval(
					s,
					[
						0.029 + radius * Math.sin(a),
						y + 0.0165 * j + 0.055 * Math.cos(a) - 0.009 * Math.sin(4 * a),
						-0.012 + radius * 1.17 * Math.cos(a),
					],
					0.021,
					0.027,
					0.023,
					8,
				);
			}
		if (curls || name === "apollo" || name === "nike") {
			for (let i = 0; i <= 14; i++) {
				const a = 1.038 + 0.3 * i;
				const d = sea ? 0.272 : name === "nike" ? 0.211 : 0.166;
				skin(s, 8, 14, (b, t) => {
					const f = a + 0.108 * Math.sin(9 * t + i * 0.63);
					const r =
						0.026 * (1 - 0.97 * (1 - t) ** 5) * (1 + 0.14 * Math.sin(14 * t));
					const w = 0.101 + (sea ? 0.049 : 0.014) * (1 - t);
					return [
						0.029 + w * Math.sin(f) + r * Math.sin(b),
						y + 0.036 - (1 - t) * (d - 0.03 * Math.cos(i * 2)),
						-0.026 + w * Math.cos(f) + r * Math.cos(b),
					];
				});
			}
		}
		if (curls || name === "orator" || name === "heracles") {
			const length = sea ? 0.137 : curls ? 0.101 : 0.061;
			for (let i = -6; i <= 6; i++) {
				const a = i * 0.228;
				skin(s, 8, 12, (b, t) => {
					const f = a + 0.078 * Math.cos(10 * t + i);
					const r =
						0.016 *
						(1 - 0.96 * (1 - t) ** 4) *
						(1 + 0.16 * Math.sin(16 * t + i));
					const u = (1 - t) * (length + 0.014 * Math.cos(2 * i));
					return [
						0.048 + Math.sin(f) * (0.073 - u * 0.21) + r * Math.sin(b),
						y - 0.081 - u + 0.043 * a * a,
						0.042 +
							Math.cos(f) * 0.079 -
							0.015 * Math.sin(f) +
							u * 0.23 +
							r * Math.cos(b),
					];
				});
			}
		}
	});
	paint(relief, (s) =>
		skin(s, 42, 3, (a, t) => [
			0.03 + 0.112 * Math.sin(a),
			y + 0.038 + 0.02 * t + 0.033 * Math.cos(a),
			-0.012 + 0.131 * Math.cos(a),
		]),
	);
}

function armour(put: Paint) {
	const paint: Paint = (c, make) =>
		put(c, (s) => {
			const from = s.position.length;
			make(s);
			for (let i = from; i < s.position.length; i += 3)
				s.position[i + 1]! += 0.148;
		});
	paint(light, (s) => oval(s, [0.029, 1.606, -0.015], 0.113, 0.123, 0.129, 24));
	paint(edge, (s) => {
		skin(s, 56, 4, (a, t) => [
			0.029 + 0.122 * Math.sin(a),
			1.562 + 0.03 * t + 0.052 * Math.cos(a),
			-0.015 + 0.144 * Math.cos(a),
		]);
		for (const side of [-1, 1])
			oval(
				s,
				[0.024 + side * 0.099, 1.529, 0.025 + side * 0.024],
				0.024,
				0.084,
				0.037,
			);
	});
	// Crest, with a tapered horsehair fan behind the crown.
	paint(age, (s) =>
		skin(s, 14, 56, (a, t) => {
			const b = -0.76 + t * 3.39,
				r = 0.175 + 0.052 * Math.cos(a) + 0.098 * t;
			return [
				0.024 + 0.027 * Math.sin(a) + 0.053 * Math.sin(b),
				1.613 + r * Math.cos(b),
				-0.033 - r * Math.sin(b),
			];
		}),
	);
	paint(relief, (s) => {
		for (let j = 0; j < 17; j++) {
			const b = j * 0.122 - 0.81;
			post(
				s,
				[0.026, 1.61, -0.019],
				[
					0.026 + 0.04 * Math.sin(b),
					1.612 + 0.169 * Math.cos(b),
					-0.029 - 0.169 * Math.sin(b),
				],
				[0.017, 0.022],
			);
		}
	});
	const shield = (a: number, r: number, offset: number): V => {
		const x = Math.sin(a) * r,
			z = 0.103 * (1 - (r / 0.401) ** 2) + offset;
		return [
			0.426 + x * 0.932 + z * 0.362,
			0.918 + r * Math.cos(a),
			0.298 + z * 0.932 - x * 0.362,
		];
	};
	paint(age, (s) => {
		skin(s, 64, 9, (a, t) => shield(a, 0.001 + 0.396 * t, 0));
		skin(s, 64, 9, (a, t) => shield(a, 0.397 - 0.396 * t, -0.017));
	});
	paint(edge, (s) => {
		skin(s, 64, 3, (a, t) => shield(a, 0.363 + 0.042 * t, 0.01));
		skin(s, 64, 3, (a, t) => shield(a, 0.404, 0.011 - 0.047 * t));
		oval(s, shield(0, 0, 0), 0.081, 0.081, 0.081, 16);
		for (let j = 0; j < 8; j++) {
			const a = (tau * j) / 8;
			post(
				s,
				shield(a, 0.082, 0.008),
				shield(a, 0.304, 0.008),
				[0.028, 0.004],
				{ sides: 6, bevel: 0 },
			);
			oval(s, shield(a, 0.34, 0.004), 0.012, 0.012, 0.012, 8);
		}
	});
}

export async function sculpt(painted: () => { item: Plain; add: Paint }) {
	const model = readModel(
		await Bun.file(
			new URL("../../src/people/assets/people.bin", import.meta.url),
		).bytes(),
	);
	const rig = rigOf(model),
		make = maker(model);
	return function bronzeFigure(name: Figure) {
		const female =
			name === "athena" || name === "athenaUnarmed" || name === "nike";
		const seed = {
			athena: 41,
			athenaUnarmed: 41,
			orator: 66,
			zeus: 561,
			poseidon: 408,
			ares: 136,
			nike: 49,
			apollo: 871,
			heracles: 467,
		}[name];
		const human = make(
			settled({
				seed,
				bodySeed: female ? 41 : 66,
				sex: female ? -1 : 1,
				age: name === "apollo" ? 24 : female ? 29 : 46,
				drawn: 0,
				variety: 0.46,
				mood: {},
				body: name === "heracles" ? { muscle: 1.5 } : {},
			}),
		);
		const pose = poses.left!.make();
		pose.head = [0, female ? -14 : 12, 6];
		pose.arms.right.goal = female ? [-0.38, 1.25, 0.36] : [-0.49, 1.565, 0.272];
		pose.arms.right.grip = female ? 0.86 : 0.22;
		if (!female) {
			pose.arms.right.twist = -32;
			pose.arms.right.turn = 54;
			pose.arms.right.wrist = 14;
		}
		pose.arms.left.goal = female ? [0.31, 0.99, 0.24] : [0.278, 1.083, 0.22];
		switch (name) {
			case "athena":
				pose.arms.right.goal = [-0.382, 1.25, 0.32];
				pose.arms.right.grip = 0.9;
				pose.arms.left.goal = [0.399, 0.853, 0.19];
				pose.arms.left.grip = 0.32;
				break;
			case "athenaUnarmed":
				pose.head = [-3, 16, 10];
				pose.arms.right.goal = [-0.285, 0.84, 0.108];
				pose.arms.right.grip = 0.23;
				pose.arms.left.goal = [0.429, 1.155, 0.317];
				pose.arms.left.grip = 0.125;
				pose.arms.left.twist = -55;
				pose.arms.left.turn = 52;
				pose.arms.left.wrist = 14;
				break;
			case "zeus":
				pose.arms.right.goal = [-0.512, 1.682, 0.258];
				pose.arms.right.grip = 0.85;
				pose.arms.left.goal = [0.625, 1.186, 0.193];
				break;
			case "apollo":
				pose.arms.right.goal = [-0.088, 1.204, 0.431];
				pose.arms.left.goal = [0.321, 1.174, 0.316];
				pose.head = [-6, 11, 14];
				break;
			case "poseidon":
				pose.arms.right.goal = [-0.454, 1.401, 0.304];
				pose.arms.right.grip = 0.93;
				pose.arms.left.goal = [0.421, 1.157, 0.367];
				pose.head = [3, 15, -3];
				break;
			case "ares":
				pose.arms.right.goal = [-0.426, 1.033, 0.226];
				pose.arms.right.grip = 0.96;
				pose.arms.left.goal = [0.35, 1.13, 0.236];
				pose.head = [0, -9, 7];
				break;
			case "nike":
				pose.arms.right.goal = [-0.47, 1.556, 0.202];
				pose.arms.right.grip = 0.53;
				pose.arms.left.goal = [0.59, 1.375, 0.081];
				pose.head = [0, -10, 13];
				pose.legs.right.fore = 0.077;
				break;
			case "heracles":
				pose.arms.right.goal = [-0.455, 1.032, 0.134];
				pose.arms.right.grip = 0.89;
				pose.arms.left.goal = [0.256, 1.041, 0.201];
				pose.head = [1, 17, 9];
				break;
		}
		const bones = moved(rig, human.joints, stood(rig, human.joints, pose));
		const at = bent(human.at, human, bones);
		const { item, add: paint } = painted();
		const indices = Uint32Array.from([...model.parts.skin, ...model.parts.eye]);
		const normal = facing(at, indices, model.same);
		paint(light, (s) => {
			// Skip unreferenced seam vertices, which have no surface normal.
			const remap = new Uint32Array(at.length / 3);
			for (const i of new Set(indices))
				remap[i] = corner(
					s,
					[at[3 * i]!, at[3 * i + 1]!, at[3 * i + 2]!],
					[normal[3 * i]!, normal[3 * i + 1]!, normal[3 * i + 2]!],
				);
			for (const i of indices) s.index.push(remap[i]!);
		});
		clothing(paint, name);
		hair(paint, name);
		if (name === "ares") armour(paint);
		const grip = (side: string): V => {
			const v = new Vector3();
			for (const finger of ["thumb_3", "middle_2", "index_2"]) {
				const i = rig.names.indexOf(side + "_hand_" + finger);
				v.add(
					new Vector3().fromArray(human.joints, 3 * i).applyMatrix4(bones[i]!),
				);
			}
			return v.divideScalar(3).toArray();
		};
		if (name === "athena" || name === "athenaUnarmed")
			athena(paint, name === "athena", grip("right"), grip("left"));
		else attributes(name, paint, grip("right"), grip("left"));
		const size = {
			athena: 1.81,
			athenaUnarmed: 1.81,
			orator: 1.53,
			zeus: 1.73,
			poseidon: 1.39,
			ares: 1.56,
			nike: 1.66,
			apollo: 1.45,
			heracles: 1.085,
		}[name];
		// The cast foot plate stays in all three silhouettes, even when the toes simplify away.
		item.position = item.position.map(
			(v, i) => v * size + (i % 3 === 1 ? 0.06 : 0),
		);
		paint(age, (s) =>
			post(
				s,
				[0, 0, 0],
				[0, 0.06, 0],
				name === "athena" || name === "athenaUnarmed"
					? [1.66, 1.64]
					: name === "heracles"
						? [1.12, 1.11]
						: name === "poseidon"
							? [1.53, 1.51]
							: [1.13, 1.11],
				{
					sides: 32,
					bevel: 0,
				},
			),
		);
		// Extend the ferrule of each grounded attribute to the pedestal.
		if (name === "athena" || name === "poseidon" || name === "heracles") {
			const [x, , z] = grip("right");
			const px = x * size,
				pz = z * size;
			const foot = name === "heracles" ? 0.21 : 0.069;
			paint(relief, (s) =>
				post(s, [px, 0, pz], [px, 0.087, pz], [foot, foot * 0.88], {
					bevel: 0.005,
				}),
			);
		}
		finishCast(item);
		const [far] = MeshoptSimplifier.simplify(
			Uint32Array.from(item.index),
			Float32Array.from(item.position),
			3,
			4800,
			0.08,
			["Permissive", "Prune"],
		);
		return {
			sculpture: true,
			near: item,
			far: { ...item, index: Array.from(far) },
			pieces: [],
		};
	};
}
