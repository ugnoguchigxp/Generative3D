/**
 * Curiosity, that drives: its arms swing on their joints, so that all six wheels stay on whatever ground there is. It
 * faces +z, its left is at +x, and it stands on y = 0. Its state follows from the values of the moment alone.
 */
import * as T from "three";
import { rocket } from "../../src/algorithms/rocket";
import { wheelForm } from "../../src/algorithms/rocket/rover-wheel";
import {
	controlRocket,
	disposeRocket,
	drawRocket,
} from "../../src/parts/rockets/three";
import { roverWheel, type WheelState } from "./wheel";

export const sides = ["left", "right"] as const;
export const places = ["front", "middle", "rear"] as const;
export type Side = (typeof sides)[number];
export type Place = (typeof places)[number];
export type WheelName = `${Side}-${Place}`;
export const wheelNames = sides.flatMap((side) =>
	places.map((place) => `${side}-${place}` as const),
);
export type Ground = (x: number, z: number) => number;

/** Where the joints are while it stands on level ground, seen from its side: z, y. */
type P = readonly [z: number, y: number];
const PIVOT: P = [0.12, 0.81];
const JOINT: P = [-0.57, 0.63];
export const hubs = {
	front: [1.065, 0.25],
	middle: [-0.08, 0.25],
	rear: [-1.04, 0.25],
} as const satisfies Record<Place, P>;
/** How far out the arms and the middles of the wheels are. */
const ARMS = 0.82;
export const WHEELS = 1.15;
const less = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
/** Turned about the axis that points to its left: by more, what is in front goes down. */
const turned = ([z, y]: P, by: number): P => [
	z * Math.cos(by) + y * Math.sin(by),
	y * Math.cos(by) - z * Math.sin(by),
];
const [toFront, toJoint] = [less(hubs.front, PIVOT), less(JOINT, PIVOT)];
const [toMiddle, toRear] = [less(hubs.middle, JOINT), less(hubs.rear, JOINT)];
const R = wheelForm.round;

/** How high the hub of a wheel is, that rolls over what is below it. */
export function over(ground: (z: number) => number, z: number) {
	let high = -Infinity;
	for (let i = -12; i <= 12; i++) {
		const d = (i / 12) * R * 0.995;
		high = Math.max(high, ground(z + d) + Math.sqrt(R * R - d * d));
	}
	return high;
}

export type SideStand = {
	/** How far the long arm and the short one have turned, against the level. */
	rocker: number;
	bogie: number;
	/** How high the joint with the body is, and where the two arms meet. */
	pivot: number;
	joint: P;
	hubs: Record<Place, P>;
};
/** How one side stands, if its joint with the body is at z. */
export function sideOn(ground: (z: number) => number, z: number): SideStand {
	let [rocker, bogie, pivot] = [0, 0, PIVOT[1]];
	for (let i = 0; i < 7; i++) {
		const front = turned(toFront, rocker);
		const joint = turned(toJoint, rocker);
		const [middle, rear] = [turned(toMiddle, bogie), turned(toRear, bogie)];
		const at = z + joint[0];
		const [yf, ym, yr] = [
			over(ground, z + front[0]),
			over(ground, at + middle[0]),
			over(ground, at + rear[0]),
		];
		const long = toMiddle[0] - toRear[0];
		bogie = Math.asin(T.MathUtils.clamp((yr - ym) / long, -0.9, 0.9));
		const high = ym - turned(toMiddle, bogie)[1];
		rocker = Math.asin(
			T.MathUtils.clamp(
				((toFront[1] - toJoint[1]) * Math.cos(rocker) - (yf - high)) /
					(toFront[0] - toJoint[0]),
				-0.9,
				0.9,
			),
		);
		pivot = yf - turned(toFront, rocker)[1];
	}
	const joint = turned(toJoint, rocker);
	const hub = (from: P, by: number, z0: number, y0: number): P => {
		const [dz, dy] = turned(from, by);
		return [z0 + dz, y0 + dy];
	};
	return {
		rocker,
		bogie,
		pivot,
		joint: [z + joint[0], pivot + joint[1]],
		hubs: {
			front: hub(toFront, rocker, z, pivot),
			middle: hub(toMiddle, bogie, z + joint[0], pivot + joint[1]),
			rear: hub(toRear, bogie, z + joint[0], pivot + joint[1]),
		},
	};
}

export type Stand = {
	/** Where it is, and which way it faces: 0 is +z, and by more it turns to its left, +x. */
	at?: readonly [x: number, z: number];
	yaw?: number;
	ground?: Ground;
	/** Metres that all wheels have rolled, or each. */
	rolled?: number | Partial<Record<WheelName, number>>;
	/** 0 straight, 1 the four at the corners set for a turn on the spot. */
	steered?: number;
	/** The camera on the mast: to its left, and down, in radians. */
	look?: readonly [yaw: number, down: number];
	/** The arm in front stretched out, raised or lowered, its hand bent. 0 to 1 each. */
	arm?: { out?: number; down?: number; bent?: number };
};
const level: Ground = () => 0;
const about = (axis: "x" | "y" | "z", by: number) => {
	const q = new T.Quaternion().setFromAxisAngle(
		new T.Vector3(+(axis === "x"), +(axis === "y"), +(axis === "z")),
		by,
	);
	return [q.x, q.y, q.z, q.w] as const;
};

