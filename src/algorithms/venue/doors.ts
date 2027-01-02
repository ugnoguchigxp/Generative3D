/** Where the ways out are: at the end of every aisle, before the first row, from the boxes, off the stage, up to the street. */
import { mix } from "../vector";
import { type Band, lastStrip, sectorAt, stripAt } from "./band";
import type { P } from "./outline";
import type { Door, VenuePlan } from "./plan";

export function doorsOf(plan: VenuePlan): Door[] {
	const { asked, walls, first, floor, around, galleries, things, front } = plan;
	const { long, wide, stageHigh, stageWide, stageDeep, below } = asked;
	const doors: Door[] = [];
	const opening = asked.frame === "proscenium";
	const round = !!floor?.closed;
	const flat = asked.plan === "box" || asked.plan === "fan";
	const high = Math.min(2.1, asked.high - 0.45);
	const clear = (door: Door) =>
		doors.every(
			(it) =>
				Math.hypot(it.at[0] - door.at[0], it.at[2] - door.at[2]) >
					(it.wide + door.wide) / 2 + 0.7 ||
				Math.abs(it.at[1] - door.at[1]) > 2.2,
		) &&
		things.every(
			({ at, half, top = 2.4 }) =>
				(top !== undefined && door.at[1] > top - 0.6) ||
				Math.abs(door.at[0] - at[0]) >
					half[0] + (door.into[0] ? 0.4 : door.wide / 2) + 0.1 ||
				Math.abs(door.at[2] - at[1]) >
					half[1] + (door.into[0] ? door.wide / 2 : 0.4) + 0.1,
		);
	const put = (door: Door) => {
		if (clear(door)) doors.push(door);
	};
	const onWall = (
		x: number,
		z: number,
		y: number,
		own: Pick<Door, "of"> & Partial<Door>,
	) => {
		const { at, out } = walls.nearest(x, z);
		put({
			at: [at[0], y, at[1]],
			into: [-out[0], -out[1]],
			wide: 1.6,
			high,
			to: "foyer",
			...own,
		});
	};
	const fromAisles = (band: Band, own: Partial<Door> = {}) => {
		for (const { aisles, strips } of band.sectors)
			for (const { u } of aisles) {
				const { at, out } = band.curve.at(u);
				const reach = walls.reach(at[0], at[1], out);
				const strip =
					strips[lastStrip(band, Math.min(Math.floor(u), band.curve.last - 1))];
				if (!strip) continue;
				const end: P = [at[0] + out[0] * reach, at[1] + out[1] * reach];
				const wide = own.wide ?? 1.4;
				const place = levelNear(plan, band, end, strip.high, wide);
				if (place)
					onWall(place.at[0], place.at[1], place.y, {
						of: band.name,
						wide,
						...own,
					});
			}
	};
	const levelAt = (x: number, z: number) =>
		(floor && stripAt(floor, [x, z])?.y) ?? 0;

	// The way in from the street, where the room lies under it.
	const down = below > 0 || asked.kind === "livehouse";
	if (down && asked.plan === "box") {
		const z = asked.floor === "standing" ? long : Math.max(0.75, first - 0.75);
		const at: P =
			asked.floor === "standing" ? [-wide / 2 + 1, z] : [-wide / 2, z];
		onWall(
			at[0],
			at[1],
			asked.floor === "standing" ? levelAt(at[0], long - 0.2) : 0,
			{
				of: "floor",
				to: "street",
				open: true,
				wide: 1.05,
				into: at[1] === long ? [0, -1] : [1, 0],
			},
		);
	}
	if (round) fromAisles(floor!);
	else if (floor && asked.floor !== "standing") {
		const y = levelAt(0, long - 0.4);
		if (flat) {
			const half = walls.half(long - 0.5);
			const xs = floor.sectors[0]!.aisles.map(({ u }) => {
				const { at, out } = floor.curve.at(u);
				return at[0] + out[0] * walls.reach(at[0], at[1], out);
			});
			for (const x of [-half + 1.35, half - 1.35, ...xs])
				onWall(x, long, y, { of: "floor" });
		} else
			for (const turn of [-0.62, 0.62, 0]) {
				const reach = walls.reach(0, first, [Math.sin(turn), Math.cos(turn)]);
				const at: P = [reach * Math.sin(turn), first + reach * Math.cos(turn)];
				onWall(...at, levelAt(at[0] * 0.98, at[1] - 0.3), { of: "floor" });
			}
		// Before the first row, and where a way goes across between the rows.
		if (wide > 9)
			for (const s of [-1, 1]) {
				const z = Math.max(0.95, first - 1);
				onWall(s * walls.half(z), z, 0, { of: "floor", wide: 1.4 });
				for (const strip of floor.sectors[0]!.strips.slice(0, -1)) {
					if (strip.use !== "walk") continue;
					const off = (strip.from + strip.to) / 2;
					const line = floor.curve
						.between(0, floor.curve.last, off)
						.filter(({ at }) => walls.depth(...at) > 0);
					const end = line[s < 0 ? line.length - 1 : 0];
					if (end)
						onWall(
							s * walls.half(end.at[1]),
							end.at[1],
							levelAt(s * (walls.half(end.at[1]) - 0.3), end.at[1]),
							{ of: "floor", wide: 1 },
						);
				}
			}
	} else {
		if (wide > 12)
			for (const s of [-1, 1])
				onWall(s * wide * 0.32, long, levelAt(s * wide * 0.32, long - 0.2), {
					of: "floor",
					wide: 1.8,
				});
		for (const s of [-1, 1]) {
			if (wide <= 12 && s > 0) continue;
			// (Not where the floor steps up: on the first part of it.)
			const z = asked.steps ? Math.min(long * 0.27, 3) : long * 0.42;
			onWall(s * walls.half(z), z, 0, {
				of: "floor",
				wide: wide > 12 ? 1.8 : 0.95,
			});
		}
	}
	if (around) fromAisles(around);
	for (const { band, boxes, walls: parts } of galleries)
		if (boxes) {
			const y = sectorAt(band, 0).strips[0]!.low;
			for (let k = 1; k < parts.length; k++) {
				const { at, out } = band.curve.at(mix(parts[k - 1]!, parts[k]!, 0.5));
				const reach = walls.reach(at[0], at[1], out);
				onWall(at[0] + out[0] * reach, at[1] + out[1] * reach, y, {
					of: band.name,
					wide: 0.8,
					high: 2,
				});
			}
		} else if (asked.upstairs === "standing") {
			const y = band.sectors[0]!.strips.at(-1)!.high;
			for (const s of [-1, 1])
				onWall(s * walls.half(long) * 0.62, long, y, {
					of: band.name,
					wide: 1.4,
				});
		} else fromAisles(band);

	// Off the stage.
	const wing = stageWide / 2;
	const stage = (x: number, z: number, into: P, y = stageHigh) =>
		put({
			at: [x, y, z],
			into,
			wide: 1,
			high: 2.05,
			to: "backstage",
			of: "stage",
		});
	if (opening) {
		const [x, z] = [wing + asked.wing, front - stageDeep * 0.55];
		stage(-x, z, [1, 0]);
		stage(x, z, [-1, 0]);
	} else if (around || round) {
		const curve = (around ?? floor)!.curve;
		// Beside the stage, towards its back.
		for (const s of [-1, 1]) {
			let best = 0;
			for (let i = 1; i <= curve.last; i++) {
				const [p, q] = [curve.points[i]!, curve.points[best]!];
				const far = ([x, z]: P) =>
					(x * s > 0 ? 0 : 100) + Math.abs(z + stageDeep * 0.62);
				if (far(p) < far(q)) best = i;
			}
			const [p, o] = [curve.points[best]!, curve.outs[best]!];
			stage(p[0], p[1], [-o[0], -o[1]]);
		}
	} else {
		if (asked.dock === "yes") {
			const tall = Math.min(3, asked.high - stageHigh - 1.6);
			if (tall > 2)
				put({
					at: [-wing * 0.45, stageHigh, -stageDeep],
					into: [0, 1],
					wide: Math.min(2.8, wing * 0.8),
					high: tall,
					to: "backstage",
					of: "stage",
					shutter: true,
				});
		}
		const gap = walls.half(0) - wing;
		if (gap > 1.35)
			for (const s of [-1, 1]) stage(s * (wing + gap / 2), 0, [0, 1], 0);
		else if (asked.high - stageHigh > 2.2)
			stage(-wing, -stageDeep * 0.6, [1, 0]);
	}
	return doors;
}
/** The place on the wall nearest to the end of an aisle where the floor is level all along a door, and is that of the aisle if it can be. */
function levelNear(
	{ walls }: VenuePlan,
	band: Band,
	end: P,
	y: number,
	wide: number,
) {
	const { at, out } = walls.nearest(...end);
	const along: P = [-out[1], out[0]];
	const spot = (t: number): P => [at[0] + along[0] * t, at[1] + along[1] * t];
	const levelAt = (t: number, deep: number) => {
		const [x, z] = spot(t);
		return stripAt(band, [x - out[0] * deep, z - out[1] * deep])?.y;
	};
	for (let n = 0; n < 24; n++) {
		const t = (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.25;
		const own = levelAt(t, 0.2);
		if (own === undefined || Math.abs(own - y) > (n < 16 ? 0.02 : 1)) continue;
		const half = wide / 2 + 0.1;
		if (
			[-half, 0, half].every(
				(s) =>
					walls.depth(...spot(t + s)) > -0.01 &&
					[0.2, 0.6].every(
						(deep) => Math.abs((levelAt(t + s, deep) ?? 99) - own) < 0.05,
					),
			)
		)
			return { at: spot(t), y: own };
	}
	return undefined;
}
