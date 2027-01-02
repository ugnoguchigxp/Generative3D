import { frame, point, type P } from "../house/pieces";
import { randomOf } from "../random";

// The south cross street ends at z=41. Both rows occupy the gap between the neighbouring blocks.
export const trades = [
	"potter",
	"dyer",
	"baker",
	"oil",
	"bronze",
	"wicker",
	"orchard",
] as const;
export type Trade = (typeof trades)[number];
export const south = { axis: 91, start: 41, length: 60, width: 8, depth: 3 };
const end = south.start + south.length;
const centre = end + 11;
const segments = 14,
	radius = 5.35;
export const baths = {
	x: south.axis,
	z: centre,
	steps: end,
	radius,
	segments,
	rise: 0.14,
	tread: 0.38,
	level: 0.42,
	passage: centre - radius,
};
export function shopStreet(seed: number) {
	const lots = [0, 8.6, 16.5, 25.4, 33.6, 43.2, 51.8, 60];
	const shops = [-1, 1].flatMap((side) => {
		const kinds = [...trades];
		const rand = randomOf(seed, 93, side + 1);
		for (let i = kinds.length - 1; i > 0; i--) {
			const j = Math.floor(rand() * (i + 1));
			[kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
		}
		return kinds.map((_, n) => {
			const i = side === -1 ? n : kinds.length - n - 1;
			const a = lots[i]!,
				b = lots[i + 1]!;
			return {
				x: south.axis + (side * south.width) / 2,
				z: south.start + (side < 0 ? (a + b) / 2 : south.length - (a + b) / 2),
				turn: (-side * Math.PI) / 2,
				wide: b - a,
				high: [5.47, 3.56, 5.83, 3.72, 3.47, 5.55, 4.07][i]!,
				trade: kinds[i]!,
			};
		});
	});
	const tubs = Array.from({ length: segments - 2 }, (_, i) => {
		const panel = i < 6 ? i + 1 : i + 2;
		const turn = (panel * Math.PI * 2) / segments;
		const [x, , z] = point(frame([baths.x, 0, baths.z], turn), [0, 0, -4.1]);
		return { x, z, turn };
	});
	const path: P[] = [
		[south.axis, 38.5],
		[south.axis, end],
		[south.axis, centre],
	];
	return {
		road: {
			x: south.axis - south.width / 2,
			z: south.start,
			wide: south.width,
			deep: south.length,
		},
		shops,
		tubs,
		path,
	};
}
export type ShopStreet = ReturnType<typeof shopStreet>;

export function southFloor(
	{ shops }: ShopStreet,
	x: number,
	z: number,
): number | undefined {
	const a = Math.abs(x - south.axis);
	if (z < end) {
		if (a < 2.77) return 0;
		if (a > south.width / 2 + south.depth - 1.172) return;
		for (const shop of shops) {
			const s = shop.x < south.axis ? 1 : -1;
			if ((x - south.axis) * s > 0) continue;
			const u = (shop.z - z) * s;
			if (Math.abs(u) > shop.wide / 2) continue;
			// The left opening goes past the counter into the space in front of the back shelves.
			if (shop.trade === "baker" && u < -1.094 && a > 5.06) return;
			if (u > -2.65 && u < -1.55) return 0;
			if (a >= 4.87 && u > -2.53 && u < 2.47) return 0;
		}
		return;
	}
	if (z < end + 3 * baths.tread) {
		if (a > 3.68) return;
		return (Math.floor((z - end) / baths.tread) + 1) * baths.rise;
	}
	if (z < end + 3.32) {
		if (a > 4.52) return;
		if (
			Math.abs(z - end - 1.74) < 0.625 &&
			[1.88, 4.26].some((u) => Math.abs(a - u) < 0.63)
		)
			return;
		if (z > end + 2.69 && a > 1.04) return;
		return baths.level;
	}
	if (z < baths.passage + 0.4) return a <= 0.848 ? baths.level : undefined;
	if ((a < 0.82 && z <= centre) || Math.hypot(a, z - centre) < 2.83)
		return baths.level;
}
