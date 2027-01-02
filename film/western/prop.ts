/** A single rigid stage prop follows the fitted holster, the hand and a brief theatrical flourish. */
import { Matrix4, Quaternion, Vector3, type Object3D } from "three";
import { castOf } from "../../src/acting";
import { dresser, type Model } from "../../src/people";
import { holsterFit, westernProp } from "../../src/people/holster";
import { overBody } from "../../src/people/over-body";
import { smooth } from "../../src/algorithms/vector";
import { onStage, heldOf } from "../../src/props/made";
import { drawnBy } from "../../src/props/made-drawn";
import { pistol } from "../../src/things/pistol";
import { handOf, place } from "../arm/place";
import { shapes, type Shape } from "../arm/shapes";
import type { westernMotion } from "./motion";

const asDrawn = onStage(pistol, { hand: "one", away: true });
const right = "right" as const;
const plane = new Vector3(0, 1, 0);
const horizontal = new Vector3(1, 0, 0);
const unit = new Vector3(1, 1, 1);
const aroundGrip: Shape = {
	...shapes.rim,
	middle: [44, 54, 24, 0],
	ring: [47, 57, 24, 1],
	pinky: [50, 57, 24, 2],
};
const loose: Shape = {
	...shapes.cup,
	index: [33, 66, 32, -4],
	middle: [26, 36, 14, 2],
	ring: [34, 44, 19, 2],
	pinky: [40, 50, 22, 4],
};

/** The costumer gives the same socket to the filled holster and the separately drawn prop. */
export function westernSocket(
	model: Model,
	asked: Readonly<Record<string, unknown>>,
) {
	const { rig, dress } = dresser(model);
	const { made, clothes } = dress(castOf(asked));
	const belt = clothes.findIndex(({ name }) => name === "holster");
	if (belt < 0) throw new RangeError("演者に腰ホルスターが必要です");
	const held = heldOf(asDrawn, westernProp);
	const original = holsterFit(overBody(rig, made, clothes.slice(0, belt))).prop(
		held.thing.uses!.aim!.at,
	);
	const hips = new Vector3().fromArray(
		made.joints,
		3 * rig.names.indexOf("hips"),
	);
	return new Matrix4()
		.makeTranslation(...hips.negate().toArray())
		.multiply(original)
		.multiply(new Matrix4().makeTranslation(0, held.middle, 0));
}

function propFacing(back: Vector3) {
	back.normalize();
	const face = new Vector3(-1, 0, 0.2);
	const side = face.clone().cross(back).normalize();
	return new Quaternion().setFromRotationMatrix(
		new Matrix4().makeBasis(side, back.clone().cross(side), back),
	);
}
const lowered = propFacing(new Vector3(0.16, 0.48, -0.86));
const silhouette = propFacing(new Vector3(0.17, -0.05, -1));
const displayed = propFacing(new Vector3(0.04, -0.55, -0.83));
const aboveSocket = 0.198;

