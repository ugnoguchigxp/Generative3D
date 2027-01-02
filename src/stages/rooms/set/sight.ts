/** What one sees of a set from where those who watch are, and what stands before it. */
import type { P } from "../../../algorithms/rooms";
import type { Shot } from "../../../play/registered";
import type { Box, Taken } from "../../site";
import { toSide } from "./boxes";

/** Whether nothing stands between an eye and what it looks at. */
export function clear(
	eye: Shot["eye"],
	to: Shot["eye"],
	boxes: readonly Box[],
): boolean {
	const far = Math.hypot(to[0] - eye[0], to[2] - eye[2]);
	const many = Math.max(8, Math.ceil(far / 0.08));
	return boxes.every((box) => {
		for (let i = 0; i < many; i++) {
			const t = i / many;
			const y = eye[1] + (to[1] - eye[1]) * t;
			if (y > box.high + 0.05 || y < box.low - 0.05) continue;
			const at: P = [
				eye[0] + (to[0] - eye[0]) * t,
				eye[2] + (to[2] - eye[2]) * t,
			];
			if (toSide(at, box) < 0.07) return false;
		}
		return true;
	});
}
/** Metres from the floor to the faces of those who stand and of those who sit. */
export const [FACES, SEATED] = [1.5, 1.15] as const;

/** What is higher than this hides whoever is behind it, and is in the way of a lens. */
export const TALL = 1.25;

/** What of all that is so high stands before somebody, as those who watch see them from some place: nothing, if their face is to be seen. */
export const hiddenBy = (
	eye: Shot["eye"],
	{ at, sits }: { at: P; sits?: string | boolean | undefined },
	floor: number,
	tall: readonly Taken[],
): Taken | undefined =>
	tall.find(
		(box) =>
			toSide(at, box) > 0.02 &&
			!clear(eye, [at[0], floor + (sits ? SEATED : FACES), at[1]], [box]),
	);

/** Metres to either side of somebody that they keep from being seen. */
const BROAD = 0.34;
/** Whether somebody stands so before a place, as seen from `eye`, that most of whoever is there is behind them. */
export function covers([x, , z]: Shot["eye"], by: P, at: P): boolean {
	const [a, b] = [by[0] - x, by[1] - z];
	const [u, v] = [at[0] - x, at[1] - z];
	const [near, far] = [Math.hypot(a, b), Math.hypot(u, v)];
	if (far < near + 0.2) return false;
	return a * u + b * v > 0 && Math.abs(a * v - b * u) / far < BROAD;
}
