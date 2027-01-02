/** An arm and its hand, part by part: how long, how wide and how thick each is. The bones go along. */
import { Vector3 } from "three";
import type { Model } from "./model";

const digits = ["thumb", "index", "middle", "ring", "pinky"] as const;
export const armShapings = [
	"upperLong",
	"foreLong",
	"wristWide",
	"wristThick",
	"palmLong",
	"palmWide",
	"palmThick",
	"fingerLong",
	"fingerThick",
	"fingerTaper",
	"knuckles",
	"thumbLong",
	"indexLong",
	"middleLong",
	"ringLong",
	"pinkyLong",
] as const;
type By = (name: (typeof armShapings)[number]) => number;
type Moves = (at: Vector3) => Vector3;

const part = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
	const c = part(t);
	return c * c * (3 - 2 * c);
};
/** How far along the arm the wrist is still the wrist, in metres. */
const WRIST = 0.028;
/** How near to a joint of a finger its knuckle is, as a part of the bone. */
const KNUCKLE = 0.27;

export function armFormer(model: Model) {
	const { names, of, hold } = model.bones;
	const bone = (name: string) => names.indexOf(name);
	const sides = (["left", "right"] as const).map((side) => {
		const [arm, elbow, hand] = ["arm", "elbow", "hand"].map((name) =>
			bone(`${side}_${name}`),
		) as [number, number, number];
		const fingers = digits.map((digit) =>
			[1, 2, 3, 4].map((k) => bone(`${side}_hand_${digit}_${k}`)),
		);
		const own = new Set([arm, elbow, hand, ...fingers.flat()]);
		const held = Array.from({ length: model.corners }, (_, v) => v).filter(
			(v) =>
				[0, 1, 2, 3].some((k) => hold[v * 4 + k] && own.has(of[v * 4 + k]!)),
		);
		return { arm, elbow, hand, fingers, held };
	});

	return (at: Float32Array, joints: Float32Array, by: By) => {
		if (armShapings.every((name) => !by(name))) return;
		const grow = (name: (typeof armShapings)[number], step: number) =>
			Math.exp(by(name) * step) - 1;
		for (const { arm, elbow, hand, fingers, held } of sides) {
			const was = (j: number) => new Vector3().fromArray(joints, j * 3);
			const [shoulder, bend, wrist] = [was(arm), was(elbow), was(hand)];
			const upper = bend.clone().sub(shoulder);
			const fore = wrist.clone().sub(bend);
			const lower = fore.clone().normalize();
			const ahead = was(fingers[2]![0]!).sub(wrist);
			const palm = ahead.length();
			ahead.normalize();
			const aside = was(fingers[1]![0]!).sub(was(fingers[4]![0]!));
			aside.addScaledVector(ahead, -aside.dot(ahead)).normalize();
			const through = ahead.clone().cross(aside);

			const maps = new Map<number, Moves>();
			const upperMore = upper.clone().multiplyScalar(grow("upperLong", 0.04));
			const foreMore = fore.clone().multiplyScalar(grow("foreLong", 0.04));
			const [wide, thick] = [grow("wristWide", 0.07), grow("wristThick", 0.07)];
			/** Wider and thicker about the line of the forearm, only at the wrist. */
			const cuffed = (from: Vector3) => {
				const off = from.clone().sub(wrist);
				const near = Math.exp(-((off.dot(lower) / WRIST) ** 2));
				return new Vector3()
					.addScaledVector(aside, off.dot(aside) * wide * near)
					.addScaledVector(through, off.dot(through) * thick * near);
			};
			maps.set(arm, (from) =>
				from
					.clone()
					.addScaledVector(
						upperMore,
						part(from.clone().sub(shoulder).dot(upper) / upper.lengthSq()),
					),
			);
			maps.set(elbow, (from) =>
				from
					.clone()
					.add(upperMore)
					.addScaledVector(
						foreMore,
						part(from.clone().sub(bend).dot(fore) / fore.lengthSq()),
					)
					.add(cuffed(from)),
			);
			const [longer, wider, thicker] = [
				grow("palmLong", 0.06),
				grow("palmWide", 0.06),
				grow("palmThick", 0.07),
			];
			const palmed: Moves = (from) => {
				const off = from.clone().sub(wrist);
				const far = off.dot(ahead);
				const much = smooth(far / (0.55 * palm));
				return from
					.clone()
					.add(upperMore)
					.add(foreMore)
					.add(cuffed(from))
					.addScaledVector(ahead, Math.max(0, far) * longer)
					.addScaledVector(aside, off.dot(aside) * wider * much)
					.addScaledVector(through, off.dot(through) * thicker * much);
			};
			maps.set(hand, palmed);

			const moved = new Map([
				[elbow, bend.clone().add(upperMore)],
				[hand, wrist.clone().add(upperMore).add(foreMore)],
			]);
			const [stout, taper, knuckled] = [
				grow("fingerThick", 0.07),
				by("fingerTaper") * 0.12,
				by("knuckles") * 0.045,
			];
			for (const [f, chain] of fingers.entries()) {
				const long =
					(1 + grow("fingerLong", 0.06)) *
					(1 + grow(`${digits[f]!}Long`, 0.05));
				let root = palmed(was(chain[0]!));
				moved.set(chain[0]!, root);
				for (let k = 0; k < 3; k++) {
					const from = was(chain[k]!);
					const way = was(chain[k + 1]!).sub(from);
					const own = way.length();
					way.normalize();
					const begins = root;
					const map: Moves = (corner) => {
						const off = corner.clone().sub(from);
						const far = off.dot(way);
						const t = far / own;
						const bump = [k ? 0 : 9, k < 2 ? 1 : 9].reduce(
							(sum, joint) => sum + Math.exp(-(((t - joint) / KNUCKLE) ** 2)),
							0,
						);
						const about =
							(1 + stout) *
							(1 - taper * ((k + part(t)) / 3 - 0.35)) *
							(1 + knuckled * bump);
						return begins
							.clone()
							.addScaledVector(way, far > 0 ? far * long : far)
							.add(off.addScaledVector(way, -far).multiplyScalar(about));
					};
					maps.set(chain[k]!, map);
					if (k === 2) maps.set(chain[3]!, map);
					root = begins.clone().addScaledVector(way, own * long);
					moved.set(chain[k + 1]!, root);
				}
			}
			for (const v of held) {
				const from = new Vector3().fromArray(at, v * 3);
				const to = from.clone();
				for (let k = 0; k < 4; k++) {
					const map = maps.get(of[v * 4 + k]!);
					const much = hold[v * 4 + k]! / 255;
					if (map && much) to.addScaledVector(map(from).sub(from), much);
				}
				to.toArray(at, v * 3);
			}
			for (const [j, to] of moved) to.toArray(joints, j * 3);
		}
	};
}
