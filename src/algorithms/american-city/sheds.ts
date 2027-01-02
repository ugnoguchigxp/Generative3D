/** Sidewalk sheds are laid out along a wall, with local z pointing toward the kerb. */
import { frame, point, type Frame } from "../house/pieces";
import { highOf, type Placed } from "../nyc";
import type { Streets } from "./index";
import { shopDoor, type shopRow } from "./row";

type Front = { width: number; door: number };
function shed(
	f: Frame,
	fronts: Front[],
	depth: number,
	ceiling: number,
	avenue: boolean,
	high: number,
) {
	const length = fronts.reduce((n, it) => n + it.width, 0);
	const rear = avenue ? 1.94 : 0.52;
	const outer = depth - 0.55;
	const deck = ceiling + 0.48;
	const posts = [0.24];
	const doors: number[] = [];
	// Reserve a full bay at each door. Divide the remaining runs independently.
	function until(x: number) {
		const last = posts.at(-1)!;
		const count = Math.max(1, Math.round((x - last) / 2.88));
		for (let i = 1; i <= count; i++)
			posts.push(last + ((x - last) * i) / count);
	}
	let start = 0;
	for (const it of fronts) {
		const x = start + it.width / 2 + it.door;
		doors.push(x);
		if (x - posts.at(-1)! > 2.78) until(x - 1.43);
		if (length - x > 3.04) until(x + 1.43);
		start += it.width;
	}
	until(length - 0.24);
	const lights = Math.ceil(length / 3.8);
	const pitch = length / lights;
	const row = point(f, [pitch * 0.5, ceiling - 0.07, (rear + outer) * 0.5]);
	const levels = avenue
		? 0
		: Math.min(6, Math.floor((high - deck - 0.93) / 2.15));
	return {
		f,
		length,
		depth,
		rear,
		outer,
		ceiling,
		deck,
		avenue,
		posts,
		doors,
		lights,
		pitch,
		row,
		levels,
		fronts: fronts.length,
	};
}
export type Shed = ReturnType<typeof shed>;

export function under(s: Shed, x: number, z: number, margin = 0) {
	const dx = x - s.f.at[0],
		dz = z - s.f.at[2];
	const u = s.avenue ? dz : dx,
		v = s.avenue ? -dx : dz;
	return (
		u >= -margin &&
		u <= s.length + margin &&
		v >= -margin &&
		v <= s.depth + margin
	);
}

export function shedsFor(
	count: number,
	roads: Streets,
	shops: Placed[],
	stores: ReturnType<typeof shopRow>,
	lobby?: Placed,
) {
	if (!count) return [];
	const sites = shops.slice(0, shops[0]!.building.width < 17 ? 2 : 1);
	const west = sites.at(-1)!;
	const green = shed(
		frame([west.x - west.building.width / 2, 0, 0]),
		sites.toReversed().map(({ building: b }) => ({ width: b.width, door: 0 })),
		roads.walkZ,
		Math.max(
			3.2,
			Math.min(3.88, ...sites.map(({ building: b }) => b.ground - 0.53)),
		),
		false,
		Math.min(...sites.map(({ building: b }) => highOf(b))),
	);
	const sheds = [green];
	if (count < 2 || !lobby) return sheds;
	// Work on the office frontage beyond the lobby, only if it comes up to the sidewalk.
	const group = stores
		.filter(
			(s) =>
				s.seed === lobby.building.seed &&
				s.side === 3 &&
				Math.abs(s.f.at[0] - roads.avenue) < 0.01,
		)
		.sort((a, b) => b.f.at[2] - a.f.at[2])
		.slice(0, 2)
		.reverse();
	if (!group.length) return sheds;
	const first = group[0]!;
	const other = shed(
		frame([roads.avenue, 0, first.f.at[2] - first.width / 2], -Math.PI / 2),
		group.map((s) => ({ width: s.width, door: shopDoor(s) })),
		roads.walkX,
		4.04,
		true,
		0,
	);
	if (other.length >= 8) {
		for (const shop of group) shop.blade = false;
		sheds.push(other);
	}
	return sheds;
}
