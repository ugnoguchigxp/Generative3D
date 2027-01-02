import { mix, type V } from "../vector";

/** Two square-riggers. The dimensions follow Skuldelev 1 and 5. Metres from
 * the keel, +Z forward, starboard to -X. The beam excludes the steering oar. */
const designs = {
	knarr: {
		long: 15.84,
		wide: 4.8,
		draught: 1,
		area: 90,
		side: 1.26,
		span: 10.8,
	},
	longship: {
		long: 17.3,
		wide: 2.5,
		draught: 0.6,
		area: 46,
		side: 0.61,
		span: 8.2,
	},
};
export type NorseRig = keyof typeof designs;
export function norse(rig: NorseRig, length = 1, beam = 1, hoist = 1) {
	const spec = designs[rig],
		cargo = rig === "knarr";
	const long = spec.long * length,
		wide = spec.wide * beam;
	const draught = spec.draught * length;
	const rim = draught + spec.side * length;
	const floor = rim - (cargo ? 0.69 : 0.51) * length;
	const hold = cargo ? floor - 0.67 * length : floor;
	const scale = Math.sqrt(length * beam);
	const span = spec.span * scale,
		drop = (spec.area / spec.span) * scale;
	const foot = floor + (cargo ? 2.04 : 1.8) * scale;
	const head = foot + drop + 0.96 * scale;
	const yard = foot + mix(0.42 * scale, drop, hoist);
	const mast = (cargo ? -0.066 : -0.006) * long;
	const station = (t: number) => {
		const r = Math.abs(t);
		return {
			z: t * (long / 2 - 0.32 * length),
			half:
				0.047 * beam +
				(wide / 2 - 0.047 * beam) * (1 - r ** (cargo ? 2.72 : 2.26)),
			top: rim + length * (cargo ? 1.18 : 1.36) * r ** 3.8 * (1 + 0.08 * t),
			bottom: length * (0.13 + (cargo ? 1.8 : 1.26) * r ** 5),
		};
	};
	// At both ends the lower courses turn under the stem. Each plank
	// overlaps the next at its lower edge.
	const skin = (t: number, level: number, side: number, lap = 0): V => {
		const { half, top, bottom, z } = station(t);
		const reach = Math.sin(level * 1.45) / Math.sin(1.45);
		return [
			side *
				(0.043 * beam +
					(half - 0.043 * beam) * reach +
					lap * (1 - 0.88 * Math.abs(t) ** 6)),
			mix(bottom, top, level ** 1.52),
			z - length * 0.96 * t ** 5 * (1 - level),
		];
	};
	// u runs portwards across the yard, v down to the clews. As it is
	// lowered the sail gathers into horizontal folds just below the yard.
	const sail = (u: number, v: number): V => {
		const x = 2 * u - 1,
			belly = Math.sin(Math.PI * v);
		const folded = (1 - hoist) * Math.sin(6 * Math.PI * v);
		return [
			x * span * 0.5 * (1 - 0.07 * v * hoist),
			yard -
				0.056 * scale -
				v * (yard - foot) -
				scale *
					(0.19 * (1 - x * x) * v + 0.046 * Math.cos(u * 20 * Math.PI) * v),
			mast +
				scale *
					(0.26 +
						0.108 * folded +
						hoist *
							(0.27 * v +
								belly *
									(1.58 - 0.96 * x * x + 0.056 * Math.cos(20 * Math.PI * u)))),
		];
	};
	const banks = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.106);
	// A rower faces aft. The hands pass above the knees, not through the
	// chest, so the bench is forward of its thole pin.
	const rowingPlace = (t: number, side: number) => {
		const lock = station(t),
			bench = station(t + 0.042);
		const pivot: V = [side * lock.half, lock.top + 0.1, lock.z];
		const seat: V = [side * lock.half * 0.52, floor + 0.36, bench.z];
		return { pivot, seat, across: bench.half - 0.084 };
	};
	return {
		long,
		wide,
		draught,
		rim,
		floor,
		hold,
		head,
		foot,
		yard,
		mast,
		span,
		station,
		skin,
		sail,
		banks,
		rowingPlace,
		cargo,
	};
}
