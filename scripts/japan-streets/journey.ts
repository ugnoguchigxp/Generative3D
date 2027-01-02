import { lanePoint } from "../../src/algorithms/edo";
import {
	current,
	edoBlock,
	half,
	onFoot,
	span,
	stroll,
	type Course,
	type Edition,
	type Step,
} from "../../src/algorithms/japan-streets";
import { counted, within } from "../../src/algorithms/limits";

export type Walk = Step & {
	seed: number;
	block: string;
	yaw: number;
	pitch: number;
	trip: number;
	direction: 1 | -1;
	course: Course;
	// The index of the next waypoint, or a return from free walking in a lane.
	next: number | "centre" | "out" | null;
};

export function departure(seed = 7): Walk {
	return {
		seed,
		block: "0",
		x: -19,
		z: -0.95,
		yaw: 0.205,
		pitch: 0.11,
		trip: 7,
		direction: 1,
		course: "mixed",
		next: null,
	};
}

export function districtNumber(value: unknown) {
	if (typeof value !== "string" || !/^(?:0|-?[1-9]\d*)$/.test(value))
		throw new RangeError("地区番号");
	return BigInt(value);
}

/** A single block's numerical plan and path suffice even after a very long journey. */
export class Journey {
	plan;
	path;
	constructor(
		public state: Walk,
		readonly edition: Edition = current,
	) {
		const s = state;
		counted("trip", s.trip, 0, 0xffffffff);
		if (
			!["mixed", "shops", "wells"].includes(s.course) ||
			(s.direction !== 1 && s.direction !== -1)
		)
			throw new RangeError("道順");
		const i = districtNumber(s.block);
		this.plan = edoBlock(i, s.seed, edition);
		this.path = stroll(this.plan, i, s.course, s.trip, s.direction);
		within("yaw", s.yaw, -Math.PI, Math.PI);
		within("pitch", s.pitch, -1.5, 1.5);
		if (!onFoot(this.plan, s.x, s.z)) throw new RangeError("足場");
		if (s.next !== null && s.next !== "centre" && s.next !== "out") {
			counted("next", s.next, 1, this.path.length - 1);
			// The vertical legs in a lane must run through its own gate.
			const lane = this.path.length === 5 && (s.next === 2 || s.next === 3);
			if (lane) {
				const end = this.path[2]!;
				if (
					Math.abs(s.x - end.x) > 0.0001 ||
					s.z * end.z < 0 ||
					Math.abs(s.z) > Math.abs(end.z)
				)
					throw new RangeError("路地");
			} else if (Math.abs(s.z) > this.plan.values.road / 2 - 1.46)
				throw new RangeError("表通り");
		}
		if (s.next === "out" && Math.abs(s.x - this.gate()) > 0.0001)
			throw new RangeError("木戸");
	}
	private gate() {
		const s = this.state;
		const gates = this.plan.lots
			.filter((l) => l.face * s.z < 0)
			.map((l) => lanePoint(l, 0)[0]);
		return (
			gates.sort((a, b) => Math.abs(a - s.x) - Math.abs(b - s.x))[0] ?? s.x
		);
	}
	private beyond() {
		const s = this.state;
		const next = this.path.findIndex(
			(p, i) => i > 0 && (p.x - s.x) * s.direction > 0,
		);
		return next < 0 ? this.path.length - 1 : next;
	}
	/** Rejoin the through road even from a well or the last door of a tenement. */
	start() {
		const s = this.state;
		this.path = stroll(
			this.plan,
			BigInt(s.block),
			s.course,
			s.trip,
			s.direction,
		);
		s.next =
			Math.abs(s.z) > this.plan.values.road / 2 - 1.46
				? "centre"
				: this.beyond();
	}
	private cross(dir: 1 | -1) {
		const s = this.state;
		const index = BigInt(s.block) + BigInt(dir);
		s.block = String(index);
		s.x -= dir * span;
		this.plan = edoBlock(index, s.seed, this.edition);
		this.path = stroll(this.plan, index, s.course, s.trip, s.direction);
	}
	/** The torii spans the lane. The bell and the plaster gable stand beside it. */
	sight() {
		const lot = this.plan.lots.find((l) => l.landmark);
		if (!lot) return;
		const { gate, wide, lane, landmark } = lot;
		const across =
			((gate > 0 ? -1 : 1) * (wide / 2 + Math.abs(gate) + lane / 2)) / 2;
		const [x, , z] =
			landmark === "shrine"
				? lanePoint(lot, -0.135)
				: lanePoint(lot, landmark === "watch" ? -1.91 : -0.43, across);
		const y = landmark === "watch" ? 6.6 : landmark === "kura" ? 3.3 : 2.3;
		const dx = x - this.state.x,
			dz = z - this.state.z;
		return {
			ahead: dx * this.state.direction,
			yaw: Math.atan2(-dz, dx),
			pitch: Math.atan2(y - 1.58, Math.hypot(dx, dz)),
		};
	}
	/** Subdivide even a large wheel movement so it cannot tunnel through a shop. */
	move(dx: number, dz: number) {
		const s = this.state;
		s.next = null;
		const n = Math.ceil(Math.hypot(dx, dz) / 0.1);
		for (let k = 0; k < n; k++) {
			const nx = s.x + dx / n;
			if (
				Math.abs(nx) > half &&
				Math.abs(s.z) <= this.plan.values.road / 2 - 1.46
			) {
				s.x = nx;
				this.cross(nx > 0 ? 1 : -1);
			} else if (onFoot(this.plan, nx, s.z)) s.x = nx;
			if (onFoot(this.plan, s.x, s.z + dz / n)) s.z += dz / n;
		}
	}
	/** Walk at most this many metres. Turn in place at the end of a blind alley. */
	advance(metres: number) {
		const s = this.state;
		while (metres > 0 && s.next !== null) {
			const p =
				s.next === "centre"
					? { x: this.gate(), z: s.z }
					: s.next === "out"
						? { x: s.x, z: 0 }
						: this.path[s.next]!;
			const dx = p.x - s.x,
				dz = p.z - s.z;
			const d = Math.hypot(dx, dz);
			if (d < 1e-7) {
				s.x = p.x;
				s.z = p.z;
				if (s.next === "centre") s.next = "out";
				else if (s.next === "out") s.next = this.beyond();
				else if (s.next === this.path.length - 1) {
					this.cross(s.direction);
					s.next = 1;
				} else s.next++;
				continue;
			}
			// Both wells stand on the left as we approach. Look past the bucket
			// rather than at the blank wall when turning back towards the gate.
			const atWell =
				this.path.length === 5 && s.next === 3 && Math.abs(s.z) > 14;
			let bearing = Math.atan2(-dz, dx),
				pitch = atWell ? -0.19 : 0.045;
			// Glance up on approach, then face the road again before passing.
			// Never steer the route or a turn inside a lane with the camera.
			const look =
				dx * s.direction > 0 && typeof s.next === "number"
					? this.sight()
					: undefined;
			if (look && look.ahead > 0 && look.ahead < 17) {
				const t = Math.min(
					1,
					(17 - look.ahead) / 8,
					look.ahead / 5,
					(half - Math.abs(s.x)) / 4,
				);
				const weight = t * t * (3 - 2 * t);
				bearing += wrap(look.yaw - bearing) * weight;
				pitch += (Math.min(look.pitch, 0.46) - pitch) * weight;
			}
			const delta = bearing - s.yaw;
			const angle = atWell && Math.cos(delta) < -0.9999 ? Math.PI : wrap(delta);
			const turn = Math.min(Math.abs(angle), metres * 1.65);
			s.yaw = wrap(s.yaw + Math.sign(angle) * turn);
			s.pitch += (pitch - s.pitch) * Math.min(1, metres * 1.8);
			if (Math.abs(angle) > 0.45) {
				metres -= turn / 1.65;
				continue;
			}
			const amount = Math.min(metres, d);
			// Use the shared endpoint exactly. An interpolated 30.000000000000004
			// is outside this block before we have had the chance to cross it.
			const x = amount === d ? p.x : s.x + (dx * amount) / d,
				z = amount === d ? p.z : s.z + (dz * amount) / d;
			if (!onFoot(this.plan, x, z)) throw new RangeError("通れない道です");
			s.x = x;
			s.z = z;
			metres -= amount;
		}
	}
}
export const wrap = (angle: number) =>
	Math.atan2(Math.sin(angle), Math.cos(angle));
