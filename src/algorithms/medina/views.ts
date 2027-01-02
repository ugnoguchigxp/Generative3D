/** Places to look from: each is found on the plan, so that it is there in every town. */
import { between, far, outward, type At } from "./ground";
import { medinaFloor, type Medina } from "./plan";

export const viewNames = [
	"overview",
	"roofs",
	"square",
	"corner",
	"market",
	"lane",
	"front",
	"bird",
] as const;
export type ViewName = (typeof viewNames)[number];
export type View = {
	eye: readonly [number, number, number];
	to: readonly [number, number, number];
	walks: boolean;
};
const EYE = 1.6;

export function viewOf(t: Medina, name: ViewName): View {
	const { values, square, plots, spans } = t;
	const south = square.z + square.deep / 2;
	const most = Math.max(...plots.filter((it) => it.near).map((it) => it.high));
	const flying = (eye: View["eye"], to: View["to"]): View => ({
		eye,
		to,
		walks: false,
	});
	/** Where one asks to stand, or as near to it as there is room. */
	const walking = ([x, z]: At, to: View["to"]): View => {
		for (let off = 0; off < 20; off += 0.4)
			for (let k = 0; k < (off ? 12 : 1); k++) {
				const a = (k / 12) * Math.PI * 2;
				const [u, w] = [x + off * Math.cos(a), z + off * Math.sin(a)];
				if (medinaFloor(t, u, w) !== undefined)
					return { eye: [u, EYE, w], to, walks: true };
			}
		throw new Error("there is no room to stand");
	};
	switch (name) {
		case "bird":
			return flying([0, 150, 26], [0, 0, -2]);
		case "overview":
			return flying(
				[values.wide * 0.34, most + 22, values.deep * 0.5 + 10],
				[-6, 4, -8],
			);
		case "roofs": {
			// Just over the roof of a house south of the square, towards the mosque.
			return flying([15, most + 2.6, south + 9], [-6, most * 0.62, -16]);
		}
		case "square":
			return walking([5.4, south - 3.4], [-0.4, 6.8, -8]);
		case "corner": {
			// The house at the corner of the market and the square, from the far side of it.
			const north = square.z - square.deep / 2;
			return walking(
				[6.4, north + 7.4],
				[-15, Math.min(8, most * 0.45), north + 1],
			);
		}
		case "market":
			return walking([-15, 0], [-46, 2.7, 0]);
		case "front": {
			// A door, from across its lane.
			const best = plots
				.filter((it) => it.near && it.use === "house")
				.map((it) => ({ it, side: it.sides[it.door.side]! }))
				.toSorted((a, b) => score(b.side) - score(a.side))[0]!;
			const { a, b, room } = best.side;
			const n = outward(a, b);
			const at = between(a, b, best.it.door.along / far(a, b));
			// As far off as the lane lets one stand, and a little to one side.
			for (let off = Math.min(room - 0.5, 6); off > 0.8; off -= 0.4)
				for (const aside of [1.5, -1.5, 0.7, -0.7, 0]) {
					const back: At = [
						at[0] + n[0] * off - n[1] * aside,
						at[1] + n[1] * off + n[0] * aside,
					];
					if (medinaFloor(t, ...back) !== undefined)
						return walking(back, [at[0], 2.2, at[1]]);
				}
			return walking([0, square.z], [at[0], 2.2, at[1]]);
		}
		case "lane": {
			// Through what is built over a lane, or along one where nothing is; from the market only if there is no other.
			const inMarket = ([, z]: At) => Math.abs(z) < values.street / 2 + 1;
			const over = spans
				.filter((it) => !it.market)
				.map(({ a, b, way }) => ({
					mid: between(a, b, 0.5),
					along: [-way[1], way[0]] as At,
				}));
			const open = plots
				.filter((it) => it.near)
				.flatMap(({ sides }) => sides)
				.filter((it) => it.next < 0 && !it.market && it.room < 5)
				.toSorted((p, q) => far(q.a, q.b) - far(p.a, p.b))
				.slice(0, 24)
				.map(({ a, b, room }) => {
					const n = outward(a, b);
					const [x, z] = between(a, b, 0.5);
					return {
						mid: [x + (n[0] * room) / 2, z + (n[1] * room) / 2] as At,
						along: [-n[1], n[0]] as At,
					};
				});
			const seen = (over.length ? over : open)
				.flatMap(({ mid, along: [u, w] }) => {
					const reach = (sign: number) => {
						let d = 0;
						while (
							d < 16 &&
							medinaFloor(
								t,
								mid[0] + u * sign * (d + 0.4),
								mid[1] + w * sign * (d + 0.4),
							) !== undefined
						)
							d += 0.4;
						return d;
					};
					return [1, -1].map((s) => {
						const off = Math.min(reach(s), 8);
						return {
							worth: off * 2 + Math.min(reach(-s), 12),
							eye: [mid[0] + u * s * off, mid[1] + w * s * off] as At,
							to: [mid[0] - u * s * 4, 2.3, mid[1] - w * s * 4] as const,
						};
					});
				})
				.toSorted((p, q) => q.worth - p.worth)
				.toSorted(
					(p, q) => Number(inMarket(p.eye)) - Number(inMarket(q.eye)),
				)[0]!;
			return walking(seen.eye, seen.to);
		}
	}
}
const score = ({
	a,
	b,
	next,
	room,
}: {
	a: At;
	b: At;
	next: number;
	room: number;
}) => (next >= 0 ? -1 : Math.min(room, 7) + Math.min(far(a, b), 8) * 0.5);
