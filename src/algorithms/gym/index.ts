/**
 * Halls for sports, from a school's gymnasium to an arena for twenty thousand, and what is played in them.
 * `gym(values, seed)` gives the shapes, where every seat is, the lines and the gear of the sport that it is laid out for,
 * and its lights. It reads nothing but the algorithms' own files: things that everybody shares, such as doors, chairs and
 * goals, are only named (`stood`). Metres; the floor lies at y = 0, its middle at the origin and its length along z.
 */
import { seeded } from "../limits";
import type { Mesh } from "../mesh";
import { randomOf } from "../random";
import { drawBoxes, drawDeck } from "../stadium/decks";
import { edges, smallThings } from "../stadium/near";
import { away, type P, shrunk } from "../stadium/ring";
import type { Shared } from "../stadium/around";
import { type Seats, seatsOf } from "../stadium/seats";
import { EYE } from "../stadium/stands";
import { Painter } from "../stadium/turf";
import type { V } from "../vector";
import type { Lamp } from "../venue/rig";
import { type Of, toned, Writer } from "../venue/writer";
import { drawBanks } from "./banks";
import { lampsOf, partings, rink, scores } from "./fittings";
import { setUp, sideBaskets } from "./gear";
import { type Apparatus, arranged, drawApparatus } from "./gymnastics";
import { type Hall, hallOf } from "./hall";
import { coverOf, floorOf } from "./looks";
import { drawCourts, drawLines, LAYER, on } from "./marks";
import { type Court, isCourt, laid, type Laid, rules } from "./rules";
import { drawRoof } from "./roof";
import { Shelf, type Stood } from "./shelf";
import { type GymAsked, type GymValues, settled } from "./values";
import { drawInside, drawOutside } from "./walls";

export type { Mesh } from "../mesh";
export { examples, type GymExample } from "./examples";
export type { Laid } from "./rules";
export type { Stood } from "./shelf";
export {
	type GymAsked,
	type GymKind,
	type GymValues,
	gymValues,
	kinds,
	settled,
	type Use,
	uses,
} from "./values";

/** What it is put together from; any of them may be left away, as the roof is to look in from above. */
export const layers = [
	"floor",
	"sport",
	"stands",
	"seats",
	"walls",
	"roof",
	"fittings",
	"outside",
] as const;
export type Layer = (typeof layers)[number];
export type View = { eye: V; to: V; fov: number; without?: readonly Layer[] };
export type Told = { what: string; there: number | string; why: string };
/** One shape that stands in many places (see ../stadium). */
export type Many = {
	name: string;
	layer: Layer;
	shape: Mesh;
	at: Float32Array<ArrayBuffer>;
	size?: Float32Array<ArrayBuffer>;
	near?: number;
	far?: Mesh;
	until?: number;
	front?: true;
};
/** An empty floor under a cover, for whatever is built on it: its outline, how much it is, and how high one may go. */
export type Space = { rooms: P[][]; area: number; high: number };
export type Gym = {
	values: GymAsked;
	/** What was changed so that it goes together. */
	told: Told[];
	/** What a use of this hall has to reckon with. */
	notes: string[];
	plan: {
		hall: Hall;
		/** The courts that are laid out, for what is played on courts. */
		laid?: Laid;
		/** Which apparatus stands where, and which found no room. */
		gymnastics?: ReturnType<typeof arranged>;
		space?: Space;
		gates: { at: P; out: P }[];
	};
	shapes: Record<Layer, Mesh>;
	seats: Seats;
	many: Many[];
	stood: Stood[];
	/** Where the trees that the repository shares stand outside (see ../stadium). */
	shared: Shared[];
	people: { fixed: number; pulled: number; seats: number };
	lamps: Lamp[];
	views: Record<string, View>;
};

