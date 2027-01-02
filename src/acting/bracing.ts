/** Somebody has hold of a rope or a shaft that pulls at them (`hold-on` in ../../../src/play/gestures.ts): both hands round it, their feet apart, their weight behind these. */
import { Vector3 } from "three";
import type { Shaft } from "../player";
import { arm, closed, laid } from "./arms";
import type { Built } from "./built";
import { type Feet, setApart } from "./footwork";
import { type Side, sides } from "../people";
import { palmAt, sideOf } from "./poses";
import { about, all, type Bones, clamp, eased, X, Y, Z } from "./turns";

const other = (side: Side): Side => (side === "left" ? "right" : "left");
/** How far they are drawn on and draw it back again: -1 to 1. */
const tug = (since: number) => Math.sin(2 * Math.PI * 0.7 * since);
type Way = readonly [number, number, number];

/** Degrees that what they hold goes to the side of the hand ahead, from the way to the thing; and how far round it may be from them. */
const ASIDE = 25;
const ROUND = [-20, 70] as const;
/** Degrees that it is from the way their breast looks, which they turn for that: it goes by before them, and not through them. */
const ACROSS = 75;
const MOST = 60;
/** Degrees from the way that their feet look to where what they hold goes, to the side of the hand ahead; and that their breast turns to the other side. */
function turned(ahead: Side, to: Vector3 | undefined) {
	const at = to ? Math.atan2(sideOf(ahead) * to.x, to.z) : 0;
	const round = clamp(ASIDE + (at * 180) / Math.PI, ...ROUND);
	return { round, back: Math.min(MOST, ACROSS - round) };
}
const degrees = Math.PI / 180;

/** Of an arm's length: where the hand behind is, from its shoulder: outwards, up, ahead, as their breast is turned; how far the other is from it, and how much it rises to that. */
const REAR: Way = [-0.45, -0.62, 0.65];
const [APART, RISE] = [0.28, 0.15];

/** Joint angles around a 38 mm haft. Leave room for the pads at the
 * knuckles, with the thumb opposing the curled fingers. */
const grip = {
	thumb: [30, -26, -35],
	index: [54, 47, 47],
	middle: [54, 53, 41],
	ring: [38, 50, 48],
	pinky: [24, 38, 42],
};

/** The leading palm bears the shaft from below and the other closes over it.
 * Slide along its axis as it is pulled through the hands, keeping clear of the end cap. */
function onShaft(
	bones: Bones,
	built: Built,
	ahead: Side,
	much: number,
	since: number,
	shaft: Shaft,
) {
	const { head, butt, diameter } = shaft;
	const line = head.clone().sub(butt);
	const length = line.length();
	line.normalize();
	if (length < 0.16 || Math.abs(line.y) > 0.999) return;
	const across = new Vector3().crossVectors(Y, line).normalize();
	const half = Math.min(built.arm * 0.34, length / 2 - 0.08);
	const centre = clamp(
		bones.at("hips").sub(butt).dot(line) + 0.018 * tug(since),
		half + 0.08,
		length - half - 0.08,
	);
	const closing = eased(much, 0.52, 1);
	for (const { side, g } of sides) {
		const hand = built.hands[side];
		// The palm and fingers grow together. A smaller hand needs a
		// shallower wrap and the shaft closer to the heel of the palm.
		const scale = clamp(hand.palm.dot(hand.fingers) / 0.062, 0.65, 1.4);
		const radius = diameter / 2;
		const wrap = closed(diameter / scale) / closed(0.038);
		const first = side === ahead;
		const small = first ? 0 : 1 - eased(scale, 0.82, 0.96);
		const curl = closing * Math.pow(wrap, 0.68) * (1 + 0.014 * small);
		const palm = butt
			.clone()
			.addScaledVector(line, centre + (first ? half : -half));
		// As the knees give, roll the wrists around the shaft with the forearms.
		const drop = (bones.at(`${side}_arm`).y - palm.y) / built.arm;
		const angle = clamp((first ? 16 : 13) - 64 * drop, -32, 54);
		const along = across.clone().applyAxisAngle(line, angle * degrees);
		const into = new Vector3()
			.crossVectors(line, along)
			.multiplyScalar(first ? 1 : -1);
		// Leave space for the pad at the base of the thumb.
		const open = 1 - eased(much, 0.54, 1);
		const clear = (first ? 0.045 : 0.084) * open;
		// With short fingers the pads barely reach over the shaft.
		// Seat it slightly deeper once the upper hand closes.
		const seat = 0.00048 * small * closing;
		palm
			.addScaledVector(into, -radius - 0.005 * scale - clear + seat)
			.addScaledVector(along, -0.0135 * scale - 0.051 * open);
		const place = (protract: number) =>
			arm(
				bones,
				built,
				side,
				{ palm, into, along },
				{
					along,
					firm: 1,
					aside: 45,
					protract,
					low: 0.55,
					curl: 0,
					spread: 0,
					frame: bones.turn("spine_3"),
				},
			);
		// Let the shoulder follow a sliding grip before the elbow locks.
		const reach = place(0);
		const forward = 18 * eased(reach.far, 0.91, 1.04);
		const { turns } = forward ? place(forward) : reach;
		for (const [finger, joints] of Object.entries(grip))
			for (const [i, bend] of joints.entries()) {
				const turn = about(
					hand.across,
					bend * (finger === "thumb" ? closing : curl),
				);
				// Oppose the thumb at its base so its pad meets the other fingers.
				if (finger === "thumb" && i === 0)
					turn
						.multiply(about(hand.fingers, -27 * g * closing))
						.multiply(about(hand.faces, 30 * g * closing));
				turns.set(`${side}_hand_${finger}_${i + 1}`, turn);
			}
		laid(bones, turns, eased(much, 0, 0.82));
	}
}

