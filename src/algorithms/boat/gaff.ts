import { boats, type BoatKind } from "./index";
import { mix, type V } from "../vector";

/** A decked, single-masted sloop. The two crew sit either side of the tiller,
 * aft of a level working deck. The boom clears a standing sailor. */
export function gaff(long: number) {
	const own: BoatKind = {
		...boats.sail,
		long,
		wide: long * 0.326,
		draught: long * 0.097,
		side: long * 0.115,
		high: long * 1.106,
		bow: long * 0.052,
		stern: long * 0.023,
		square: [0.58, 0.025],
	};
	const floor = own.draught + own.side - 0.25;
	const z = (t: number) => (t - 0.5) * long;
	const seats: V[] = [-1, 1].map((s) => [s * 0.66, floor + 0.44, z(0.205)]);
	const head = own.draught + own.high;
	const mast = z(0.72);
	const foot = floor + 2.23;
	const boom: V = [-0.22, foot + 0.24, z(0.062)];
	const peak: V = [-0.16, head - 0.24, z(0.257)];
	const tack: V = [0, floor + 0.93, z(1.155)];
	// u along the foot and v up the cloth. Bolt ropes and seams follow its camber.
	const main = (u: number, v: number): V => [
		mix(boom[0], peak[0], v) * u +
			Math.sin(Math.PI * u) * (0.08 + 0.73 * Math.sin(Math.PI * v)),
		mix(foot + 0.09 + 0.24 * u, mix(head - long * 0.29, peak[1], u), v),
		mix(mast - 0.135, mix(boom[2] + 0.16, peak[2], v), u),
	];
	const jib = (u: number, v: number): V => {
		const span = (1 - v) * u;
		return [
			-0.32 * span +
				0.52 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * (1 - v),
			mix(tack[1] + 0.88 * u, head - 0.43, v),
			mix(tack[2], mast + 0.11, v) - long * 0.349 * span,
		];
	};
	return {
		own,
		floor,
		head,
		mast,
		boom,
		peak,
		tack,
		main,
		jib,
		seats,
		z,
		foot,
	};
}
