import type { Moves } from "./index";

/** Pose of a piece whose origin is the trunnion. Links translate by the displacement of their pin. */
export function motion({ at: [x, y], most, hangs }: Moves, fraction: number) {
	const angle = most * fraction;
	if (!hangs) return { x, y, angle };
	const c = Math.cos(angle),
		s = Math.sin(angle);
	return { x: c * x - s * y - x, y: s * x + c * y - y, angle: 0 };
}