/** How many courts of each sport go into what is free of a floor. */
export function courtsIn(
	values: GymValues,
	level: GymAsked["level"] = "everyday",
): Partial<Record<Court, number>> {
	const { free } = hallOf(settled(values), () => {});
	return Object.fromEntries(
		(Object.keys(rules) as Court[]).map((sport) => [
			sport,
			laid(sport, level, free).courts.length,
		]),
	);
}
/** The bands of two stands put together. */
function joined(a: Seats, b: Seats): Seats {
	const [first, corners, list] = [
		a.at.length / 4,
		a.bands.position.length / 3,
		a.bands.index.length,
	];
	const both = (p: Float32Array<ArrayBuffer>, q: Float32Array<ArrayBuffer>) => {
		const out = new Float32Array(p.length + q.length);
		out.set(p);
		out.set(q, p.length);
		return out;
	};
	const index = new Uint32Array(list + b.bands.index.length);
	index.set(a.bands.index);
	b.bands.index.forEach((i, k) => (index[list + k] = i + corners));
	return {
		...a,
		at: both(
			a.at as Float32Array<ArrayBuffer>,
			b.at as Float32Array<ArrayBuffer>,
		),
		blocks: [
			...a.blocks,
			...b.blocks.map((it) => ({
				...it,
				from: it.from + first,
				band: [it.band[0] + list, it.band[1]] as [number, number],
			})),
		],
		bands: {
			position: both(a.bands.position, b.bands.position),
			normal: both(a.bands.normal, b.bands.normal),
			index,
			extra: {
				tint: {
					size: 3,
					data: both(a.bands.extra.tint!.data, b.bands.extra.tint!.data),
				},
				stuff: {
					size: 1,
					data: both(a.bands.extra.stuff!.data, b.bands.extra.stuff!.data),
				},
			},
		},
		runs: [...a.runs, ...b.runs],
	};
}