export function curiosityRover({
	wheels = {},
	pixels = 1024,
	apart = false,
}: {
	/** What each wheel has been through; without it the plain ones of the model stay. */
	wheels?: Partial<Record<WheelName, WheelState>>;
	pixels?: number;
	apart?: boolean;
} = {}) {
	const object = new T.Group();
	const model = drawRocket(rocket({ preset: "curiosity", detail: 2 }));
	object.add(model);
	const rig = controlRocket(model);
	model.traverse((it) => {
		if (it instanceof T.Mesh) it.castShadow = it.receiveShadow = true;
	});
	const node = (name: string) => model.getObjectByName(`curiosity-${name}`)!;
	const worn = {} as Record<WheelName, ReturnType<typeof roverWheel>>;
	for (const [name, state] of Object.entries(wheels) as [
		WheelName,
		WheelState,
	][]) {
		const holder = node(`wheel-${name}`);
		for (const mesh of holder.children.filter((it) => it instanceof T.Mesh))
			mesh.removeFromParent();
		worn[name] = roverWheel(state, { pixels, apart });
		holder.add(worn[name].object);
	}
	return {
		object,
		/** A part by its name in the model, without `curiosity-`: `rocker-left`, `bogie-right`, `wheel-left-front`, `head`. */
		node,
		wheels: worn,
		stand({
			at = [0, 0],
			yaw = 0,
			ground = level,
			rolled = 0,
			steered = 0,
			look = [0, 0],
			arm = {},
		}: Stand) {
			object.position.set(at[0], 0, at[1]);
			object.rotation.y = yaw;
			const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
			/** The ground under a wheel is as high as the highest that its width meets. */
			const under = (x: number) => (z: number) => {
				let high = -Infinity;
				for (const by of [-0.17, -0.085, 0, 0.085, 0.17])
					high = Math.max(
						high,
						ground(
							at[0] + (x + by) * cos + z * sin,
							at[1] - (x + by) * sin + z * cos,
						),
					);
				return high;
			};
			const stands = {
				left: sideOn(under(WHEELS), PIVOT[0]),
				right: sideOn(under(-WHEELS), PIVOT[0]),
			};
			const { left, right } = stands;
			// The bar over its back holds the body midway between both sides.
			const pitch = (left.rocker + right.rocker) / 2;
			const lean = Math.asin((left.pivot - right.pivot) / (2 * ARMS));
			const turn = new T.Quaternion()
				.setFromAxisAngle(new T.Vector3(0, 0, 1), lean)
				.multiply(
					new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), pitch),
				);
			const from = new T.Vector3(0, PIVOT[1], PIVOT[0]).applyQuaternion(turn);
			const pose: NonNullable<Parameters<typeof rig.pose>[0]> = {
				curiosity: {
					offset: [
						-from.x,
						(left.pivot + right.pivot) / 2 - from.y,
						PIVOT[0] - from.z,
					],
					rotation: [turn.x, turn.y, turn.z, turn.w],
				},
				"curiosity-head": { rotation: about("y", look[0]) },
				"curiosity-camera": { rotation: about("x", look[1]) },
				"curiosity-shoulder": arm.out ?? 0,
				"curiosity-elevation": arm.down ?? 0,
				"curiosity-turret": arm.bent ?? 0,
			};
			for (const side of sides) {
				const { rocker, bogie } = stands[side];
				pose[`curiosity-rocker-${side}`] = {
					rotation: about("x", rocker - pitch),
				};
				pose[`curiosity-bogie-${side}`] = {
					rotation: about("x", bogie - rocker),
				};
				const s = side === "left" ? 1 : -1;
				for (const place of places) {
					const name = `${side}-${place}` as const;
					const way = typeof rolled === "number" ? rolled : (rolled[name] ?? 0);
					pose[`curiosity-wheel-${name}`] = {
						rotation: about("x", (s * way) / R),
					};
					if (place === "middle") continue;
					// Each at a right angle to its way to the middle of the rover.
					const set = Math.atan2(hubs[place][0] - hubs.middle[0], 0.94);
					pose[`curiosity-steer-${name}`] = {
						rotation: about("y", -s * steered * set),
					};
				}
			}
			rig.pose(pose);
			object.updateMatrixWorld(true);
			return stands;
		},
		/** For what is less than the whole rover: a test rig of one side, or one without a mast. All of it is seen, if not said. */
		show({
			body = true,
			mast = true,
			arm = true,
			left = true,
			right = true,
		}: {
			body?: boolean;
			mast?: boolean;
			arm?: boolean;
			left?: boolean;
			right?: boolean;
		}) {
			for (const it of model.getObjectByName("curiosity")!.children)
				if (it instanceof T.Mesh) it.visible = body;
			node("head").visible = mast;
			node("elevation").visible = arm;
			node("rocker-left").visible = left;
			node("rocker-right").visible = right;
		},
		/** Where a wheel's hub is in the world. */
		hub: (name: WheelName) =>
			node(`wheel-${name}`).getWorldPosition(new T.Vector3()),
		dispose() {
			for (const it of Object.values(worn)) it.dispose();
			disposeRocket(model);
			object.removeFromParent();
		},
	};
}
export { roverWheel, type WheelState } from "./wheel";
