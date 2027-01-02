/** Marble figures built from the local Google GNM body, posed, draped and
 * carved here. See ../people/README.md and ../../src/people/assets/GNM-LICENSE.txt. */
import { Vector3 } from "three";
import { readModel } from "../../src/people/model";
import { maker } from "../../src/people/person";
import { settled } from "../../src/people/asked";
import { rigOf, bent, moved, type Side } from "../../src/people/rig";
import { poses, stood } from "../../src/people/pose";
import { randomOf } from "../../src/algorithms/random";
import { type Clay, type P, type Ring } from "./clay";
import { steed } from "./steed";

const model = readModel(
	await Bun.file(
		new URL("../../src/people/assets/people.bin", import.meta.url),
	).bytes(),
);
const rig = rigOf(model),
	make = maker(model);
const { PI, sin, cos } = Math,
	tau = 2 * PI;
const names = [
	"ocean",
	"abundance",
	"health",
	"reins",
	"conch",
	"sheaf",
	"laurel",
] as const;
type Name = (typeof names)[number];
function poseFor(name: Name) {
	const pose = poses.left!.make();
	const { right: r, left: l } = pose.arms;
	const { right: step, left: weight } = pose.legs;
	switch (name) {
		case "ocean":
			pose.pelvis = [6, 8, -2];
			pose.chest = [-9, -17, 2];
			pose.head = [-4, -15, 14];
			r.goal = [-0.568, 1.209, 0.362];
			r.turn = 23;
			r.twist = -16;
			r.grip = 0.13;
			r.wrist = -18;
			l.goal = [0.486, 1.405, 0.282];
			l.turn = 48;
			l.grip = 0.88;
			step.fore = 0.303;
			step.up = 0.107;
			step.out = 0.121;
			step.turn = 21;
			weight.fore = -0.096;
			break;
		case "abundance":
			pose.head = [-6, 17, 14];
			pose.chest = [-3, 4, 0];
			r.goal = [-0.365, 1.183, 0.166];
			r.grip = 0.55;
			l.goal = [0.105, 0.958, 0.304];
			l.turn = 24;
			step.fore = 0.14;
			break;
		case "health":
			pose.head = [3, -23, 16];
			pose.chest = [2, -8, 3];
			r.goal = [-0.359, 1.182, 0.333];
			r.grip = 0.18;
			r.twist = -74;
			l.goal = [0.282, 1.387, 0.213];
			l.grip = 0.83;
			weight.fore = 0.138;
			step.fore = -0.077;
			break;
		case "conch":
			pose.chest = [-11, 10, -13];
			pose.head = [6, -28, -13];
			r.goal = [-0.351, 1.583, 0.286];
			r.grip = 0.67;
			l.goal = [0.613, 0.989, 0.315];
			l.grip = 0.62;
			step.up = 0.161;
			step.fore = 0.275;
			step.out = 0.093;
			weight.out = 0.141;
			break;
		case "reins":
			pose.chest = [13, -18, 17];
			pose.head = [7, -22, -1];
			r.goal = [-0.565, 1.331, 0.452];
			r.grip = 0.91;
			l.goal = [0.408, 1.693, -0.049];
			l.grip = 0.39;
			l.turn = 5;
			step.fore = 0.381;
			step.up = 0.192;
			step.out = 0.111;
			weight.out = 0.181;
			break;
		case "laurel":
			r.goal = [-0.453, 1.619, 0.181];
			r.grip = 0.68;
			l.goal = [0.107, 1.083, 0.248];
			pose.head = [2, -16, 4];
			break;
		case "sheaf":
			r.goal = [-0.226, 1.055, 0.16];
			l.goal = [0.348, 1.367, 0.194];
			l.grip = 0.74;
			pose.head = [3, 22, 0];
			break;
	}
	return pose;
}
function locks(
	{ surface, tube, oval }: Clay,
	beard: boolean,
	long: boolean,
	seed: number,
) {
	const random = randomOf(seed, 93);
	oval(0, 0.077, -0.014, 0.104, 0.068, 0.109, 0, 24);
	// Curls spiral back over the temple and under the ear in staggered ranks.
	for (let j = 0; j < 3; j++)
		for (let i = 0; i < 21; i++) {
			const a = (tau * (i + 0.39 * j)) / 21;
			const front = Math.max(0, cos(a));
			const length =
				(0.083 + random() * 0.038) * (1 - 0.76 * front ** 2) +
				(cos(a) < 0.23 && j === 0 ? (long ? 0.196 : 0.081) : 0);
			const curl = 0.011 + random() * 0.013;
			const path: Ring[] = [];
			for (let k = 0; k < 11; k++) {
				const t = k / 10,
					theta = a + 0.18 * sin(5 * t + a) + 0.12 * t;
				const u = t * 8 + i,
					l = 0.095 - 0.013 * j + curl * cos(u);
				path.push([
					l * sin(theta),
					0.081 + 0.024 * j + 0.034 * cos(a) - t * length + 0.009 * sin(u),
					1.15 * l * cos(theta) - 0.011,
					0.002 + 0.016 * sin(PI * t) ** 0.52,
				]);
			}
			tube(path, 7);
		}
	if (!beard) {
		oval(0, 0.037, -0.123, 0.081, 0.073, 0.068, -0.29, 16);
		surface(48, 6, (a, t) => [
			0.104 * sin(a),
			0.048 + 0.061 * cos(a) + t * 0.017,
			-0.011 + 0.124 * cos(a),
		]);
		return;
	}
	for (const side of [-1, 1]) {
		tube(
			[
				[side * 0.009, 0.04, 0.108, 0.004],
				[side * 0.027, 0.046, 0.107, 0.008],
				[side * 0.046, 0.045, 0.098, 0.006],
				[side * 0.056, 0.038, 0.083, 0.001],
			],
			9,
		);
	}
	for (let i = -13; i <= 13; i++) {
		const c = i / 13,
			a = 1.24 * c;
		const path: Ring[] = [];
		for (let k = 0; k < 13; k++) {
			const t = k / 12,
				u = 9 * t + 2.63 * i;
			path.push([
				0.082 * sin(a) * (1 - 0.43 * t) +
					0.009 * sin(u) +
					0.018 * sin(t * 5) * t,
				-0.076 + 0.051 * c * c - (long ? 0.138 : 0.064) * t + 0.009 * cos(u),
				0.042 + 0.075 * cos(a) + 0.049 * t + 0.011 * cos(u),
				0.002 + 0.011 * (1 - t ** 3),
			]);
		}
		tube(path, 7);
	}
	for (const s of [-1, 1])
		tube([
			[0, -0.041, 0.129, 0.005],
			[s * 0.028, -0.046, 0.134, 0.012],
			[s * 0.049, -0.065, 0.127, 0.012],
			[s * 0.062, -0.086, 0.124, 0.004],
		]);
}
function mantle(c: Clay, centre: P, long: boolean, wind: number) {
	const [x, y, z] = centre;
	const { surface, tube } = c;
	// Gather the cloth above the hip. The projecting knee draws the folds to one side.
	const wrap = (a: number, t: number): P => {
		const b = a + 0.72 * t + 0.31 * sin(a + 3 * t);
		const fold =
			0.022 * sin(13 * b) + 0.009 * cos(25 * b) + 0.018 * cos(7 * a - 5 * t);
		const f = 1 - t;
		const dx = sin(a),
			dz = cos(a);
		const hem = long ? 0.056 : y - 0.321 + 0.101 * dx + 0.063 * sin(3 * a);
		const knee = Math.max(0, cos(a + 0.56)) ** 4;
		return [
			x + dx * (0.187 + 0.082 * f + fold) + wind * 0.031 * f,
			(y + 0.142 + 0.062 * dx + 0.016 * dz) * t +
				f * (hem + 0.017 * cos(6 * a)),
			z + dz * (0.164 + 0.054 * f + fold) + knee * f * (long ? 0.088 : 0.182),
		];
	};
	surface(104, 26, wrap);
	// Rolled edge, with folds hanging down between the hip and the knot.
	for (let j = 0; j < 3; j++) {
		const row: Ring[] = [];
		for (let k = 0; k <= 42; k++) {
			const a = (tau * k) / 42;
			const hang = Math.max(0, cos(a + 0.69));
			const p = wrap(
				a,
				1 - j * 0.049 - (0.12 + 0.058 * j) * hang + 0.066 * sin(2 * a),
			);
			row.push([
				p[0] + 0.016 * sin(a),
				p[1] + 0.013 * cos(a * 2 + j * 0.3),
				p[2] + 0.023 * cos(a),
				0.008 + 0.007 * (1 + sin(a + j)),
			]);
		}
		tube(row, 8);
	}
	if (long) return;
	// Back of the cloak billows out and returns to the stone by the heel.
	surface(74, 30, (a, t) => {
		const b = sin(a),
			f = 1 - t;
		const pleat = 0.026 * cos(16 * a + 4 * t) + 0.022 * sin(7 * a - 2 * t);
		const reach = (0.246 + 0.092 * t) * sin(PI * t) ** 0.82;
		return [
			x +
				wind * (0.133 + 0.043 * f + reach * 0.71 + 0.041 * cos(9 * t)) +
				b * (0.047 + 0.079 * f + 0.104 * reach + pleat),
			0.04 + (y + 0.159 - 0.04) * t + 0.052 * b * f,
			z -
				0.061 -
				0.202 * f +
				cos(a) * (0.083 + reach * 0.26 + pleat) +
				0.069 * sin(7 * t + b),
		];
	});
}
function carve(c: Clay, name: Name) {
	const seed = 318 + names.indexOf(name) * 57;
	const king = name === "ocean";
	const man = king || name === "reins" || name === "conch";
	const human = make(
		settled({
			seed,
			bodySeed: man ? 66 : 41,
			sex: man ? 1 : -1,
			age: king ? 58 : man ? 32 : 28,
			drawn: 0,
			variety: 0.46,
			mood: {},
			body: man ? { muscle: 1.5 } : {},
		}),
	);
	const bones = moved(
		rig,
		human.joints,
		stood(rig, human.joints, poseFor(name)),
	);
	const at = bent(human.at, human, bones);
	const joint = (name: string): P => {
		const i = rig.names.indexOf(name);
		return new Vector3()
			.fromArray(human.joints, 3 * i)
			.applyMatrix4(bones[i]!)
			.toArray();
	};
	const hand = (side: Side): P => {
		const p = new Vector3();
		for (const f of ["thumb_3", "middle_2", "index_2"])
			p.add(new Vector3(...joint(side + "_hand_" + f)));
		return p.divideScalar(3).toArray();
	};
	const head = bones[rig.names.indexOf("head")]!;
	const crown = new Vector3().fromArray(human.at, 3 * model.marks.crown!);
	const lip = new Vector3().fromArray(human.at, 3 * model.marks.lip1!);
	const origin = new Vector3(crown.x, crown.y - 0.128, lip.z - 0.119);
	const hip = joint("hips");
	// Remove triangles that stay inside the marble drapery.
	const triangles: number[] = [];
	for (const group of [model.parts.skin, model.parts.eye])
		for (let i = 0; i < group.length; i += 3) {
			const a = group[i]!,
				b = group[i + 1]!,
				d = group[i + 2]!;
			const hidden = [a, b, d].every((k) => {
				const x = at[k * 3]! - hip[0],
					y = at[k * 3 + 1]!,
					z = at[k * 3 + 2]! - hip[2];
				return (
					// Only the torso and legs can be hidden: a bent arm may enter the same box.
					Math.abs(human.at[k * 3]!) < 0.171 &&
					Math.abs(x) < (man ? 0.16 : 0.265) &&
					z < 0.24 &&
					y > (man ? hip[1] - 0.121 : 0.1) &&
					y < hip[1] + (man ? 0.067 : 0.45)
				);
			});
			if (!hidden) triangles.push(a, b, d);
		}
	// A low relief across the chest and ribs catches raking light.
	if (man)
		for (let i = 0; i < at.length; i += 3) {
			const x = Math.abs(human.at[i]!),
				y = human.at[i + 1]!,
				z = human.at[i + 2]!;
			if (y < 1 || y > 1.51 || x > 0.23 || z < 0.042) continue;
			const bump = (u: number, v: number, w: number, h: number) =>
				Math.exp(-(((x - u) / w) ** 2 + ((y - v) / h) ** 2));
			const muscle =
				0.041 * bump(0.111, 1.323, 0.078, 0.069) -
				0.012 * bump(0.094, 1.254, 0.089, 0.016) +
				0.011 *
					(bump(0.047, 1.206, 0.038, 0.031) +
						bump(0.048, 1.141, 0.036, 0.028) +
						bump(0.045, 1.083, 0.029, 0.029)) -
				0.009 * bump(0.003, 1.27, 0.009, 0.169);
			at[i + 2]! += muscle * Math.min(1, (z - 0.042) / 0.064);
		}
	c.mesh(at, triangles);
	c.local(
		(x, y, z) => new Vector3(x, y, z).add(origin).applyMatrix4(head).toArray(),
		() => locks(c, man, king, seed),
	);
	mantle(c, hip, !man, name === "reins" ? -1 : 1);
	if (!man) {
		const neck = joint("neck");
		c.surface(84, 20, (a, t) => {
			const b = sin(a),
				f = cos(a);
			const folds = 0.016 * cos(15 * a + 2 * t) + 0.009 * sin(24 * a - 7 * t);
			return [
				hip[0] + (neck[0] - hip[0]) * t + b * (0.184 + folds + 0.019 * t),
				hip[1] +
					0.061 +
					(neck[1] - hip[1] - 0.082) * t -
					0.101 * f * f * t +
					0.012 * sin(3 * a),
				hip[2] +
					(neck[2] - hip[2]) * t +
					f * (0.168 + folds + 0.052 * sin(PI * t)) +
					0.027 * t,
			];
		});
		for (const s of [-1, 1]) {
			const shoulder = joint(s < 0 ? "right_arm" : "left_arm");
			for (let j = 0; j < 6; j++)
				c.tube(
					[
						[shoulder[0], shoulder[1] - 0.08, -0.112, 0.023],
						[shoulder[0] * 0.85, shoulder[1] + 0.073, 0.004, 0.061],
						[shoulder[0] * 0.71, shoulder[1] + 0.034, 0.109, 0.043],
						[
							hip[0] + s * 0.061,
							hip[1] + 0.307 + j * 0.026,
							hip[2] + 0.214,
							0.018,
						],
						[
							hip[0] - s * 0.112,
							hip[1] + 0.212 + j * 0.019,
							hip[2] + 0.152,
							0.01,
						],
					],
					8,
				);
		}
	}
	const r = hand("right"),
		l = hand("left");
	if (king || name === "health" || name === "sheaf") {
		const [x, y, z] = l;
		const tip = king ? 1.816 : 1.62;
		if (name === "sheaf")
			for (let i = -4; i <= 4; i++) {
				const a = i * 0.034;
				c.tube(
					[
						[x - 0.038 + a * 0.43, y - 0.282, z, 0.008],
						[x, y, z, 0.006],
						[x + a, y + 0.282 - 0.026 * Math.abs(i), z + 0.038 * cos(i), 0.024],
						[x + a * 1.14, y + 0.381 - 0.027 * Math.abs(i), z, 0.001],
					],
					7,
				);
			}
		c.tube(
			[
				[x - 0.16, -0.043, z - 0.116, 0.022],
				[x, y, z, 0.017],
				[x + 0.027, tip, z + 0.025, 0.02],
			],
			12,
		);
		c.oval(x + 0.027, tip, z + 0.025, 0.034, 0.052, 0.034);
		if (name === "health") {
			const serpent: Ring[] = [];
			for (let i = 0; i <= 32; i++) {
				const a = i * 0.56;
				serpent.push([
					x - 0.065 + 0.063 * sin(a),
					y - 0.811 + i * 0.024,
					z + 0.052 * cos(a),
					0.014,
				]);
			}
			c.tube(serpent, 8);
			c.oval(r[0], r[1] + 0.047, r[2], 0.114, 0.033, 0.114);
		}
	} else if (name === "abundance") {
		const [x, y, z] = r;
		c.tube(
			[
				[x + 0.134, y - 0.572, z - 0.112, 0.007],
				[x + 0.03, y - 0.441, z - 0.076, 0.051],
				[x - 0.064, y - 0.124, z - 0.032, 0.089],
				[x - 0.037, y + 0.144, z, 0.115],
				[x - 0.062, y + 0.192, z, 0.13],
			],
			18,
		);
		for (let j = 0; j < 18; j++)
			c.oval(
				x - 0.062 + 0.093 * sin(j * 2.4),
				y + 0.18 + 0.006 * j,
				z + 0.073 * cos(j * 2.4),
				0.042,
			);
	} else if (name === "conch") {
		const mouth = new Vector3().copy(lip).applyMatrix4(head);
		const end = new Vector3(...r)
			.sub(mouth)
			.normalize()
			.multiplyScalar(0.574)
			.add(mouth);
		const tip = mouth.clone().lerp(end, 0.862);
		c.tube(
			[
				[...mouth.toArray(), 0.014],
				[...r, 0.036],
				[end.x, end.y, end.z, 0.116],
				[...tip.toArray(), 0.052],
				[...mouth.clone().lerp(end, 0.61).toArray(), 0.001],
			],
			22,
		);
		for (let j = 0; j < 7; j++) {
			const a = mouth.clone().lerp(end, 0.43 + j * 0.059);
			c.oval(a.x, a.y, a.z, 0.029 + 0.011 * j, 0.031 + 0.01 * j, 0.033);
		}
	} else if (name === "reins") {
		const [x, y, z] = r;
		for (const sign of [-1, 1])
			c.tube(
				[
					[x, y, z, 0.014],
					[x - 0.093, y - 0.096, z + 0.182, 0.012],
					[x - 0.172, y - 0.174, z + 0.419 + sign * 0.048, 0.011],
					[x - 0.208, y - 0.101, z + 0.577 + sign * 0.078, 0.008],
				],
				8,
			);
	} else if (name === "laurel") {
		const ring: Ring[] = [];
		for (let j = 0; j <= 36; j++) {
			const a = (tau * j) / 36;
			const p: P = [r[0] + 0.116 * sin(a), r[1] + 0.121 - 0.126 * cos(a), r[2]];
			ring.push([...p, 0.009]);
			c.oval(...p, 0.019, 0.027, 0.012, -a);
		}
		c.tube(ring, 6);
	}
	c.surface(56, 5, (a, t) => {
		const r = t > 0.97 ? 0.001 : 0.23 + 0.052 * (1 - t) + 0.011 * sin(a * 9);
		return [0.019 + r * sin(a), -0.052 + 0.07 * t, 0.037 + r * 0.91 * cos(a)];
	});
	if (man) {
		const toe = joint("right_toe_base");
		const lift = toe[1] - 0.012;
		c.surface(34, 8, (a, t) => {
			const r =
				0.142 +
				0.019 * cos(a * 5 + 2 * t) +
				0.011 * sin(a * 7 - t * 2) +
				0.046 * (1 - t);
			return [
				toe[0] + r * sin(a),
				lift * t - 0.05 * (1 - t),
				toe[2] - 0.066 + r * 1.25 * cos(a),
			];
		});
		c.oval(toe[0], lift - 0.017, toe[2] - 0.066, 0.168, 0.048, 0.195, 0.03, 18);
	}
}
export const carvings = {
	...Object.fromEntries(
		names.map((name) => [name, (c: Clay) => carve(c, name)]),
	),
	charger: (c: Clay) => steed(c, true),
	river: (c: Clay) => steed(c, false),
};