export function gym(values: GymValues = {}, seed = 1): Gym {
	seeded(seed);
	const asked = settled(values);
	const told: Told[] = [];
	const notes: string[] = [];
	const tell = (what: string, there: number | string, why: string) =>
		void told.push({ what, there, why });
	const hall = hallOf(asked, tell);
	const { ring, regions, banks, free, roof } = hall;
	const made = Object.fromEntries(
		layers.map((name) => [name, new Writer()]),
	) as Record<Layer, Writer>;
	const shelf = new Shelf();
	const many: Many[] = [];

	// The floor: boards that go along the hall, no two widths of them of quite the same colour.
	const wood = floorOf(asked.floor);
	const floor = new Painter(made.floor, 0, LAYER);
	if (asked.floor === "grey") floor.area(hall.shape, 0, wood);
	else floor.striped(free.shape, 0, "x", 0.9, wood, toned(wood, 1.035));

	let own: Laid | undefined;
	let stands: ReturnType<typeof arranged> | undefined;
	let space: Space | undefined;
	const sport = asked.use;
	let level = asked.level;
	if (isCourt(sport)) {
		const most = asked.courts || Infinity;
		const lay = (level: GymAsked["level"]) =>
			laid(sport, level, free, { most, lie: asked.lie });
		own = lay(level);
		if (!own.courts.length && level !== "everyday") {
			own = lay("everyday");
			if (own.courts.length) {
				level = "everyday";
				tell(
					"level",
					level,
					"there is less room round the court than such a game asks for",
				);
			}
		}
		if (!own.courts.length)
			tell("use", "bare", "the floor is too small for a court");
		else if (most < Infinity && own.courts.length < most)
			tell("courts", own.courts.length, "there is no room for more");
		if (own.courts.length && own.room.high > asked.clear + 0.01)
			notes.push("low");
		if (rules[sport].single && own.courts.length) notes.push("ice");
	} else if (sport === "gymnastics") {
		stands = arranged(asked, free);
		if (stands.left.length) notes.push("apparatus");
		if (asked.clear < 7) notes.push("low");
	}
	const played = own?.courts.length ? (sport as Court) : undefined;
	const always = standing(asked, hall, played);
	const painted =
		asked.court !== "lines" && !!played && !["badminton"].includes(played);
	// (Where a whole court is painted over the floor, no other lines are seen on it.)
	if (!painted && sport !== "space")
		always.forEach(([name, lines], i) =>
			drawLines(floor, name, lines, on.always + i),
		);
	if (own && played) {
		const courtValues = { ...asked, level };
		if (rules[played].single)
			rink(made.sport, own, played === "icehockey", (shape, layer, of) =>
				new Painter(made.sport, 0.02, LAYER).area(shape, layer, of),
			);
		else drawCourts(made.sport, courtValues, played, own);
		setUp(
			shelf,
			courtValues,
			played,
			own,
			{
				beam: (p) => roof.under(p),
				wall: (p, way) => reach(free, p, way),
			},
			free.shape,
		);
	}
	if (
		asked.goals !== "stands" &&
		always.some(([name]) => name === "basketball")
	)
		sideBaskets(shelf, asked, hall);
	if (stands) drawApparatus(made.sport, shelf, asked, stands.parcels);
	if (sport === "space") space = emptied(made.sport, asked, hall);

	for (const region of regions) {
		for (const deck of region.decks)
			drawDeck(made.stands, ring, deck, region.outer, 0);
		drawBoxes(made.stands, ring, region, asked.boxes);
	}
	drawBanks(made.stands, asked, hall);
	drawInside(made.walls, shelf, asked, hall);
	const { gates } = drawOutside(made.outside, made.outside, shelf, asked, hall);
	drawRoof(made.roof, asked, roof);
	scores(made.fittings, asked, hall);
	partings(made.fittings, asked, hall, own);
	const lamps = lampsOf(shelf, asked, hall);

	const cover = coverOf(asked.seats);
	const form = asked.bench === "benches" ? "bench" : "chair";
	const fixed = seatsOf(asked, ring, regions, () => false, { cover, form });
	const pulled = banks?.out
		? seatsOf(asked, banks.ring, banks.regions, () => false, { cover, form })
		: undefined;
	const seats = pulled ? joined(fixed, pulled) : fixed;
	if (asked.detail === "fine") {
		many.push(...(smallThings(ring, regions) as Many[]));
		if (banks?.out)
			many.push(
				...(smallThings(banks.ring, banks.regions) as Many[]).map((it) => ({
					...it,
					name: `bank-${it.name}`,
				})),
			);
		edges(
			made.stands,
			{ finish: asked.ribbon === "yes" ? "steel" : "concrete" },
			ring,
			regions,
			() => [],
		);
	}
	const count = ({ blocks }: Seats) =>
		blocks.reduce((n, it) => n + it.count, 0);
	const people = {
		fixed: count(fixed),
		pulled: pulled ? count(pulled) : 0,
		seats: count(seats),
	};
	return {
		values: asked,
		told,
		notes,
		plan: {
			hall,
			gates,
			...(own?.courts.length && { laid: own }),
			...(stands && { gymnastics: stands }),
			...(space && { space }),
		},
		shapes: {
			...(Object.fromEntries(
				layers.map((name) => [name, made[name].mesh()]),
			) as Record<Layer, Mesh>),
			seats: seats.bands,
		},
		seats,
		many,
		stood: shelf.all(),
		shared:
			asked.around === "trees" ? treesOf(asked, hall, gates, shelf, seed) : [],
		people,
		lamps,
		views: viewsOf(asked, hall, seats),
	};
}
/** How far it is from a place to the edge of the floor, one way. */
function reach({ x0, x1, z0, z1 }: Hall["free"], [x, z]: P, [a, b]: P) {
	if (Math.abs(a) > 0.5) return a > 0 ? x1 - x : x - x0;
	return b > 0 ? z1 - z : z - z0;
}
/** The lines that a hall always has, each sport's as many courts as go in on a day without a match. */
function standing(
	asked: GymAsked,
	{ free, banks }: Hall,
	played?: Court,
): [Court, Pick<Laid, "courts" | "size">][] {
	if (asked.lines === "none") return [];
	// (They are there for the whole floor, whether something is pulled out over it today or not.)
	const whole = banks
		? {
				...free,
				x0: -asked.wide / 2,
				x1: asked.wide / 2,
				z0: -asked.long / 2,
				z1: asked.long / 2,
			}
		: free;
	const all: Court[] =
		asked.lines === "few"
			? ["volleyball", "basketball"]
			: ["handball", "badminton", "volleyball", "basketball"];
	return all
		.filter((name) => name !== played)
		.flatMap((name) => {
			const own = laid(name, "everyday", whole);
			return own.courts.length ? [[name, own]] : [];
		}) as [Court, Laid][];
}
/** The floor covered and empty: what is built on it is for others to say. */
function emptied(out: Writer, asked: GymAsked, { free, roof }: Hall): Space {
	const grey: Of = ["cloth", [0.5, 0.52, 0.54]];
	const shape = shrunk(free.shape, 0.6).map(([x, z]): P => [
		Math.min(free.x1 - 0.6, Math.max(free.x0 + 0.6, x)),
		Math.min(free.z1 - 0.6, Math.max(free.z0 + 0.6, z)),
	]);
	const room = shape.filter(
		(p, i) => away(p, shape[(i + 1) % shape.length]!) > 1e-3,
	);
	new Painter(out, 0.01, LAYER).striped(
		room,
		0,
		"z",
		2,
		grey,
		toned(grey, 1.04),
	);
	const area = Math.abs(
		room.reduce((sum, a, i) => {
			const b = room[(i + 1) % room.length]!;
			return sum + a[0] * b[1] - a[1] * b[0];
		}, 0) / 2,
	);
	return {
		rooms: [room],
		area,
		high:
			asked.board === "centre"
				? Math.min(...room.map((p) => roof.under(p)))
				: roof.under([0, 0]),
	};
}
/** Trees round the building, but not before its doors, and lamps and benches on the paving. */
function treesOf(
	asked: GymAsked,
	{ outer }: Hall,
	gates: readonly { at: P; out: P }[],
	shelf: Shelf,
	seed: number,
): Shared[] {
	const chance = randomOf(seed, 41);
	const grand = asked.kind === "arena" || asked.kind === "octagon";
	const far = grand ? 21 : asked.kind === "town" ? 11.5 : 7;
	const line = shrunk(outer, -far);
	const [at, tall]: [number[], number[]] = [[], []];
	const each = grand ? 11 : 8;
	let along = 0;
	line.forEach((a, i) => {
		const b = line[(i + 1) % line.length]!;
		const long = away(a, b);
		for (along += long; along >= each; along -= each) {
			const t = (long - (along - each)) / long;
			if (t < 0 || t > 1) continue;
			const p: P = [
				a[0] + (b[0] - a[0]) * t + (chance() - 0.5) * 2,
				a[1] + (b[1] - a[1]) * t + (chance() - 0.5) * 2,
			];
			const free = gates.every(({ at, out: way }) => {
				const [x, z] = [p[0] - at[0], p[1] - at[1]];
				const ahead = x * way[0] + z * way[1];
				return (
					ahead < 0 || Math.abs(x * way[1] - z * way[0]) > (grand ? 12 : 6)
				);
			});
			if (!free || chance() < 0.12) continue;
			at.push(p[0], -0.06, p[1], chance() * 6.28);
			tall.push((grand ? 7.5 : 5.5) + chance() * 3.2);
		}
	});
	for (const { at: door, out: way } of gates)
		for (const s of [1, -1]) {
			const [d, w] = grand ? [11, 11] : [3.4, 5];
			const p: P = [
				door[0] + way[0] * d + way[1] * s * w,
				door[1] + way[1] * d - way[0] * s * w,
			];
			shelf.stand(
				"lamppost",
				{ kind: "modern", high: 4.2 },
				"outside",
				[p[0], -0.06, p[1]],
				0,
			);
			if (grand)
				shelf.stand(
					"bench",
					{},
					"outside",
					[p[0] + way[0] * 2.4, -0.06, p[1] + way[1] * 2.4],
					Math.atan2(way[0], way[1]),
				);
		}
	return at.length
		? [
				{
					what: "tree",
					kind: asked.kind === "school" ? "cherry" : "keyaki",
					at: new Float32Array(at),
					high: new Float32Array(tall),
				},
			]
		: [];
}

