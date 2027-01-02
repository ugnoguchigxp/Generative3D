import { door } from "../../things/door";
import { buildRoom, planRoom } from "../../rooms";
import { roomAlbedo } from "../../parts/rooms/kinds";
import { corner } from "../../algorithms/house/pieces";
import { HOME, of, yard, type Rgb } from "../../algorithms/medina/build";
import type { Profile } from "../../algorithms/medina/district";

/** The inner face of the west wall is x = -3.8. The hall is already the court. */
function studyRoom(profile: Profile, open: number) {
	return {
		style: "middle-eastern",
		wide: 7.6,
		deep: 10,
		windows: 0,
		doors: 1,
		door: "plank",
		doorHead: "flat",
		doorWide: 1.2,
		doorHigh: 2.45,
		doorOpen: open,
		pillars: 0,
		lamps: profile === "fatimid" ? 1 : 3,
		wallStuff:
			profile === "yazd"
				? "loam-wall"
				: profile === "samarkand"
					? "cream-wall"
					: "white-wall",
	};
}
export const studyValues = (profile: Profile, open = 1) => ({
	...studyRoom(profile, open),
	entrance: "swing",
	table: "none",
});
export function study(profile: Profile) {
	const values = studyRoom(profile, 0);
	const room = buildRoom(planRoom(values));
	const fixed = yard(),
		leaf = yard();
	const hinge = door({
		kind: "plank",
		wide: values.doorWide,
		high: values.doorHigh,
		open: 0,
	}).joints![0]!;
	const pivot = [-values.wide / 2, 0, -hinge.at[0]] as const;
	for (const piece of room.pieces) {
		// "shade" and "open" are hidden closure planes used by the stand-alone room.
		if (
			piece.name.startsWith("hall") ||
			piece.name === "shade" ||
			piece.name === "open"
		)
			continue;
		const moving =
			piece.name.startsWith("door-") && piece.name !== "door-frame";
		const out = (moving ? leaf : fixed).shape;
		const { position: p, normal: n, index } = piece.shape;
		const tint = roomAlbedo(piece.stuff).map((x) =>
			Math.min(1, Math.pow(x, 0.4545)),
		) as unknown as Rgb;
		const paint = of(
			piece.stuff === "star-tiles"
				? "tile"
				: piece.stuff === "clay-pavers"
					? "paving"
					: piece.stuff === "lit-glass"
						? "lamp"
						: piece.stuff.startsWith("walnut")
							? "timber"
							: "plaster",
			tint,
		);
		const start = out.position.length / 3;
		for (let i = 0; i < p.length; i += 3)
			corner(
				out,
				HOME,
				[
					p[i]! - (moving ? pivot[0] : 0),
					p[i + 1]!,
					p[i + 2]! - (moving ? pivot[2] : 0),
				],
				[n[i]!, n[i + 1]!, n[i + 2]!],
				paint,
				[p[i]! + p[i + 2]!, p[i + 1]! + p[i + 2]!],
			);
		for (const k of index) out.index.push(start + k);
	}
	return {
		fixed,
		leaf,
		pivot,
		angle: hinge.turns!.most * hinge.turns!.about[1],
	};
}