export function westernHandProp(
	model: Model,
	asked: Readonly<Record<string, unknown>>,
	actor: Object3D,
) {
	const socket = westernSocket(model, asked);
	const hips = actor.getObjectByName("hips");
	if (!hips) throw new RangeError("腰の関節がありません");
	const prop = drawnBy(asDrawn)({ ...westernProp, stuff: "steel" });
	const hand = actor.getObjectByName("right_hand")!;
	const index = actor.getObjectByName("right_hand_index_2")!;
	const palmMark = handOf(actor, right).palm;
	const grip = prop.grips.right!;
	const withHand = new Vector3(...grip.palm);
	const into = new Vector3(...grip.into);
	const along = new Vector3(...grip.along!);

	return {
		...prop,
		set({
			reach,
			release,
			lifted,
			stowing,
			align,
			flight,
			arc,
			show,
			roll,
			rollGrip,
			drawPose,
			accent,
			wrist,
			contact,
		}: ReturnType<typeof westernMotion>) {
			actor.updateWorldMatrix(true, true);
			const seated = hips.matrixWorld.clone().multiply(socket);
			const from = new Quaternion().setFromRotationMatrix(seated);
			const body = actor.getWorldQuaternion(new Quaternion());
			const open = lifted + stowing;
			const aside = smooth(0.18, 1, open);
			const low = aside * (1 - show) * (1 - drawPose);
			const pose = lowered
				.clone()
				.slerp(displayed, show)
				.slerp(silhouette, drawPose);
			const turn = from.clone().slerp(body.clone().multiply(pose), aside);
			turn.multiply(new Quaternion().setFromAxisAngle(plane, 0.34 * wrist));
			turn.premultiply(
				new Quaternion().setFromAxisAngle(horizontal, -0.08 * accent),
			);
			const home = withHand.clone().applyMatrix4(seated);
			const palm = home.clone();
			palm.add(
				new Vector3(
					-0.29 * aside + 0.095 * drawPose - 0.12 * show,
					0.2 * open +
						0.075 * drawPose +
						0.018 * accent +
						0.13 * show -
						0.1 * low +
						0.046 * arc,
					0.31 * aside +
						0.073 * drawPose -
						0.026 * accent -
						0.08 * show -
						0.05 * low +
						0.08 * arc,
				).applyQuaternion(body),
			);
			palm.y += 0.14 * Math.sin(Math.PI * open) + 0.042 * wrist;
			const socketAxis = new Vector3(0, 0, 1).applyQuaternion(from);
			const out = plane.clone().applyQuaternion(from);
			const toMouth = flight === null ? 0 : 1 - smooth(0, 0.44, flight);
			const height =
				flight === null
					? aboveSocket * (1 - smooth(0.58, 1, stowing))
					: 0.245 * (1 - flight * (0.15 + 0.85 * flight)) +
						0.012 * Math.sin(Math.PI * flight);
			palm.lerp(
				home
					.clone()
					.addScaledVector(socketAxis, height)
					.addScaledVector(out, 0.076 * toMouth),
				align,
			);
			turn.slerp(
				from
					.clone()
					.multiply(new Quaternion().setFromAxisAngle(plane, 0.19 * toMouth)),
				align,
			);
			const held = palm.clone();
			// The fingers release first. The wrist continues past the mouth of
			// the holster while the prop falls, then the elbow relaxes.
			const free = flight === null ? release : smooth(0, 0.73, flight);
			const room = Math.max(1 - reach, free);
			const follow = flight === null ? 0 : 1 - (1 - flight) ** 2;
			if (flight !== null) {
				palm.addScaledVector(socketAxis, 0.245 - height);
				palm.addScaledVector(out, 0.076 * (1 - toMouth));
			}
			palm.add(
				new Vector3(
					-0.048 * room - 0.073 * follow,
					0.029 * (1 - reach) - 0.124 * follow,
					-0.09 * follow,
				).applyQuaternion(body),
			);
			const { miss } = place(actor, {
				side: right,
				at: palm,
				by: "palm",
				palm: into
					.clone()
					.applyQuaternion(turn)
					.lerp(new Vector3(0.86, 0, 0.51).applyQuaternion(body), free),
				fingers: along
					.clone()
					.applyQuaternion(turn)
					.lerp(
						new Vector3(0.025, -1, -0.1).normalize().applyQuaternion(body),
						free,
					),
				shape: [
					aroundGrip,
					room > rollGrip ? "rest" : loose,
					Math.max(room, rollGrip),
				],
				power: reach * (1 - release) * (1 - 0.17 * free),
			});

			// Let the pivot migrate to the curled finger during the turn and
			// close back onto the grip on the catch.
			const pivot = withHand
				.clone()
				.lerp(new Vector3(-0.012, 0, 0.049), rollGrip);
			held.lerp(hand.localToWorld(palmMark.clone()), aside * (1 - align));
			held.lerp(
				index
					.getWorldPosition(new Vector3())
					.addScaledVector(plane.clone().applyQuaternion(turn), -0.01),
				rollGrip,
			);
			const spun = turn
				.clone()
				.multiply(
					new Quaternion().setFromAxisAngle(plane, -2 * Math.PI * (roll % 1)),
				);
			const centre = held.sub(pivot.applyQuaternion(spun));
			// Once seated, inherit the exact costume transform even when the
			// actor turns. Avoid decomposing and recomposing that matrix.
			if (lifted === 0) {
				prop.object.matrix.copy(seated);
				centre.setFromMatrixPosition(seated);
				spun.copy(from);
			} else prop.object.matrix.compose(centre, spun, unit);
			prop.object.matrixWorldNeedsUpdate = true;
			const fromSocket = centre
				.clone()
				.sub(new Vector3().setFromMatrixPosition(seated));
			const alongSocket = fromSocket.dot(socketAxis);
			return {
				miss,
				phase: { lifted, roll, rollGrip, contact, stowing, flight },
				handGap: withHand
					.clone()
					.applyQuaternion(spun)
					.add(centre)
					.distanceTo(hand.localToWorld(palmMark.clone())),
				socket: {
					along: alongSocket,
					across: fromSocket.addScaledVector(socketAxis, -alongSocket).length(),
					angle: spun.equals(from) ? 0 : spun.angleTo(from),
				},
				light: new Vector3(...prop.uses!.aim!.at)
					.applyMatrix4(prop.object.matrix)
					.toArray(),
				position: prop.object.matrix.elements.slice(12, 15),
			};
		},
	};
}