function viewsOf(
	asked: GymAsked,
	hall: Hall,
	seats: Seats,
): Record<string, View> {
	const { outer, roof, free, regions, stage, up } = hall;
	const xs = outer.map((p) => p[0]);
	const zs = outer.map((p) => p[1]);
	const size = Math.max(
		Math.max(...xs) - Math.min(...xs),
		Math.max(...zs) - Math.min(...zs),
	);
	const [w, l] = [(free.x1 - free.x0) / 2, (free.z1 - free.z0) / 2];
	const [cx, cz] = [(free.x0 + free.x1) / 2, (free.z0 + free.z1) / 2];
	const seatNear = (x: number, y: number, z: number): V | undefined => {
		let [best, least] = [-1, Infinity];
		for (let i = 0; i < seats.at.length; i += 4) {
			const d = Math.hypot(
				seats.at[i]! - x,
				(seats.at[i + 1]! - y) * 2,
				seats.at[i + 2]! - z,
			);
			if (d < least) [best, least] = [i, d];
		}
		return best < 0
			? undefined
			: // (A little over the heads, as if nobody sat before one.)
				[seats.at[best]!, seats.at[best + 1]! + EYE + 0.3, seats.at[best + 2]!];
	};
	const open: Layer[] = ["roof", "fittings"];
	const top = Math.max(0, ...regions.map((it) => it.high));
	const views: Record<string, View> = {
		above: {
			eye: [size * 0.16, size * 0.78 + 4, size * 0.72],
			to: [0, 0, size * 0.02],
			fov: 46,
			without: open,
		},
		plan: {
			eye: [cx, Math.max(asked.long, asked.wide) * 1.25 + 4, cz + 0.2],
			to: [cx, 0, cz],
			fov: 46,
			without: open,
		},
		floor: {
			eye: [cx + w * (asked.plan === "box" ? 0.55 : 0.3), 1.65, cz + l - 0.8],
			to: [cx - w * 0.25, Math.min(3.4, asked.clear * 0.26), cz - l],
			fov: 74,
		},
		outside: {
			eye: [size * 0.78, roof.top * 0.7 + 7, size * 0.86],
			to: [0, roof.top * 0.3, 0],
			fov: 46,
		},
		across: {
			eye: [
				cx - w + 0.7 + (up ? 0 : asked.gallery),
				Math.min(5, asked.clear * 0.45),
				cz + l * 0.27,
			],
			to: [cx + w, Math.min(2.6, asked.clear * 0.3), cz - l * 0.25],
			fov: 78,
		},
	};
	const seat = seatNear(asked.wide, top ? Math.max(1, top * 0.5) : 2, 5);
	if (seat) views.seat = { eye: seat, to: [cx - 4, 0.5, cz - 4], fov: 70 };
	if (top > 7) {
		const last = seatNear(asked.wide * 0.9, top, asked.long * 0.9);
		if (last) views.top = { eye: last, to: [-3, 0, -4], fov: 66 };
	}
	if (stage)
		views.stage = {
			eye: [1.5, stage.high + 1.6, stage.z - 1.2],
			to: [-1, 1.6, l],
			fov: 74,
		};
	if (asked.gallery && !up)
		views.gallery = {
			eye: [asked.wide / 2 - 0.6, asked.galleryHigh + 1.6, asked.long / 2 - 2],
			to: [-asked.wide * 0.3, 0.6, -asked.long * 0.3],
			fov: 74,
		};
	return views;
}
export type { Apparatus };