/** Two fists round what goes past them and off before them. */
export function pulled(
	bones: Bones,
	built: Built,
	ahead: Side,
	much: number,
	since: number,
	to?: Vector3,
	shaft?: Shaft,
) {
	if (shaft) return onShaft(bones, built, ahead, much, since, shaft);
	const g = sideOf(ahead);
	const { round, back } = turned(ahead, to);
	const line = new Vector3(
		g * Math.sin(round * degrees),
		RISE,
		Math.cos(round * degrees),
	).normalize();
	const frame = about(Y, -g * back);
	const [out, up, far] = REAR;
	const rear = bones
		.at(`${other(ahead)}_arm`)
		.addScaledVector(
			new Vector3(-g * out, up, far).applyQuaternion(frame),
			built.arm,
		)
		.addScaledVector(line, 0.012 * tug(since));
	const lead = rear.clone().addScaledVector(line, APART * built.arm);
	for (const { side, g: own } of sides) {
		const way = (it: Way): [number, number, number] => {
			const { x, y, z } = new Vector3(
				own * it[0],
				it[1],
				it[2],
			).applyQuaternion(frame);
			return [own * x, y, z];
		};
		const first = side === ahead;
		laid(
			bones,
			palmAt(bones, built, side, first ? lead : rear, {
				into: way([-1, 0, first ? -0.4 : 0.4]),
				along: way(first ? [-0.1, -0.86, 0.5] : [-0.2, -0.7, 0.7]),
				aside: 60,
				curl: 3.4,
				low: first ? 0.3 : 0.4,
				frame,
			}).turns,
			much,
		);
	}
}

/** Their weight goes behind their feet, away from what pulls, and their knees give. */
export function braces(
	bones: Bones,
	{ leg, arm }: Built,
	ahead: Side,
	much: number,
	stands: number,
	since: number,
	to?: Vector3,
	shaft?: Shaft,
) {
	const g = sideOf(ahead);
	const { round, back } = turned(ahead, to);
	const goes = much * stands * (1 + 0.12 * tug(since));
	bones.hips.x -= g * 0.13 * leg * goes * Math.sin(round * degrees);
	bones.hips.z -= 0.13 * leg * goes * Math.cos(round * degrees);
	bones.hips.y -= 0.075 * leg * much * stands;
	if (shaft) {
		// Bend the knees a little further when the shaft is low for this body.
		const line = shaft.head.clone().sub(shaft.butt).normalize();
		// Put weight over the rear heel until the grip gives way. Keep
		// both soles planted and let the legs take the load before the back.
		const load = stands * eased(much, 0, 1);
		bones.hips.x -= 0.039 * g * leg * load;
		bones.hips.z -= 0.027 * leg * load;
		bones.hips.y -= 0.022 * leg * load;
		const at = bones.at("hips").sub(shaft.butt).dot(line);
		const height = shaft.butt.y + line.y * at;
		const drop = bones.at(`${ahead}_arm`).y - height;
		bones.hips.y -= much * clamp(drop - 0.76 * arm, 0, 0.17 * leg);
	}
	bones.add("hips", about(Y, -g * 0.4 * back * much));
	const across = (round + back) * degrees;
	for (const name of ["spine_1", "spine_2", "spine_3"])
		bones.add(
			name,
			all(
				about(Y, -g * 0.2 * back * much),
				about(Z, 4 * g * goes * Math.sin(across)),
				about(X, -4 * goes * Math.cos(across)),
			),
		);
	return { deep: 0, open: 6 * much * stands, pitch: 0 };
}
/** The foot under the hand that is ahead goes before them. */
export const bracedFeet = (
	feet: Feet,
	built: Built,
	ahead: Side,
	much: number,
	ground: Parameters<typeof setApart>[4],
) =>
	setApart(
		feet,
		built,
		{
			[ahead]: { out: 0.02, ahead: 0.2 },
			[other(ahead)]: { out: 0.05, ahead: -0.16, round: 35 },
		} as Parameters<typeof setApart>[2],
		{ left: much, right: much },
		ground,
	);
