import { Group, Matrix4, Quaternion, Vector3, type Object3D } from "three";
import type { controlRocket } from "../../src/parts/rockets/three";
import { clamp, type V } from "../../src/algorithms/vector";
import { trajectory } from "../animation";

type Settings = NonNullable<
	Parameters<ReturnType<typeof controlRocket>["pose"]>[0]
>;
export type Course = (time: number) => {
	position?: V;
	pivot?: V;
	rotation?: Quaternion;
	parts?: Settings;
};
export type Release = {
	part: string;
	time: number;
	pivot?: V;
	push?: V;
	spin?: V;
	gravity?: V;
};

/** The same timing drives a pair of jets and a turn (radians) or translation (metres). */
export function maneuver(
	start: number,
	pulse: number,
	brake: number,
	amount: number,
) {
	if (!(
		pulse > 0 &&
		brake >= start + pulse &&
		[start, pulse, brake, amount].every(Number.isFinite)
	))
		throw new RangeError("invalid maneuver");
	const speed = amount / (brake - start);
	const at = trajectory([
		[start, 0, 0],
		[start + pulse, (speed * pulse) / 2, speed],
		...(brake > start + pulse
			? [[brake, amount - (speed * pulse) / 2, speed] as const]
			: []),
		[brake + pulse, amount, 0],
	]);
	const fire = (t: number, a: number) =>
		clamp(Math.min(t - a, a + pulse - t) / Math.min(0.055, pulse / 3));
	return {
		at,
		jet: (t: number) =>
			Math.sign(amount) * (fire(t, start) - fire(t, brake)) || 0,
	};
}

export function frameOf(node: Object3D, root: Object3D) {
	const m = new Matrix4();
	for (let p: Object3D | null = node; p !== root; p = p.parent) {
		if (!p) throw new RangeError("part outside flight");
		m.premultiply(p.matrix);
	}
	return m;
}

function rate(q: Quaternion) {
	if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
	const v = new Vector3(q.x, q.y, q.z);
	return v.normalize().multiplyScalar(q.angleTo(new Quaternion()));
}

/** Compute release data once before the first frame. All vectors are in the flight's frame except the part-local pivot. */
export function motion(
	model: Object3D,
	course: Course,
	releases: readonly Release[],
	rig: ReturnType<typeof controlRocket>,
) {
	const root = new Group(),
		vehicle = new Group();

	const nodes = new Map(
		rig.names.map((name) => [name, model.getObjectByName(name)!]),
	);
	function find(name: string) {
		const node = nodes.get(name);
		if (!node) throw new RangeError("missing rocket part " + name);
		return node;
	}
	root.add(vehicle);
	vehicle.add(model);
	// Evaluate parents before children, even when a fairing left before its stage.
	const drifting = new Map<Object3D, (t: number) => void>();
	let updates: ((t: number) => void)[] = [];
	function draw(t: number) {
		if (!Number.isFinite(t)) throw new RangeError("finite time required");
		const pose = course(t);
		vehicle.quaternion.copy(pose.rotation ?? new Quaternion()).normalize();
		vehicle.position
			.fromArray(pose.position ?? [0, 0, 0])
			.sub(
				new Vector3(...(pose.pivot ?? [0, 0, 0])).applyQuaternion(
					vehicle.quaternion,
				),
			);
		rig.pose(pose.parts);
		for (const update of updates) update(t);
	}
	for (const release of [...releases].sort((a, b) => a.time - b.time)) {
		const { time, part } = release,
			node = find(part),
			pivot = new Vector3(...(release.pivot ?? [0, 0, 0]));
		if (drifting.has(node)) throw new RangeError("duplicate release " + part);
		const step = 0.0001;
		function sample(t: number) {
			draw(t);
			const m = frameOf(node, root);
			return {
				p: pivot.clone().applyMatrix4(m),
				q: new Quaternion().setFromRotationMatrix(m),
			};
		}
		const before = sample(time - step),
			initial = sample(time);
		const velocity = initial.p
			.clone()
			.sub(before.p)
			.divideScalar(step)
			.add(new Vector3(...(release.push ?? [0, 0, 0])));
		const spin = rate(initial.q.clone().multiply(before.q.invert()))
			.divideScalar(step)
			.add(new Vector3(...(release.spin ?? [0, 0, 0])));
		const speed = spin.length(),
			axis = spin.normalize(),
			gravity = new Vector3(...(release.gravity ?? [0, 0, 0]));
		drifting.set(node, (t) => {
			const dt = t - time;
			if (dt < 0) return;
			const q = new Quaternion()
				.setFromAxisAngle(axis, dt * speed)
				.multiply(initial.q);
			const p = initial.p
				.clone()
				.addScaledVector(velocity, dt)
				.addScaledVector(gravity, 0.5 * dt * dt)
				.sub(pivot.clone().applyQuaternion(q));
			const local = frameOf(node.parent!, root)
				.invert()
				.multiply(new Matrix4().compose(p, q, new Vector3(1, 1, 1)));
			local.decompose(node.position, node.quaternion, new Vector3());
			node.updateWorldMatrix(false, true);
		});
		updates = [];
		for (const part of nodes.values()) {
			const apply = drifting.get(part);
			if (apply) updates.push(apply);
		}
	}
	return {
		root,
		find,
		draw,
		at(name: string, t: number) {
			draw(t);
			return frameOf(find(name), root);
		},
		restore() {
			rig.pose();
			vehicle.remove(model);
			root.removeFromParent();
		},
	};
}
