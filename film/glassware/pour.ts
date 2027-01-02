import { Vector3 } from "three";
import { both, placed, positive, within } from "../../src/algorithms/limits";
import { mix, smooth, unit } from "../../src/algorithms/vector";
import { glassSides } from "../../src/things/kit/glassware";
import type { glassware } from "./index";
import type { Liquid } from "./liquid";
import { flight, forward, stream } from "./stream";
import { cavity } from "./tilt";

type Vessel = ReturnType<typeof glassware>;
type Options = {
	sourceMl: number;
	targetMl?: number;
	/** Maximum tilt towards -X, in radians. */
	angle: number;
	/** Seconds to tilt, then seconds to right the source. */
	duration?: number;
	recovery?: number;
	/** Height of the lip above the receiving rim, in metres. */
	gap?: number;
	/** Where the jet crosses the plane of the receiving rim, relative to its centre (x,z). */
	offset?: readonly [number, number];
	liquid?: Liquid;
};

/** One tilt and return. Add both vessels and stream to the same upright
 * parent, with the target on the bench. Sample at any local time in seconds. */
export function pour(
	source: Vessel,
	target: Vessel,
	{
		sourceMl,
		targetMl = 0,
		angle,
		duration = 4,
		recovery = 1.3,
		gap = source.height * source.root.scale.y + 0.01,
		offset = [0, 0],
		liquid = {},
	}: Options,
) {
	if (source === target)
		throw new RangeError("pour needs two different vessels");
	within("initial source in mL", sourceMl, 0, source.capacityMl);
	within("initial target in mL", targetMl, 0, target.capacityMl);
	within("angle in radians", angle, 0, Math.PI);
	positive("duration", duration);
	positive("recovery", recovery);
	positive("gap", gap);
	both("offset", offset, -1e9, 1e9);
	const { shape, root } = source;
	const wall = cavity(shape, false);
	const lip = new Vector3().fromArray(
		shape.glass.position,
		(shape.outerVertices - glassSides / 2) * 3,
	);
	const jet = stream(liquid);
	const opening = target.shape.inner.at(-1)![0];
	const receiver = target.root;
	const high = target.height * receiver.scale.y;
	function local(x: number, z: number) {
		const c = Math.cos(receiver.rotation.y),
			s = Math.sin(receiver.rotation.y);
		return [
			(x * c - z * s) / receiver.scale.x,
			(x * s + z * c) / receiver.scale.z,
		] as const;
	}
	const project = (a: number) =>
		wall.project(
			unit([root.scale.x * Math.sin(a), root.scale.y * Math.cos(a), 0]),
		);
	const endMl = Math.min(sourceMl, project(angle).retained);
	// Find the first angle at which this charge reaches the lip.
	let lo = 0,
		hi = angle;
	if (endMl < sourceMl)
		for (let i = 0; i < 28; i++) {
			const mid = (lo + hi) / 2;
			if (project(mid).retained < sourceMl) hi = mid;
			else lo = mid;
		}
	const onset = hi;
	const start = endMl < sourceMl ? duration * 0.32 : duration;
	function tilt(t: number) {
		if (t <= start) return onset * smooth(0, start, t);
		if (t < duration) return mix(onset, angle, smooth(start, duration, t));
		return angle * (1 - smooth(duration, duration + recovery, t));
	}
	function sent(t: number) {
		if (t <= start || endMl === sourceMl) return 0;
		if (t >= duration) return sourceMl - endMl;
		return Math.max(0, sourceMl - project(tilt(t)).retained);
	}
	function draw(time: number) {
		placed("pour time", time);
		const a = tilt(time);
		const hit = Math.hypot(...local(...offset)) < opening;
		const origin = jet.mesh.position.copy(receiver.position);
		origin.x += offset[0] + forward * flight(gap);
		origin.y += high + gap;
		origin.z += offset[1];
		root.rotation.set(0, 0, a);
		root.position
			.copy(lip)
			.multiply(root.scale)
			.applyQuaternion(root.quaternion)
			.negate()
			.add(origin);
		const out = source.sealed ? 0 : sent(time);
		const left = sourceMl - out;
		source.set(left, liquid);
		const catchable = hit && !target.sealed;
		const received = (ml: number) =>
			catchable ? Math.min(targetMl + ml, target.capacityMl) : targetMl;
		// Solve when the liquid leaving at time - age meets the rising surface.
		// A miss falls to the bench, a closed stopper intercepts it at the neck.
		function travel(ml: number) {
			if (!hit) return flight(gap + high);
			if (target.sealed) return flight(gap);
			return flight(
				gap + high - receiver.scale.y * target.heightAt(received(ml)),
			);
		}
		let age = travel(0);
		if (out > 0 && catchable) {
			let low = travel(out),
				high = age;
			for (let i = 0; i < 20; i++) {
				const mid = (low + high) / 2;
				if (mid < travel(sent(time - mid))) low = mid;
				else high = mid;
			}
			age = (low + high) / 2;
		}
		const landed = Math.min(out, sent(time - age));
		const targetVolume = received(landed);
		const flightMl = out - landed;
		const dx = origin.x - target.root.position.x - forward * age;
		const dz = origin.z - target.root.position.z;
		const impact = catchable && flightMl > 0;
		target.set(
			targetVolume,
			liquid,
			impact
				? [...local(dx, dz), time, Math.min(1, landed * 2, flightMl)]
				: undefined,
		);
		jet.mesh.visible = false;
		if (flightMl > 0) {
			const { crest } = project(a);
			const entrance = new Vector3()
				.fromArray(wall.position, crest * 3)
				.sub(lip)
				.multiply(root.scale)
				.applyQuaternion(root.quaternion);
			const dt = Math.min(duration / 200, 0.008);
			jet.fill(
				time,
				entrance,
				Math.max(0, time - duration),
				Math.min(age, time - start),
				(age) => {
					const t = time - age;
					return t <= start || t >= duration
						? 0
						: Math.max(0, (sent(t + dt) - sent(t - dt)) / (2 * dt));
				},
			);
		}
		return {
			sourceMl: left,
			targetMl: targetVolume,
			flightMl,
			spilledMl: Math.max(0, landed - (targetVolume - targetMl)),
		};
	}
	return { stream: jet.mesh, draw, dispose: jet.dispose };
}
