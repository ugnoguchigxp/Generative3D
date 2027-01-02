import { floorOf, rimAt, roomAt } from "./hull";
import { boats, type BoatName } from "./index";

const seats = {
	sail: [[0.16, 0.4], 0.24],
	rowing: [[0.13, 0.42, 0.68], 0.24],
	wasen: [[0.16, 0.4, 0.64, 0.84], 0.12],
	sampan: [[0.14, 0.86], 0.3],
} as const;

/** Coordinates relative to the keel. Only the hull must be in the water. */
export function small(kind: BoatName) {
	const own = boats[kind],
		rim = own.draught + own.side,
		high = rim - 0.1;
	const z = (t: number) => (t - 0.5) * own.long;
	const [places, deep] =
		kind === "rowing" ||
		kind === "wasen" ||
		kind === "sampan" ||
		kind === "sail"
			? seats[kind]
			: [[], 0];
	const boards = places.map((t) => ({
		at: z(t),
		high,
		deep,
		half: roomAt(own, t, high - 0.03) + 0.01,
	}));
	const locks =
		kind === "rowing" ? [-1, 1].map((side) => rimAt(own, 0.5, side)) : [];
	const posts = own.wide / 2 - 0.13,
		roof = posts + 0.24;
	const aft = kind === "motor" ? 0.3 : 0;
	return {
		own,
		boards,
		locks,
		posts,
		roof,
		aft,
		rim,
		top: own.draught + own.high,
		floor: floorOf(own),
		bounds: {
			wide: kind === "yakata" ? 2 * roof : own.wide,
			long: own.long + aft,
			center: -aft / 2,
		},
	};
}

/** The double-ended boat on the pond and its weathered counterpart on the beach. */
export function woodenRib(broad: number, t: number, a: number, side: number) {
	const half = broad * (1 - Math.abs(t) ** 2.6) ** 0.7 + 0.04;
	const up =
		0.1 + (1.06 * (1 - Math.cos(a * 1.5)) + 0.42 * t * t * a) * (broad / 1.32);
	return { aside: side * half * Math.sin(a * 1.45) ** 0.85, up };
}
