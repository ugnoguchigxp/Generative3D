import { smooth } from "../../src/algorithms/vector";
import type { Duel, Formation } from "./drill";

type Side = Formation["era"];
export type Move =
	"slash" | "jab" | "block" | "checked" | "knees" | "twist" | "run" | "guard";
export type Place = {
	x: number;
	z: number;
	yaw: number;
	move: Move;
	second: number;
	down: number;
	distance: number;
	entry?: boolean;
	enemy?: number;
};
export function exchange(duel: Duel, target?: { x: number; z: number }) {
	const {
		at: [cx, cz],
		angle,
		blows,
		defeat,
		pass,
	} = duel;
	const [first] = blows[0]!,
		[last, winner] = blows.at(-1)!;
	const slope = (angle * Math.PI) / 180;
	const step = (t: number) => Math.min(1, Math.max(0, t));
	// Sidestep around the common centre between blows. Freeze the fallen man's frame.
	function at(side: Side, time: number, following = false): Place {
		const facing = side === "roman" ? -1 : 1;
		const lost = defeat && winner !== side;
		const t = lost
			? Math.min(time, last + 0.11)
			: defeat
				? Math.min(time, last + 0.65)
				: time;
		const down = lost ? Math.max(0, time - last) : 0;
		const d = t - first;
		const advance = step((t - first + 1.15) / 1.08);
		const pivot =
			slope * advance +
			0.22 * Math.sin((t - first) * 2.05) * smooth(0, 0.56, d);
		const angle = (facing * Math.PI) / 2 - pivot;
		// The reinforcement comes from its own file, cutting diagonally round the duellists.
		if (following) {
			const elapsed = time - pass!;
			const until = duel.into?.[2];
			const hit = until === undefined ? Infinity : until - time;
			const stop = target ? (target.x - cx) * facing - 1.4 : 3.59 - cx * facing;
			const start = -2.98 - cx * facing;
			const speed =
				until !== undefined && target ? stop / (until - pass!) : 2.97;
			const along = elapsed * speed;
			const travel = Math.min(
				Math.max(along, start + Math.min(0, (time - first) * 2.4)),
				stop,
			);
			const offset =
				1.14 +
				0.23 * smooth(-1.33, -0.38, elapsed) -
				0.33 * smooth(0.26, 1.54, elapsed);
			const running = travel < stop && (along >= start || time < first);
			const crossing = cz + facing * offset;
			const close = target ? smooth(0, stop, travel) : 0;
			return {
				x: cx + facing * travel,
				z: crossing + ((target?.z ?? crossing) - crossing) * close,
				yaw:
					(facing * Math.PI) / 2 +
					(running ? 0.24 * Math.sin(elapsed * 2.75) * (1 - close) : 0),
				entry: hit < 0.56 && hit > -0.62,
				move: hit < 0.56 && hit > -0.62 ? "slash" : running ? "run" : "guard",
				distance: travel,
				second: until === undefined ? 0 : -hit,
				down: 0,
			};
		}
		let push = 0;
		for (const [when, attacker] of blows)
			push +=
				(attacker === "roman" ? -1 : 1) *
				0.33 *
				smooth(when + 0.05, when + 0.62, t);
		const distance = Math.min(0, (d + 0.39) * 2.44);
		// At full extension the raised slash is shorter than the lower thrust.
		const reach =
			0.982 +
			blows.reduce(
				(adjust, [when, , kind]) =>
					adjust +
					(kind === "slash" ? -0.016 : 0.013) *
						smooth(0, 0.39, 0.39 - Math.abs(t - when)),
				0,
			);
		const from = distance;
		const x =
			cx +
			push +
			facing *
				(distance -
					(reach + 0.39 * (1 - smooth(-0.39, -0.115, d))) * Math.cos(pivot));
		const z = cz + facing * (-reach * Math.sin(pivot));
		if (d < -0.56)
			return {
				x,
				z,
				yaw: angle,
				move: "run",
				second: 0,
				down: 0,
				distance: from,
			};
		let closest = blows[0]!;
		for (const b of blows)
			if (Math.abs(b[0] - t) < Math.abs(closest[0] - t)) closest = b;
		const [when, striker, how] = closest;
		const since = t - when;
		const move: Move = down
			? defeat!
			: since > 0.63 || since < -0.61
				? "guard"
				: striker === side
					? how
					: "block";
		if (defeat && side === winner && time > last + 0.65) {
			// Step into the opening after the second man has crossed. Keep off the fallen side.
			const wait = pass ?? last + 1.05;
			const after = time - wait - 0.3;
			const length = Math.max(0.76, 1.24 - x * facing);
			const gone = Math.min(length, Math.max(0, after) * 1.96);
			const sideStep = smooth(-0.34, 0.51, after);
			return {
				x: x + facing * gone,
				z: z + (cz + facing * 1.09 - z) * sideStep,
				yaw: angle + ((facing * Math.PI) / 2 - angle) * sideStep,
				move: gone > 0 && gone < length ? "run" : "guard",
				second: 0,
				distance: gone,
				down: 0,
			};
		}
		return {
			x,
			z,
			yaw: angle,
			entry: when === first && !down,
			move,
			second: down || since,
			distance: from,
			down,
		};
	}
	return { at, winner, last };
}
